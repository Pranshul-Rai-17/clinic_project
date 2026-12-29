// Usage (from the backend folder):   npm run test:sessions
//
// End-to-end check of the Batch 2 session + authentication middleware.
//
// It starts a throwaway Express app on a random local port (NOT your real
// server), creates a TEMPORARY admin that cannot log in with any password,
// runs the checks against your real MongoDB, and deletes everything it
// created (the temporary admin and its sessions) when it finishes.
// Your real admin account and your appointments are never touched.

import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Admin from "../models/Admin.js";
import { createSessionMiddleware, getSessionSettings, SESSION_LIFETIME_MS } from "../config/session.js";
import { establishAdminSession, destroyAdminSession } from "../utils/sessionAuth.js";
import requireAdmin from "../middleware/requireAdmin.js";
import { requireCsrf } from "../middleware/csrf.js";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run the session smoke test with NODE_ENV=production.");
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

// --- tiny cookie jar -------------------------------------------------------
let cookieHeader = "";

function rememberCookies(response) {
  for (const raw of response.headers.getSetCookie()) {
    const [pair] = raw.split(";");
    const separator = pair.indexOf("=");
    const name = pair.slice(0, separator);
    const value = pair.slice(separator + 1);
    if (!value) {
      cookieHeader = ""; // server cleared the cookie
    } else {
      cookieHeader = `${name}=${value}`;
    }
  }
}

async function call(base, method, path, { headers = {}, useCookie = true, body } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    redirect: "manual",
    headers: {
      "content-type": "application/json",
      ...(useCookie && cookieHeader ? { cookie: cookieHeader } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  rememberCookies(response);
  let json = null;
  try {
    json = await response.json();
  } catch {
    /* no body */
  }
  return { response, json };
}

// --- main ------------------------------------------------------------------
const tempUsername = `session-test-${crypto.randomBytes(4).toString("hex")}`;
let server;
let admin;

async function sessionDocsFor(adminId) {
  return mongoose.connection
    .collection("sessions")
    .countDocuments({ "session.adminId": String(adminId) });
}

try {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set in backend/.env");

  const settings = getSessionSettings(); // throws a clear error if SESSION_SECRET is missing

  console.log("\n=== Session & auth middleware smoke test ===\n");
  await connectDB();

  admin = await Admin.create({
    username: tempUsername,
    passwordHash: "not-a-real-hash-this-account-cannot-log-in-with-a-password",
  });

  const app = express();
  app.use(express.json());
  app.use(createSessionMiddleware());

  // Throwaway routes that exist only inside this test.
  app.get("/t/visit", (req, res) => {
    req.session.visited = true; // creates an anonymous session
    res.json({ ok: true });
  });
  app.post("/t/login", async (req, res) => {
    const found = await Admin.findOne({ username: tempUsername });
    const csrfToken = await establishAdminSession(req, found);
    res.json({ csrfToken });
  });
  app.get("/t/protected", requireAdmin, (req, res) => res.json({ username: req.admin.username }));
  app.post("/t/mutate", requireAdmin, requireCsrf, (req, res) => res.json({ ok: true }));
  app.post("/t/logout", requireAdmin, requireCsrf, async (req, res) => {
    await destroyAdminSession(req, res);
    res.json({ ok: true });
  });

  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  // 1. Not logged in
  console.log("1. Anonymous access");
  let r = await call(base, "GET", "/t/protected");
  check("protected route returns 401 without a session", r.response.status === 401);
  check("401 body does not leak details", r.json?.message === "Authentication required.");
  r = await call(base, "POST", "/t/mutate", { body: {} });
  check("state-changing route returns 401 without a session", r.response.status === 401);

  // 2. Session fixation defence
  console.log("2. Login and session regeneration");
  await call(base, "GET", "/t/visit");
  const anonymousCookie = cookieHeader;
  check("anonymous session cookie was issued", anonymousCookie.startsWith(`${settings.name}=`));

  r = await call(base, "POST", "/t/login");
  const csrfToken = r.json?.csrfToken;
  const loggedInCookie = cookieHeader;
  check("login succeeds", r.response.status === 200 && typeof csrfToken === "string" && csrfToken.length >= 32);
  check("session ID changed at login (regenerated)", loggedInCookie !== anonymousCookie);

  // Old (pre-login) cookie must be dead
  const oldCookieResult = await fetch(`${base}/t/protected`, { headers: { cookie: anonymousCookie } });
  check("old pre-login cookie is rejected", oldCookieResult.status === 401);

  // End this session so later checks on the stored sessions are exact.
  await call(base, "POST", "/t/logout", { body: {}, headers: { "x-csrf-token": csrfToken } });
  check("this session was removed from MongoDB by logout", (await sessionDocsFor(admin._id)) === 0);

  // 3. Cookie attributes (log in again to read the raw Set-Cookie header)
  console.log("3. Cookie attributes");
  cookieHeader = "";
  const rawLogin = await fetch(`${base}/t/login`, { method: "POST" });
  const rawSetCookie = rawLogin.headers.getSetCookie()[0] ?? "";
  const rawJson = await rawLogin.json();
  cookieHeader = rawSetCookie.split(";")[0];
  const freshCsrf = rawJson.csrfToken;
  check(`cookie is named ${settings.name}`, rawSetCookie.startsWith(`${settings.name}=`));
  check("cookie is HttpOnly", /;\s*HttpOnly/i.test(rawSetCookie));
  check(`cookie SameSite=${settings.cookie.sameSite}`, new RegExp(`;\\s*SameSite=${settings.cookie.sameSite}`, "i").test(rawSetCookie));
  check("cookie Path=/", /;\s*Path=\//i.test(rawSetCookie));
  check(
    `cookie Secure flag is ${settings.cookie.secure ? "set" : "off (development)"}`,
    /;\s*Secure/i.test(rawSetCookie) === settings.cookie.secure
  );
  const expiresMatch = rawSetCookie.match(/Expires=([^;]+)/i);
  const expiresMs = expiresMatch ? new Date(expiresMatch[1]).getTime() - Date.now() : 0;
  check(
    "cookie expires in about 8 hours",
    Math.abs(expiresMs - SESSION_LIFETIME_MS) < 2 * 60 * 1000,
    `${Math.round(expiresMs / 60000)} minutes`
  );

  // 4. Authenticated access
  console.log("4. Authenticated access");
  r = await call(base, "GET", "/t/protected");
  check("protected route returns 200 with a session", r.response.status === 200 && r.json?.username === tempUsername);
  check("response is Cache-Control: no-store", r.response.headers.get("cache-control") === "no-store, private");

  // 5. CSRF
  console.log("5. CSRF protection");
  r = await call(base, "POST", "/t/mutate", { body: {} });
  check("POST without CSRF token is rejected (403)", r.response.status === 403);
  r = await call(base, "POST", "/t/mutate", { body: {}, headers: { "x-csrf-token": "wrong-token" } });
  check("POST with wrong CSRF token is rejected (403)", r.response.status === 403);
  r = await call(base, "POST", "/t/mutate", { body: {}, headers: { "x-csrf-token": csrfToken } });
  check("a CSRF token belonging to a different session is rejected", r.response.status === 403);
  r = await call(base, "POST", "/t/mutate", { body: {}, headers: { "x-csrf-token": freshCsrf } });
  check("POST with the correct CSRF token succeeds", r.response.status === 200);
  r = await call(base, "GET", "/t/protected", { headers: { "x-csrf-token": "anything" } });
  check("GET requests do not need a CSRF token", r.response.status === 200);

  // 6. What is stored in MongoDB
  console.log("6. MongoDB session storage");
  const stored = await mongoose.connection
    .collection("sessions")
    .findOne({ "session.adminId": String(admin._id) });
  check("session is stored in the 'sessions' collection, queryable by adminId", Boolean(stored));
  const storedMs = stored ? new Date(stored.expires).getTime() - Date.now() : 0;
  check("stored expiry is about 8 hours ahead", Math.abs(storedMs - SESSION_LIFETIME_MS) < 2 * 60 * 1000);
  check("stored session holds no password or hash", stored ? !JSON.stringify(stored).includes("passwordHash") : false);
  const indexes = await mongoose.connection.collection("sessions").indexes();
  check(
    "TTL index (expires, expireAfterSeconds 0) exists so MongoDB purges expired sessions",
    indexes.some((i) => i.key?.expires === 1 && i.expireAfterSeconds === 0)
  );

  // 7. Tampering
  console.log("7. Tampered and unknown cookies");
  const good = cookieHeader;
  const tampered = `${good.slice(0, -3)}${good.endsWith("AAA") ? "BBB" : "AAA"}`;
  const tamperedResult = await fetch(`${base}/t/protected`, { headers: { cookie: tampered } });
  check("tampered cookie signature is rejected (401)", tamperedResult.status === 401);
  const forged = await fetch(`${base}/t/protected`, {
    headers: { cookie: `${settings.name}=s%3A${crypto.randomBytes(24).toString("hex")}.bogus` },
  });
  check("forged session ID is rejected (401)", forged.status === 401);

  // 8. Logout
  console.log("8. Logout");
  r = await call(base, "POST", "/t/logout", { body: {}, headers: { "x-csrf-token": freshCsrf } });
  check("logout succeeds", r.response.status === 200);
  check("browser cookie was cleared", cookieHeader === "");
  r = await fetch(`${base}/t/protected`, { headers: { cookie: good } });
  check("the old cookie no longer works after logout", r.status === 401);
  check("session document was deleted from MongoDB", (await sessionDocsFor(admin._id)) === 0);

  // 9. Disabling the account takes effect immediately
  console.log("9. Disabled account");
  cookieHeader = "";
  await call(base, "POST", "/t/login");
  r = await call(base, "GET", "/t/protected");
  check("logged in again", r.response.status === 200);
  await Admin.updateOne({ _id: admin._id }, { isActive: false });
  r = await call(base, "GET", "/t/protected");
  check("deactivated admin is rejected immediately (401)", r.response.status === 401);
  check("their session was destroyed", (await sessionDocsFor(admin._id)) === 0);
  await Admin.updateOne({ _id: admin._id }, { isActive: true });

  // 10. Password change invalidates older sessions
  console.log("10. Password change");
  cookieHeader = "";
  await call(base, "POST", "/t/login");
  r = await call(base, "GET", "/t/protected");
  check("logged in again", r.response.status === 200);
  await new Promise((resolve) => setTimeout(resolve, 20));
  await Admin.updateOne({ _id: admin._id }, { passwordChangedAt: new Date() });
  r = await call(base, "GET", "/t/protected");
  check("session created before a password change is rejected (401)", r.response.status === 401);

  // 11. Deleted admin
  console.log("11. Deleted admin");
  cookieHeader = "";
  await call(base, "POST", "/t/login");
  await Admin.deleteOne({ _id: admin._id });
  r = await call(base, "GET", "/t/protected");
  check("session of a deleted admin is rejected (401)", r.response.status === 401);
} catch (error) {
  failed += 1;
  console.error(`\nTest run aborted: ${error?.name ?? "Error"}: ${error?.message}`);
} finally {
  // Always clean up everything this test created.
  try {
    if (admin) {
      await mongoose.connection.collection("sessions").deleteMany({ "session.adminId": String(admin._id) });
      await Admin.deleteOne({ _id: admin._id });
    }
  } catch {
    console.error("Warning: cleanup failed — check for an admin named 'session-test-…' in the admins collection.");
  }
  if (server) await new Promise((resolve) => server.close(resolve));
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();

  console.log(`\n${passed} passed, ${failed} failed.`);
  process.exit(failed === 0 ? 0 : 1);
}