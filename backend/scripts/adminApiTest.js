// Checks the admin appointment API and the patient tracking link.
//
//   npm run test:admin-api      (from the backend folder)
//
// Never connects to MongoDB: see fakeDatabase.js.

import crypto from "node:crypto";
import fs from "node:fs";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { createNetlifyOnly } from "../middleware/netlifyOnly.js";
import { hashPassword } from "../utils/password.js";
import { createFakeApp } from "./fakeDatabase.js";
import { TEST_TOKEN, fakeTurnstile } from "./fakeTurnstile.js";

const turnstile = fakeTurnstile();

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

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sha256 = (text) => crypto.createHash("sha256").update(text).digest("hex");

// India's 1 February 2027. Only Date.now is fixed, so real timers still work.
const TODAY = "2027-02-01";
Date.now = () => Date.parse(`${TODAY}T06:00:00.000Z`);

const HASH = sha256("x".repeat(43));
const record = (changes) => ({
  _id: new mongoose.Types.ObjectId(),
  patientName: "Test Patient",
  age: 40,
  gender: "Male",
  phone: "9000000000",
  email: "private@example.com",
  appointmentDate: "2027-02-04",
  slot: "8:00 AM",
  session: "Morning",
  reason: "Private reason",
  existingPatient: false,
  status: "Pending",
  trackingTokenHash: HASH,
  createdAt: new Date("2027-01-01T00:00:00Z"),
  updatedAt: new Date("2027-01-01T00:00:00Z"),
  __v: 0,
  ...changes,
});

const { app, appointments, admins, finish } = createFakeApp();
finish();
let server;
let guarded;
let visitor = 0;
let everyReply = "";
let cookie = "";
let csrf = "";

try {
  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;

  const call = async (method, path, body, { at = base, headers = {}, signedIn = true, ip = `10.1.${visitor >> 8}.${visitor++ & 255}` } = {}) => {
    const response = await fetch(at + path, {
      method,
      headers: {
        "x-forwarded-for": ip,
        ...(body !== undefined && { "content-type": "application/json" }),
        ...(signedIn && { cookie, "x-csrf-token": csrf }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    everyReply += text;
    return { status: response.status, json: JSON.parse(text), headers: response.headers };
  };
  const load = (...docs) => {
    appointments.docs = docs;
    return docs[0];
  };
  const stored = (doc) => appointments.docs.find((d) => String(d._id) === String(doc._id));

  console.log("\nSigned out");
  const target = load(record());
  const adminRoutes = [
    ["GET", "/appointments"],
    ["POST", "/appointments/search", { q: "Test" }],
    ["GET", "/appointments/stats"],
    ["GET", `/appointments/${target._id}`],
    ["PATCH", `/appointments/${target._id}/status`, { from: "Pending", to: "Confirmed" }],
    ["POST", `/appointments/${target._id}/tracking-link`, {}],
  ];
  for (const [method, path, body] of adminRoutes) {
    const r = await call(method, path, body, { signedIn: false });
    check(`${method} ${path.replace(String(target._id), ":id")} is 401`, r.status === 401 && same(Object.keys(r.json), ["success", "message"]));
  }

  console.log("\nLogin");
  admins.docs = [
    {
      _id: new mongoose.Types.ObjectId(),
      username: "doctor",
      passwordHash: await hashPassword("a-test-only-password"),
      isActive: true,
      passwordChangedAt: new Date("2027-01-01T00:00:00Z"),
    },
  ];
  let r = await call("POST", "/auth/login", { username: "doctor", password: "wrong" }, { signedIn: false });
  check("a wrong password is refused", r.status === 401);
  r = await call("POST", "/auth/login", { username: "doctor", password: "a-test-only-password" }, { signedIn: false });
  cookie = r.headers.get("set-cookie")?.split(";")[0] ?? "";
  csrf = r.json.csrfToken;
  check("login works, with an HttpOnly SameSite cookie", r.status === 200 && /HttpOnly/i.test(r.headers.get("set-cookie")) && /SameSite=Lax/i.test(r.headers.get("set-cookie")));
  r = await call("GET", "/auth/me");
  check("the session is recognised and returns its CSRF token", r.status === 200 && r.json.csrfToken === csrf);

  console.log("\nCSRF");
  for (const [method, path, body] of adminRoutes.filter(([m]) => m !== "GET")) {
    for (const [label, value] of [["missing", ""], ["wrong", "0".repeat(64)]]) {
      r = await call(method, path, body, { headers: { "x-csrf-token": value } });
      check(`${method} …/${path.split("/").pop()} with a ${label} token is 403`, r.status === 403);
    }
  }
  check("nothing was changed", same(stored(target), target));

  console.log("\nList");
  const order = [
    record({ appointmentDate: "2027-02-07", slot: "8:00 AM", phone: "9000000001" }),
    record({ appointmentDate: "2027-02-07", slot: "9:30 AM", phone: "9000000002" }),
    record({ appointmentDate: "2027-02-07", slot: "10:00 AM", phone: "9000000003" }),
    record({ appointmentDate: "2027-02-08", slot: "7:30 AM", phone: "9000000004" }),
    record({ appointmentDate: "2027-02-08", slot: "8:30 AM", phone: "9000000005" }),
    record({ appointmentDate: "2027-02-08", slot: "8:00 PM", session: "Evening", phone: "9000000006" }),
  ];
  load(...order.toReversed());
  r = await call("GET", "/appointments");
  check("sorted by date and time of day", same(r.json.appointments.map((a) => a._id), order.map((d) => String(d._id))), JSON.stringify(r.json.appointments?.map((a) => a.slot)));
  check(
    "rows have only the listed fields",
    r.json.appointments.every((a) => same(Object.keys(a).sort(), ["_id", "appointmentDate", "patientName", "phone", "session", "slot", "status"]))
  );
  check("replies are never cached", r.headers.get("cache-control") === "no-store, private");

  load(...Array.from({ length: 45 }, (_, i) => record({ phone: `90000000${10 + i}` })));
  const pages = [];
  for (const page of [1, 2, 3, 4]) pages.push((await call("GET", `/appointments?page=${page}`)).json);
  check("45 records make pages of 20, 20, 5 and 0", same(pages.map((p) => p.appointments.length), [20, 20, 5, 0]));
  check("page, pages and total are right", pages.every((p, i) => p.page === i + 1 && p.pages === 3 && p.total === 45));
  check("no record is repeated or skipped", new Set(pages.flatMap((p) => p.appointments.map((a) => a._id))).size === 45);

  const ram = record({ patientName: "Ram Kumar", phone: "9876543210", appointmentDate: "2027-02-01" });
  const hindi = record({ patientName: "राम साहू", phone: "9111111111", appointmentDate: "2027-02-05", status: "Cancelled" });
  const dotted = record({ patientName: "A. (B) Rao", phone: "9222222222", appointmentDate: "2027-02-09", status: "Confirmed" });
  load(ram, hindi, dotted);
  const listed = async (query) => {
    const reply = await call("POST", "/appointments/search", query);
    return reply.json.appointments?.map((a) => a.patientName);
  };
  for (const [label, query, expected] of [
    ["from", { from: "2027-02-05" }, [hindi, dotted]],
    ["to", { to: "2027-02-05" }, [ram, hindi]],
    ["one day", { from: TODAY, to: TODAY }, [ram]],
    ["status", { status: "Confirmed" }, [dotted]],
    ["status and date together", { status: "Pending", from: "2027-02-05" }, []],
    ["name, any case", { q: "rAm k" }, [ram]],
    ["Hindi name", { q: "राम" }, [hindi]],
    ["part of a phone", { q: "6543" }, [ram]],
    ["phone with +91 and spaces", { q: "+91 98765 43210" }, [ram]],
    ["name with pattern characters", { q: "A. (B)" }, [dotted]],
    ["pattern characters are not a pattern", { q: ".*" }, []],
  ]) {
    const names = await listed(query);
    check(`filter: ${label}`, same(names, expected.map((d) => d.patientName)), JSON.stringify(names));
  }
  for (const query of [
    "page=0", "page=-1", "page=1.5", "page=x", "page=1&page=2", "from=2027-02-30", "from=", "to=tomorrow", "from=2027-02-01&from=2027-02-02",
    "status=pending", "status=constructor", "status=",
  ]) {
    r = await call("GET", `/appointments?${query}`);
    check(`refused: ${query.slice(0, 40)}`, r.status === 400, String(r.status));
  }
  r = await call("GET", "/appointments?status[$ne]=Pending");
  check("query operators are not understood", r.status === 200 && r.json.total === 3);

  console.log("\nSearch");
  const search = (body) => call("POST", "/appointments/search", body);
  for (const body of [
    { page: 0 }, { page: -1 }, { page: 1.5 }, { page: "x" }, { page: [1] }, { page: null }, { from: "2027-02-30" }, { from: "" }, { to: ["2027-02-01"] },
    { status: "pending" }, { status: { $ne: "Pending" } }, { q: "a" }, { q: "  a" }, { q: "a".repeat(101) }, { q: ["ab"] }, { q: { $regex: "a" } }, { q: null }, { q: 98765 },
  ]) {
    r = await search(body);
    check(`refused: ${JSON.stringify(body).slice(0, 40)}`, r.status === 400 && same(r.json, { success: false, message: "Invalid filters." }), String(r.status));
  }
  r = await search();
  check("no body lists everything, never cached", r.status === 200 && r.json.total === 3 && r.headers.get("cache-control") === "no-store, private");
  check("unknown fields are ignored", (await search({ $where: "1", phone: "9" })).json.total === 3);
  const plain = await call("GET", `/appointments?from=2027-02-05&status=Confirmed`);
  check("search and the plain list give the same reply", same((await search({ from: "2027-02-05", status: "Confirmed" })).json, plain.json) && plain.json.total === 1);

  console.log("\nSearch text stays private");
  const consoleBefore = { ...console };
  const output = [];
  for (const name of ["log", "info", "warn", "error", "debug"]) console[name] = (...args) => output.push(args.join(" "));
  const inAddress = [];
  for (const query of ["q=Ram+Kumar", "q=9876543210", "q=", "q=ab&q=cd", "status=Pending&q=Ram+Kumar"]) inAddress.push(await call("GET", `/appointments?${query}`));
  const found = [await search({ q: "Ram Kumar" }), await search({ q: "9876543210" })];
  appointments.error = new Error("failed on Ram Kumar 9876543210");
  const broken = await search({ q: "Ram Kumar" });
  appointments.error = null;
  const unreadable = await fetch(`${base}/appointments/search`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie, "x-csrf-token": csrf },
    body: '{"q": "Ram Kumar 9876543210"',
  });
  const unreadableText = await unreadable.text();
  Object.assign(console, consoleBefore);
  const isPrivate = (text) => !/Ram|Kumar|98765/.test(text);
  check("a search in the address is refused, without repeating it", inAddress.every((a) => a.status === 400 && isPrivate(JSON.stringify(a.json))));
  check("the same searches work in the body", found.every((a) => a.status === 200 && a.json.total === 1 && a.headers.get("cache-control") === "no-store, private"));
  check("a database failure does not repeat the search", broken.status === 500 && isPrivate(JSON.stringify(broken.json)));
  check("broken JSON does not repeat the search", unreadable.status === 400 && isPrivate(unreadableText));
  check("only the failure's type was logged", same(output, ["Appointment list failed (Error)"]), String(output.length));

  load(...Array.from({ length: 25 }, (_, i) => record({ patientName: i < 22 ? "Sita Devi" : "Other Person", phone: `90000000${10 + i}` })));
  const [first, second] = [(await search({ q: "sita" })).json, (await search({ q: "sita", page: 2 })).json];
  check("search results are paged", first.appointments.length === 20 && second.appointments.length === 2 && second.page === 2 && second.pages === 2 && second.total === 22);

  console.log("\nStatistics");
  load(
    record({ appointmentDate: TODAY }),
    record({ appointmentDate: TODAY, status: "Confirmed", phone: "9000000001" }),
    record({ appointmentDate: TODAY, status: "Cancelled" }),
    record({ status: "Completed" })
  );
  r = await call("GET", "/appointments/stats");
  check("counts are right and today leaves out cancelled", same(r.json.stats, { today: 2, Pending: 1, Confirmed: 1, Completed: 1, Cancelled: 1 }), JSON.stringify(r.json));
  load();
  r = await call("GET", "/appointments/stats");
  check("an empty clinic is all zeros", same(r.json.stats, { today: 0, Pending: 0, Confirmed: 0, Completed: 0, Cancelled: 0 }));

  console.log("\nDetails");
  const one = load(record());
  r = await call("GET", `/appointments/${one._id}`);
  check("details include reason and email, but no hash", r.json.appointment?.reason === "Private reason" && r.json.appointment.email === "private@example.com" && !("trackingTokenHash" in r.json.appointment));
  for (const id of ["nope", "aaaaaaaaaaaaaaaaaaaaaaaa", "twelve-chars"]) {
    check(`unknown id ${id} is 404`, (await call("GET", `/appointments/${id}`)).status === 404);
  }

  console.log("\nStatus changes");
  const STATUSES = ["Pending", "Confirmed", "Completed", "Cancelled"];
  const DATES = { past: "2027-01-28", today: TODAY, future: "2027-02-04" };
  const allowed = {
    past: ["Pending>Confirmed", "Pending>Cancelled", "Confirmed>Completed", "Confirmed>Cancelled", "Completed>Confirmed"],
    today: ["Pending>Confirmed", "Pending>Cancelled", "Confirmed>Completed", "Confirmed>Cancelled", "Completed>Confirmed", "Cancelled>Pending"],
    future: ["Pending>Confirmed", "Pending>Cancelled", "Confirmed>Cancelled", "Completed>Confirmed", "Cancelled>Pending"],
  };
  const change = (doc, from, to) => call("PATCH", `/appointments/${doc._id}/status`, { from, to });
  for (const [when, appointmentDate] of Object.entries(DATES)) {
    const wrong = [];
    for (const from of STATUSES) {
      for (const to of STATUSES) {
        const doc = load(record({ appointmentDate, status: from }));
        const before = { ...doc };
        const offered = (await call("GET", `/appointments/${doc._id}`)).json.nextStatuses.includes(to);
        const reply = await change(doc, from, to);
        const now = stored(doc);
        const ok = allowed[when].includes(`${from}>${to}`)
          ? offered && reply.status === 200 && now.status === to && reply.json.appointment.status === to &&
            same({ ...now, status: 0, updatedAt: 0 }, { ...before, status: 0, updatedAt: 0 })
          : !offered && reply.status === 400 && same(now, before);
        if (!ok) wrong.push(`${from}>${to} (${reply.status})`);
      }
    }
    check(`${when} date: all 16 pairs follow the rules, and only the status changes`, wrong.length === 0, wrong.join(", "));
  }
  for (const changes of [{ slot: undefined }, { appointmentDate: "2027-02-07", slot: "7:30 AM" }, { session: "Evening" }, { phone: "+919000000000" }]) {
    const doc = load(record({ status: "Cancelled", ...changes }));
    r = await change(doc, "Cancelled", "Pending");
    check(`a cancelled record with bad data cannot come back: ${JSON.stringify(changes)}`, r.status === 400 && stored(doc).status === "Cancelled");
  }
  const busy = load(record());
  for (const body of [{}, null, { from: "Pending" }, { from: "Pending", to: "Done" }, { from: "Pending", to: ["Confirmed"] }, { from: { $ne: 1 }, to: "Confirmed" }, { from: "constructor", to: "Confirmed" }]) {
    r = await call("PATCH", `/appointments/${busy._id}/status`, body);
    check(`invalid body ${JSON.stringify(body)} is 400`, r.status === 400 && stored(busy).status === "Pending", String(r.status));
  }
  check("an unknown appointment is 404", (await change(record(), "Pending", "Confirmed")).status === 404);
  r = await change(busy, "Confirmed", "Cancelled");
  check("a stale tab is a 409 and changes nothing", r.status === 409 && stored(busy).status === "Pending");
  appointments.beforeUpdate = () => {
    appointments.beforeUpdate = null;
    stored(busy).status = "Cancelled";
  };
  r = await change(busy, "Pending", "Confirmed");
  check("a change between the check and the update is a 409", r.status === 409 && stored(busy).status === "Cancelled", String(r.status));

  console.log("\nCancelling, rebooking and reactivating");
  const booking = {
    patientName: "New Patient", age: 30, gender: "Female", phone: "9000000000", email: "",
    appointmentDate: "2027-02-04", slot: "8:00 AM", reason: "Follow-up Consultation", existingPatient: false,
    turnstileToken: TEST_TOKEN,
  };
  const book = (changes, options) => call("POST", "/appointments", { ...booking, ...changes }, { signedIn: false, ...options });
  const old = load(record());
  check("an active booking blocks another", (await book()).status === 409);
  await change(old, "Pending", "Cancelled");
  const rebooked = await book();
  check("cancelling frees the session", rebooked.status === 201);
  r = await change(old, "Cancelled", "Pending");
  check("reactivating into a taken session is a 409", r.status === 409 && /another active booking/.test(r.json.message) && stored(old).status === "Cancelled");
  await change(appointments.docs[1], "Pending", "Cancelled");
  check("reactivating works once it is free", (await change(old, "Cancelled", "Pending")).status === 200);
  check("and blocks new bookings again", (await book()).status === 409);

  console.log("\nTracking");
  const track = (token, options) => call("POST", "/appointments/track", { token }, { signedIn: false, ...options });
  load();
  const created = await book({ status: "Confirmed", trackingTokenHash: "chosen", trackingToken: "chosen" });
  const token = created.json.trackingToken;
  const saved = appointments.docs[0];
  check("booking returns only a message and a token", same(Object.keys(created.json), ["success", "message", "trackingToken"]) && created.headers.get("cache-control") === "no-store, private");
  check("the token is the id and a 256-bit secret", new RegExp(`^${saved._id}\\.[\\w-]{43}$`).test(token));
  check("only the hash is stored", saved.trackingTokenHash === sha256(token.split(".")[1]) && !JSON.stringify(saved).includes(token.split(".")[1]));
  r = await track(token);
  check("tracking shows only status, date and slot", r.status === 200 && same(r.json, { success: true, appointment: { status: "Pending", appointmentDate: "2027-02-04", slot: "8:00 AM" } }), JSON.stringify(r.json));
  check("tracking replies are never cached", r.headers.get("cache-control") === "no-store, private");
  await change(saved, "Pending", "Confirmed");
  check("a status change shows on the tracking page", (await track(token)).json.appointment.status === "Confirmed");

  const EXPIRED = { success: false, message: "This tracking link is not valid or has expired." };
  const refused = async (label, value) => {
    const reply = await track(value);
    check(`refused: ${label}`, reply.status === 404 && same(reply.json, EXPIRED), `${reply.status} ${JSON.stringify(reply.json)}`);
  };
  const [id, secret] = token.split(".");
  await refused("a wrong secret", `${id}.${"A".repeat(43)}`);
  await refused("another appointment's id", `aaaaaaaaaaaaaaaaaaaaaaaa.${secret}`);
  for (const bad of [undefined, null, "", id, secret, `${id}.`, `${token}x`, `${token}\n`, 5, [token], { $ne: null }]) {
    await refused(`malformed ${JSON.stringify(bad)?.slice(0, 40)}`, bad);
  }
  await refused("the stored hash used as a secret", `${id}.${saved.trackingTokenHash.slice(0, 43)}`);

  r = await call("POST", `/appointments/${id}/tracking-link`, {});
  const replacement = r.json.trackingToken;
  check("the admin can replace the link", r.status === 200 && same(Object.keys(r.json), ["success", "trackingToken"]) && replacement !== token && r.headers.get("cache-control") === "no-store, private");
  await refused("the replaced link", token);
  check("the new link works", (await track(replacement)).status === 200);

  const before = record({ trackingTokenHash: undefined });
  delete before.trackingTokenHash;
  load(before);
  await refused("a booking made before tracking existed", `${before._id}.${secret}`);
  r = await call("POST", `/appointments/${before._id}/tracking-link`, {});
  check("the admin can give it a link", (await track(r.json.trackingToken)).status === 200);

  for (const [appointmentDate, valid] of [["2027-01-02", true], ["2027-01-01", false]]) {
    const doc = load(record({ appointmentDate, trackingTokenHash: sha256(secret) }));
    r = await track(`${doc._id}.${secret}`);
    check(`${valid ? 30 : 31} days after the visit the link ${valid ? "works" : "has expired"}`, r.status === (valid ? 200 : 404));
    r = await call("POST", `/appointments/${doc._id}/tracking-link`, {});
    check(`and a new link is ${valid ? "allowed" : "refused"}`, r.status === (valid ? 200 : 400));
  }
  check("a link for an unknown appointment is 404", (await call("POST", "/appointments/aaaaaaaaaaaaaaaaaaaaaaaa/tracking-link", {})).status === 404);

  console.log("\nLimits and failures");
  load();
  let codes = [];
  for (let i = 0; i < 11; i += 1) codes.push((await book({ phone: `90000001${10 + i}` }, { ip: "10.9.0.1" })).status);
  check("the 11th booking from one address is a 429", same(codes, [...Array(10).fill(201), 429]), codes.join());
  codes = [];
  for (let i = 0; i < 61; i += 1) codes.push((await track("wrong", { ip: "10.9.0.2" })).status);
  check("the 61st tracking request from one address is a 429", same(codes, [...Array(60).fill(404), 429]));

  const doc = load(record());
  const log = console.error;
  const logged = [];
  console.error = (line) => logged.push(line);
  appointments.error = new Error("secret-host.example.net 9000000000");
  const down = [
    await call("GET", "/appointments"),
    await call("GET", "/appointments/stats"),
    await call("GET", `/appointments/${doc._id}`),
    await change(doc, "Pending", "Confirmed"),
    await call("POST", `/appointments/${doc._id}/tracking-link`, {}),
    await track(token),
    await book(),
  ];
  appointments.error = null;
  console.error = log;
  check("every database failure is a generic 500", down.every((d) => d.status === 500 && !/secret|9000000000/.test(JSON.stringify(d.json))));
  check("and nothing private is logged", logged.length === 7 && !/secret|9000000000/.test(logged.join()));

  console.log("\nOnly through the production website");
  const proxy = {
    NODE_ENV: "production",
    NETLIFY_PROXY_SECRET: "only-for-tests-proxy-secret-only-for-tests",
    NETLIFY_SITE_ID: "11111111-2222-4333-8444-555555555555",
    NETLIFY_SITE_URLS: "https://clinic.example, https://www.clinic.example",
  };
  const claims = {
    deploy_context: "production",
    exp: Date.now() / 1000 + 60,
    iss: "netlify",
    netlify_id: proxy.NETLIFY_SITE_ID,
    site_url: "https://clinic.example",
  };
  // JSON leaves out undefined values, so `undefined` tests a missing one.
  const sign = (changes, key = proxy.NETLIFY_PROXY_SECRET, algorithm = "HS256") =>
    jwt.sign(JSON.parse(JSON.stringify({ ...claims, ...changes })), key, { algorithm, noTimestamp: true });
  const valid = sign();

  // The same routes as above, behind the check, in the order used by server.js.
  const behind = express();
  behind.use("/api", createNetlifyOnly(proxy));
  behind.get("/", (_req, res) => res.send("ok"));
  behind.use(app);
  guarded = await new Promise((resolve) => {
    const s = behind.listen(0, "127.0.0.1", () => resolve(s));
  });
  const site = `http://127.0.0.1:${guarded.address().port}`;
  const through = (signature, method, path, body, { headers, ...options } = {}) =>
    call(method, path, body, {
      at: `${site}/api`,
      signedIn: false,
      ...options,
      headers: { ...(signature !== undefined && { "x-nf-sign": signature }), ...headers },
    });
  const NEVER_STORED = "no-store, private";
  const realError = console.error;
  const reasons = [];
  console.error = (line) => reasons.push(line);

  // Any work behind the check would now show up as a 500, a Turnstile call or a used attempt.
  load();
  appointments.error = new Error("the database was reached");
  turnstile.calls = [];
  const FORBIDDEN = { success: false, message: "Forbidden." };
  const refusedProxy = async (label, signature, headers) => {
    const replies = [
      await through(signature, "POST", "/appointments", booking, { headers, ip: "10.8.0.1" }),
      await through(signature, "POST", "/auth/login", { username: "doctor", password: "a-test-only-password" }, { headers }),
      await through(signature, "GET", "/appointments", undefined, { headers, signedIn: true }),
    ];
    check(
      `refused: ${label}`,
      replies.every((x) => x.status === 403 && same(x.json, FORBIDDEN) && x.headers.get("cache-control") === NEVER_STORED && !x.headers.has("set-cookie") && !x.headers.has("ratelimit")),
      replies.map((x) => `${x.status} ${JSON.stringify(x.json)}`).join()
    );
  };
  await refusedProxy("no signature", undefined);
  for (const junk of ["", "true", "netlify", "a.b.c", `${valid}, ${valid}`, `${valid}x`, valid.split(".").slice(0, 2).join(".") + "."]) {
    await refusedProxy(`the text "${junk.slice(0, 12)}" (${junk.length} characters)`, junk);
  }
  await refusedProxy("signed with another secret", sign({}, "another-secret-another-secret-another"));
  const [head, , tail] = valid.split(".");
  const altered = Buffer.from(JSON.stringify({ ...claims, exp: claims.exp + 9999 })).toString("base64url");
  await refusedProxy("altered after signing", `${head}.${altered}.${tail}`);
  await refusedProxy("the algorithm none", sign({}, "", "none"));
  await refusedProxy("another algorithm, even with the right secret", sign({}, undefined, "HS512"));
  await refusedProxy("expired a second ago", sign({ exp: Date.now() / 1000 - 1 }));
  await refusedProxy("no expiry", sign({ exp: undefined }));
  for (const iss of ["evil", "Netlify", undefined]) await refusedProxy(`issuer ${iss}`, sign({ iss }));
  for (const deploy_context of ["deploy-preview", "branch-deploy", "dev", "Production", "", undefined, ["production"]]) {
    await refusedProxy(`deploy context ${JSON.stringify(deploy_context)}`, sign({ deploy_context }));
  }
  for (const netlify_id of ["99999999-2222-4333-8444-555555555555", "", undefined, [proxy.NETLIFY_SITE_ID]]) {
    await refusedProxy(`site id ${JSON.stringify(netlify_id)}`, sign({ netlify_id }));
  }
  for (const site_url of ["https://evil.example", "http://clinic.example", "https://clinic.example/", "https://clinic.example.evil.com", "https://65f0--clinic.example", "", undefined]) {
    await refusedProxy(`site address ${JSON.stringify(site_url)}`, sign({ site_url }));
  }
  for (const origin of ["https://65f0c1d2--clinic.example", "https://deploy-preview-1--clinic.example", "http://clinic.example", "null"]) {
    await refusedProxy(`a valid signature, but sent from ${origin}`, valid, { origin });
  }
  check("refused requests never reached Turnstile", turnstile.calls.length === 0);
  appointments.error = null;
  check("every refusal logs its reason once", reasons.length > 0 && reasons.every((line) => /^API request refused \(.+\)$/.test(line)));
  check("without the secret or a signature", !reasons.join().includes(proxy.NETLIFY_PROXY_SECRET) && !/eyJ/.test(reasons.join()));

  r = await through(valid, "POST", "/appointments", booking, { ip: "10.8.0.1", headers: { origin: "https://clinic.example" } });
  check("a signed booking works, and refused ones used no attempts", r.status === 201 && /remaining=9\b/.test(r.headers.get("ratelimit")), `${r.status} ${r.headers.get("ratelimit")}`);
  check("Turnstile still checked it", turnstile.calls.length === 1);
  check("a signed duplicate is still a 409", (await through(valid, "POST", "/appointments", booking)).status === 409);
  check("a signed booking without Turnstile is still a 403", /security check/.test((await through(valid, "POST", "/appointments", { ...booking, turnstileToken: "forged" })).json.message));
  check("signed but invalid details are still a 400", (await through(valid, "POST", "/appointments", { ...booking, age: 0 })).status === 400);
  const booked = appointments.docs[0];
  r = await through(sign({ site_url: "https://www.clinic.example" }), "POST", "/appointments/track", { token: "x" });
  check("the second listed address works", r.status === 404 && same(r.json, EXPIRED));

  // A signature alone must never open the admin area.
  for (const [method, path, body] of adminRoutes) {
    const reply = await through(valid, method, path, body);
    check(`signed but not logged in: ${method} …/${path.split("/").pop().replace(/^[a-f0-9]{24}$/, ":id")} is 401`, reply.status === 401 && reply.headers.get("cache-control") === NEVER_STORED);
  }
  check("signed with a wrong password is 401", (await through(valid, "POST", "/auth/login", { username: "doctor", password: "wrong" })).status === 401);
  const move = { from: "Pending", to: "Confirmed" };
  r = await through(valid, "PATCH", `/appointments/${booked._id}/status`, move, { signedIn: true, headers: { "x-csrf-token": "" } });
  check("signed and logged in, but without the CSRF token, is 403", r.status === 403 && /CSRF/.test(r.json.message) && stored(booked).status === "Pending");
  r = await through(valid, "PATCH", `/appointments/${booked._id}/status`, move, { signedIn: true });
  check("signed, logged in and with the CSRF token works", r.status === 200 && stored(booked).status === "Confirmed" && r.headers.get("cache-control") === NEVER_STORED);

  // The known limit, kept visible: nothing ties a signature to one request.
  const again = await Promise.all([through(valid, "GET", "/auth/me"), through(valid, "POST", "/appointments/track", {})]);
  check("known limit: one signature works for several requests until it expires", again[0].status === 401 && again[1].status === 404);

  const raw = async (path, options = {}) => fetch(site + path, { ...options, headers: { "x-nf-sign": valid, ...options.headers } });
  for (const [label, status, reply] of [
    ["an unknown /api address", 404, await raw("/api/nothing")],
    ["broken JSON", 400, await raw("/api/appointments", { method: "POST", headers: { "content-type": "application/json" }, body: "{" })],
  ]) {
    check(`${label} is ${status} and never stored`, reply.status === status && reply.headers.get("cache-control") === NEVER_STORED, `${reply.status} ${reply.headers.get("cache-control")}`);
  }
  const health = await fetch(`${site}/`);
  check("the health check needs no signature", health.status === 200 && (await health.text()) === "ok");
  console.error = realError;

  console.log("\nSettings for the check");
  const starts = (changes) => {
    try {
      createNetlifyOnly({ ...proxy, ...changes });
      return true;
    } catch (error) {
      return error.message.includes(proxy.NETLIFY_PROXY_SECRET) ? "leaked the secret" : false;
    }
  };
  check("starts when everything is set", starts({}) === true);
  for (const name of ["NETLIFY_PROXY_SECRET", "NETLIFY_SITE_ID", "NETLIFY_SITE_URLS"]) {
    for (const value of [undefined, "", " "]) {
      check(`will not start with ${name} ${JSON.stringify(value)}`, starts({ [name]: value }) === false);
    }
  }
  check("will not start with a short secret", starts({ NETLIFY_PROXY_SECRET: "x".repeat(31) }) === false);
  for (const url of ["clinic.example", "http://clinic.example", "https://clinic.example/", "https://clinic.example/api", "https://clinic.example, evil"]) {
    check(`will not start with the address "${url}"`, starts({ NETLIFY_SITE_URLS: url }) === false);
  }
  // One request without a signature: was it passed on, and what was the reply?
  const unsigned = (env) => {
    const seen = { passedOn: false };
    const res = { set: (_name, value) => { seen.cached = value; }, status: (code) => { seen.status = code; return res; }, json: () => res };
    console.error = () => {};
    try { createNetlifyOnly(env)({ get: () => undefined }, res, () => { seen.passedOn = true; }); } finally { console.error = realError; }
    return seen;
  };
  for (const mode of ["test", "production", "Production", "Development", "development ", "staging", "", undefined]) {
    let started = true;
    try { createNetlifyOnly({ NODE_ENV: mode }); } catch { started = false; }
    check(`NODE_ENV ${JSON.stringify(mode)} will not start without the settings`, !started);
    check(`NODE_ENV ${JSON.stringify(mode)} with the settings still refuses an unsigned request`, same(unsigned({ ...proxy, NODE_ENV: mode }), { passedOn: false, cached: NEVER_STORED, status: 403 }));
  }
  check("NODE_ENV development needs no settings and is still never stored", same(unsigned({ NODE_ENV: "development" }), { passedOn: true, cached: NEVER_STORED }));

  console.log("\nAcross everything");
  check("no reply ever contained a hash", !everyReply.includes("trackingTokenHash") && !everyReply.includes(HASH) && !everyReply.includes(sha256(secret)));
  const source = fs.readFileSync(new URL("../server.js", import.meta.url), "utf8");
  check("server.js allows no other website to call the API", !/\bcors\(/.test(source) && source.includes("app.use(helmet());"));
  const steps = ["app.use(helmet());", 'app.use("/api", createNetlifyOnly());', "app.use(express.json());", "app.use(createSessionMiddleware());", 'app.use("/api/auth"', 'app.use("/api/appointments"', 'app.get("/",'].map((step) => source.indexOf(step));
  check("server.js checks where a request came from before anything else", steps.every((at, i) => at > (steps[i - 1] ?? -1)), steps.join());

  r = await call("POST", "/auth/logout", {});
  check("after logout the old cookie is refused", r.status === 200 && (await call("GET", "/appointments")).status === 401);
} catch (error) {
  failed += 1;
  // Not console.error, which a test may have replaced.
  console.log(`\nTest run aborted: ${error?.stack}`);
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (guarded) await new Promise((resolve) => guarded.close(resolve));

  console.log(`\n${passed} passed, ${failed} failed.`);
  // Not process.exit(): on Windows it crashes while fetch sockets are still closing.
  process.exitCode = failed === 0 ? 0 : 1;
}
