// Usage (from the backend folder):   npm run test:auth
//
// End-to-end check of the Batch 3 authentication routes: the REAL
// /api/auth router, controller and rate limiters, mounted in a throwaway
// Express app on a random local port (not your real server).
//
// It creates a few TEMPORARY admins (names starting "auth-test-") with a
// random password, runs the checks against your real MongoDB, and deletes
// everything it created. Your real admin and your appointments are untouched.

import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Admin from "../models/Admin.js";
import { createSessionMiddleware, getSessionSettings, SESSION_LIFETIME_MS } from "../config/session.js";
import authRoutes from "../routes/authRoutes.js";
import { loginIpLimiter } from "../middleware/rateLimiters.js";
import { hashPassword } from "../utils/password.js";
import { destroyAllSessionsForAdmin } from "../utils/sessionRevocation.js";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run the auth smoke test with NODE_ENV=production.");
  process.exit(1);
}

let passed = 0;
let failed = 0;

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${name}${detail ? `  -> ${detail}` : ""}`);
  }
}

// --- tiny cookie jars (one per simulated browser) --------------------------
const newJar = () => ({ cookie: "" });

function remember(jar, response) {
  for (const raw of response.headers.getSetCookie()) {
    const [pair] = raw.split(";");
    const separator = pair.indexOf("=");
    const value = pair.slice(separator + 1);
    jar.cookie = value ? pair : "";
  }
}

async function call(base, method, path, { jar, headers = {}, body, rawBody } = {}) {
  const started = performance.now();
  const response = await fetch(`${base}${path}`, {
    method,
    redirect: "manual",
    headers: {
      ...(body !== undefined || rawBody !== undefined ? { "content-type": "application/json" } : {}),
      ...(jar?.cookie ? { cookie: jar.cookie } : {}),
      ...headers,
    },
    body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const elapsed = performance.now() - started;
  if (jar) remember(jar, response);
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  return { response, json, text, elapsed };
}

// --- setup -----------------------------------------------------------------
const tag = crypto.randomBytes(4).toString("hex");
const names = {
  a: `auth-test-a-${tag}`,
  b: `auth-test-b-${tag}`,
  disabled: `auth-test-d-${tag}`,
  lock: `auth-test-e-${tag}`,
};
const PASSWORD = `Pw-${crypto.randomBytes(12).toString("hex")}-ok`;
const created = [];
let server;

const sessionCount = (adminId) =>
  mongoose.connection.collection("sessions").countDocuments({ "session.adminId": String(adminId) });

try {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set in backend/.env");
  const settings = getSessionSettings(); // throws a clear error if SESSION_SECRET is missing

  console.log("\n=== Auth routes smoke test ===\n");
  await connectDB();

  const passwordHash = await hashPassword(PASSWORD);
  for (const [key, username] of Object.entries(names)) {
    created.push(
      await Admin.create({ username, passwordHash, isActive: key !== "disabled" })
    );
  }
  const [adminA, adminB, , adminLock] = created;

  const app = express();
  app.use(express.json());
  app.use(createSessionMiddleware());
  app.get("/t/visit", (req, res) => {
    req.session.visited = true; // creates an anonymous session (used for the fixation check)
    res.json({ ok: true });
  });
  app.use("/api/auth", authRoutes); // the REAL router
  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  const login = (username, password, jar) =>
    call(base, "POST", "/api/auth/login", { jar, body: { username, password } });

  // 1. No registration ------------------------------------------------------
  console.log("1. No public registration");
  for (const path of ["register", "signup", "admins", ""]) {
    const r = await call(base, "POST", `/api/auth/${path}`, { body: { username: "evil", password: "x" } });
    check(`POST /api/auth/${path} does not exist (404)`, r.response.status === 404);
  }
  let r = await call(base, "GET", "/api/auth/login");
  check("GET /api/auth/login is not a login route (404)", r.response.status === 404);

  // 2. Malformed input ------------------------------------------------------
  console.log("2. Malformed input is rejected before touching the database");
  r = await call(base, "POST", "/api/auth/login", { rawBody: "{}" , headers: { "content-type": "application/json" } });
  check("empty JSON body -> 400", r.response.status === 400);
  r = await login({ $ne: null }, PASSWORD);
  check('username {"$ne":null} (NoSQL injection) -> 400', r.response.status === 400);
  r = await login(12345, PASSWORD);
  check("numeric username -> 400", r.response.status === 400);
  r = await login(names.a, { $ne: null });
  check('password {"$ne":null} -> 400', r.response.status === 400);
  r = await login("   ", "");
  check("blank username/password -> 400", r.response.status === 400);

  // 3. Wrong credentials ----------------------------------------------------
  console.log("3. Wrong credentials all look identical");
  const wrongPassword = await login(names.a, "definitely-the-wrong-password");
  const unknownUser = await login(`nobody-${tag}`, PASSWORD);
  const disabledUser = await login(names.disabled, PASSWORD);
  const oddUsername = await login("admin' || '1'=='1", PASSWORD);
  const longPassword = await login(names.a, "x".repeat(500));

  check("wrong password -> 401", wrongPassword.response.status === 401);
  check("unknown username -> 401", unknownUser.response.status === 401);
  check("disabled account with the CORRECT password -> 401", disabledUser.response.status === 401);
  check("injection-style username -> 401", oddUsername.response.status === 401);
  check("absurdly long password -> 401", longPassword.response.status === 401);
  const bodies = [wrongPassword, unknownUser, disabledUser, oddUsername, longPassword].map((x) => x.text);
  check("every failure returns the exact same body (no user enumeration)", new Set(bodies).size === 1, bodies[0]);
  check("failure message is generic", wrongPassword.json?.message === "Invalid username or password.");
  check("unknown-user login still takes bcrypt-like time (no timing leak)", unknownUser.elapsed > 100, `${Math.round(unknownUser.elapsed)} ms`);
  check("wrong-password login takes bcrypt-like time", wrongPassword.elapsed > 100, `${Math.round(wrongPassword.elapsed)} ms`);
  check("no cookie is issued for failed logins", !wrongPassword.response.headers.getSetCookie().length);

  // 4. Successful login -----------------------------------------------------
  console.log("4. Successful login");
  const jarA = newJar();
  await call(base, "GET", "/t/visit", { jar: jarA });
  const anonymousCookie = jarA.cookie;
  check("an anonymous session exists before login", anonymousCookie.startsWith(`${settings.name}=`));

  const before = await Admin.findById(adminA._id);
  check("lastLoginAt is empty before the first login", before.lastLoginAt === null);

  r = await login(names.a, PASSWORD, jarA);
  const loginBody = r.json;
  check("login with the correct password -> 200", r.response.status === 200 && loginBody?.success === true);
  check("response contains exactly: success, admin, csrfToken, expiresAt", JSON.stringify(Object.keys(loginBody ?? {}).sort()) === JSON.stringify(["admin", "csrfToken", "expiresAt", "success"]));
  check("admin object contains only the username", JSON.stringify(loginBody?.admin) === JSON.stringify({ username: names.a }));
  check("CSRF token is 64 hex characters", /^[a-f0-9]{64}$/.test(loginBody?.csrfToken ?? ""));
  const expiresIn = new Date(loginBody?.expiresAt).getTime() - Date.now();
  check("expiresAt is about 8 hours ahead", Math.abs(expiresIn - SESSION_LIFETIME_MS) < 2 * 60 * 1000);
  check("response never contains a password hash", !r.text.includes("passwordHash") && !r.text.includes("$2"));
  check("response is Cache-Control: no-store", r.response.headers.get("cache-control") === "no-store, private");
  check("session cookie is HttpOnly", /;\s*HttpOnly/i.test(r.response.headers.getSetCookie()[0] ?? ""));
  check("session ID changed at login (regenerated)", jarA.cookie !== anonymousCookie);
  const stale = await call(base, "GET", "/api/auth/me", { headers: { cookie: anonymousCookie } });
  check("the pre-login session cookie is dead", stale.response.status === 401);
  const after = await Admin.findById(adminA._id);
  check("lastLoginAt was recorded", after.lastLoginAt instanceof Date);
  check("one session is stored for this admin", (await sessionCount(adminA._id)) === 1);

  // 5. /me ------------------------------------------------------------------
  console.log("5. GET /api/auth/me");
  r = await call(base, "GET", "/api/auth/me", { jar: jarA });
  check("me returns 200 with the username", r.response.status === 200 && r.json?.admin?.username === names.a);
  check("me returns the same CSRF token as login", r.json?.csrfToken === loginBody.csrfToken);
  check("me includes expiresAt", typeof r.json?.expiresAt === "string");
  check("me is Cache-Control: no-store", r.response.headers.get("cache-control") === "no-store, private");
  check("me response never contains a password hash", !r.text.includes("passwordHash") && !r.text.includes("$2"));
  r = await call(base, "GET", "/api/auth/me");
  check("me without a session -> 401", r.response.status === 401);

  // 6. Logout ---------------------------------------------------------------
  console.log("6. Logout");
  r = await call(base, "POST", "/api/auth/logout", { jar: jarA, body: {} });
  check("logout without a CSRF token -> 403", r.response.status === 403);
  r = await call(base, "POST", "/api/auth/logout", { jar: jarA, body: {}, headers: { "x-csrf-token": "nope" } });
  check("logout with a wrong CSRF token -> 403", r.response.status === 403);
  r = await call(base, "GET", "/api/auth/me", { jar: jarA });
  check("a refused logout leaves the session intact", r.response.status === 200);
  const goodCookie = jarA.cookie;
  r = await call(base, "POST", "/api/auth/logout", { jar: jarA, body: {}, headers: { "x-csrf-token": loginBody.csrfToken } });
  check("logout with the correct CSRF token -> 200", r.response.status === 200 && r.json?.success === true);
  check("browser cookie was cleared", jarA.cookie === "");
  r = await call(base, "GET", "/api/auth/me", { headers: { cookie: goodCookie } });
  check("the old cookie no longer works", r.response.status === 401);
  check("session was deleted from MongoDB", (await sessionCount(adminA._id)) === 0);
  r = await call(base, "POST", "/api/auth/logout", { body: {} });
  check("logout without any session -> 401", r.response.status === 401);

  // 7. Username normalisation and re-login ---------------------------------
  console.log("7. Re-login");
  const jar2 = newJar();
  r = await login(`  ${names.a.toUpperCase()}  `, PASSWORD, jar2);
  check("username is case-insensitive and trimmed", r.response.status === 200);
  check("a new login gets a new CSRF token", r.json?.csrfToken !== loginBody.csrfToken);
  const firstCookie = jar2.cookie;
  r = await login(names.a, PASSWORD, jar2);
  check("logging in again regenerates the session ID", r.response.status === 200 && jar2.cookie !== firstCookie);
  r = await call(base, "GET", "/api/auth/me", { headers: { cookie: firstCookie } });
  check("the replaced session is no longer valid", r.response.status === 401);

  // 8. Revoking every session of an admin (password reset script) -----------
  console.log("8. Revoke all sessions of one admin");
  const phone = newJar();
  const laptop = newJar();
  await login(names.a, PASSWORD, phone);
  await login(names.a, PASSWORD, laptop);
  check("two devices are logged in at once", (await sessionCount(adminA._id)) >= 2);
  const removed = await destroyAllSessionsForAdmin(adminA._id);
  check("destroyAllSessionsForAdmin removed them all", removed >= 2 && (await sessionCount(adminA._id)) === 0);
  r = await call(base, "GET", "/api/auth/me", { jar: phone });
  const r2 = await call(base, "GET", "/api/auth/me", { jar: laptop });
  check("both devices are signed out", r.response.status === 401 && r2.response.status === 401);

  // 9. Password change invalidates sessions even if they were not deleted ---
  console.log("9. Password change");
  const jarC = newJar();
  await login(names.a, PASSWORD, jarC);
  r = await call(base, "GET", "/api/auth/me", { jar: jarC });
  check("logged in", r.response.status === 200);
  const newPassword = `New-${crypto.randomBytes(12).toString("hex")}-ok`;
  await new Promise((resolve) => setTimeout(resolve, 20));
  await Admin.updateOne(
    { _id: adminA._id },
    { passwordHash: await hashPassword(newPassword), passwordChangedAt: new Date() }
  );
  r = await call(base, "GET", "/api/auth/me", { jar: jarC });
  check("old session is rejected after a password change", r.response.status === 401);
  r = await login(names.a, PASSWORD);
  check("the OLD password no longer works", r.response.status === 401);
  r = await login(names.a, newPassword);
  check("the NEW password works", r.response.status === 200);

  // 10. Rate limiting -------------------------------------------------------
  console.log("10. Login rate limiting");
  loginIpLimiter.resetKey("127.0.0.1"); // start the IP counter from zero for a predictable test

  let wrongAttempts = 0;
  let last;
  for (let i = 0; i < 12; i += 1) {
    last = await login(names.lock, "wrong-password-guess");
    if (last.response.status !== 401) break;
    wrongAttempts += 1;
  }
  check("an account is locked after exactly 5 wrong attempts from one IP", wrongAttempts === 5 && last.response.status === 429, `attempts=${wrongAttempts} status=${last.response.status}`);
  check("429 response is JSON with a generic message", last.json?.message === "Too many login attempts. Please try again later.");
  check("429 response tells the client when to retry", Boolean(last.response.headers.get("retry-after")));
  r = await login(names.lock, PASSWORD);
  check("even the CORRECT password is refused while locked (429)", r.response.status === 429);
  r = await login(names.b, PASSWORD, newJar());
  check("a different account from the same IP is not affected", r.response.status === 200);

  let ipAttempts = 0;
  for (let i = 0; i < 40; i += 1) {
    const x = await login(`random-${crypto.randomBytes(4).toString("hex")}`, "guess");
    if (x.response.status === 429) break;
    ipAttempts += 1;
  }
  check("one IP is blocked after about 20 failed attempts across usernames", ipAttempts > 5 && ipAttempts < 20, `${ipAttempts} more failures before the block`);
  r = await login(names.b, PASSWORD);
  check("while the IP is blocked even valid logins are refused (429)", r.response.status === 429);
} catch (error) {
  failed += 1;
  console.error(`\nTest run aborted: ${error?.name ?? "Error"}: ${error?.message}`);
} finally {
  // Always clean up everything this test created.
  try {
    for (const admin of created) {
      await mongoose.connection.collection("sessions").deleteMany({ "session.adminId": String(admin._id) });
      await Admin.deleteOne({ _id: admin._id });
    }
  } catch {
    console.error("Warning: cleanup failed — check for admins named 'auth-test-…' in the admins collection.");
  }
  if (server) await new Promise((resolve) => server.close(resolve));
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();

  console.log(`\n${passed} passed, ${failed} failed.`);
  process.exit(failed === 0 ? 0 : 1);
}