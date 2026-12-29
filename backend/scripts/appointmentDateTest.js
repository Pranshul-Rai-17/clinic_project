// Checks the public booking rules: dates, slots, patient details and the
// fields a visitor may set.
//
//   npm run test:dates      (from the backend folder)
//
// Never connects to MongoDB: the final insert is replaced with a stub.
// The clock is fixed, so results do not depend on the day the test runs.

import fs from "node:fs";
import express from "express";
import mongoose from "mongoose";
import errorHandler from "../middleware/errorHandler.js";
import Appointment from "../models/Appointment.js";
import appointmentRoutes from "../routes/appointmentRoutes.js";
import { isBookableDate, sessionForSlot, slotsForDate } from "../utils/bookingRules.js";
import { translations } from "../../src/data/translations.js";
import { indiaDay } from "../../src/utils/indiaDay.js";
import { isAge, isName } from "../../src/utils/patientFields.js";
import { toDateString } from "../../src/utils/toDateString.js";
import { TEST_HOSTNAME, TEST_SECRET, TEST_TOKEN, fakeTurnstile } from "./fakeTurnstile.js";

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

const setClock = (iso) => {
  Date.now = () => Date.parse(iso);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const words = (count) => Array(count).fill("word").join(" ");

const WEEKDAY = ["7:30 AM", "8:00 AM", "8:30 AM", "8:00 PM", "8:30 PM", "9:00 PM"];
const SUNDAY = ["8:00 AM", "8:30 AM", "9:00 AM", "9:30 AM", "10:00 AM"];
const ZONES = ["Asia/Kolkata", "Asia/Tokyo", "Asia/Dubai", "UTC", "Europe/London", "America/New_York"];

// Exactly what the booking form sends. 4 February 2027 is a Thursday.
const booking = (changes) => ({
  patientName: "Test Patient",
  age: 40,
  gender: "Male",
  phone: "9000000000",
  email: "",
  appointmentDate: "2027-02-04",
  slot: "8:00 AM",
  session: "Morning",
  reason: "Follow-up Consultation",
  existingPatient: false,
  ...changes,
});

const INVALID = { success: false, message: "Invalid appointment details. Please check the form and try again." };
const UNREADABLE = { success: false, message: "Invalid request." };

let inserted = [];
let insertError = null;
Appointment.collection.insertOne = async (doc) => {
  if (insertError) throw insertError;
  inserted.push(doc);
  return { acknowledged: true, insertedId: doc._id };
};
Appointment.collection.insertMany = async () => {
  throw new Error("a booking must never insert several records");
};

// A new address per request, so the booking limit does not stop the test.
let visitor = 0;
const nextIp = () => `10.0.${(visitor >> 8) & 255}.${visitor++ & 255}`;

let server;

try {
  console.log("\nBooking page dates");
  for (const zone of ZONES) {
    process.env.TZ = zone;
    const midnight = toDateString(new Date(2027, 1, 4));
    const lateEvening = toDateString(new Date(2027, 11, 31, 23, 59));
    check(
      `${zone}: the picked day is kept`,
      new Date(2027, 1, 4).getHours() === 0 && midnight === "2027-02-04" && lateEvening === "2027-12-31",
      `${midnight}, ${lateEvening}`
    );
  }
  process.env.TZ = "Asia/Kolkata";
  check(
    "the timezone switch works (India midnight is the previous day in UTC)",
    new Date(2027, 1, 4).toISOString() === "2027-02-03T18:30:00.000Z"
  );

  console.log("\nBookable dates (server rule and date picker, in every timezone)");
  const windows = [
    ["one millisecond before India midnight", "2026-12-26T18:29:59.999Z", ["2026-12-26", "2026-12-27", "2027-12-26", "2027-12-27"]],
    ["at India midnight", "2026-12-26T18:30:00.000Z", ["2026-12-27", "2026-12-28", "2027-12-27", "2027-12-28"]],
    ["the day before 29 February", "2028-02-28T06:00:00.000Z", ["2028-02-28", "2028-02-29", "2029-02-27", "2029-02-28"]],
    ["on 29 February", "2028-02-29T06:00:00.000Z", ["2028-02-29", "2028-03-01", "2029-02-28", "2029-03-01"]],
    ["28 February in a normal year", "2027-02-28T06:00:00.000Z", ["2027-02-28", "2027-03-01", "2028-02-28", "2028-02-29"]],
  ];
  for (const [label, now, [today, tomorrow, day365, day366]] of windows) {
    setClock(now);
    const wrong = ZONES.filter((zone) => {
      process.env.TZ = zone;
      const server = [today, tomorrow, day365, day366].map((date) => isBookableDate(date));
      const picker = [toDateString(indiaDay(1)), toDateString(indiaDay(365))];
      return !same(server, [false, true, true, false]) || !same(picker, [tomorrow, day365]);
    });
    check(`${label}: ${tomorrow} to ${day365} only`, wrong.length === 0, `wrong in ${wrong.join(", ")}`);
  }
  process.env.TZ = "UTC";
  setClock("2027-02-01T06:00:00.000Z");

  console.log("\nSlots and sessions");
  const page = fs.readFileSync(new URL("../../src/pages/Appointment.jsx", import.meta.url), "utf8");
  const pageSlots = (name) =>
    [...(page.match(new RegExp(`const ${name} = \\[([^\\]]*)\\]`))?.[1] ?? "").matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
  check("weekday slots match the booking page", same(pageSlots("weekdaySlots"), WEEKDAY) && same(slotsForDate("2027-02-08"), WEEKDAY));
  check("Sunday slots match the booking page", same(pageSlots("sundaySlots"), SUNDAY) && same(slotsForDate("2027-02-07"), SUNDAY));
  check(
    "AM slots are Morning, PM slots are Evening",
    [...WEEKDAY, ...SUNDAY].every((slot) => sessionForSlot(slot) === (slot.includes("AM") ? "Morning" : "Evening"))
  );

  console.log("\nReading stored records");
  const stored = Appointment.hydrate({ _id: new mongoose.Types.ObjectId(), appointmentDate: "2027-02-04" });
  check("a stored date string is returned unchanged", stored.toJSON().appointmentDate === "2027-02-04");

  console.log("\nPOST /api/appointments: accepted bookings");
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json());
  app.use("/api/appointments", appointmentRoutes);
  app.get("/fail", () => {
    throw new Error("secret-host.example.net failed");
  });
  app.use(errorHandler);
  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const send = async (body, contentType = "application/json", headers = {}) => {
    inserted = [];
    turnstile.calls = [];
    const response = await fetch(`${base}/api/appointments`, {
      method: "POST",
      headers: { "x-forwarded-for": nextIp(), ...(contentType && { "content-type": contentType }), ...headers },
      body,
    });
    const text = await response.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* not JSON */
    }
    return { status: response.status, json, text };
  };
  const post = (changes) => send(JSON.stringify({ turnstileToken: TEST_TOKEN, ...booking(changes) }));

  const accept = async (label, changes, expected = changes) => {
    const r = await post(changes);
    const saved = inserted[0];
    check(
      label,
      r.status === 201 &&
        r.json?.success === true &&
        r.json.message === "Appointment created successfully" &&
        inserted.length === 1 &&
        turnstile.calls.length === 1 &&
        Object.entries(expected).every(([key, value]) => saved[key] === value),
      `${r.status} ${r.text}`
    );
    return r;
  };
  const refuse = async (label, changes) => {
    const r = await post(changes);
    check(`refused: ${label}`, r.status === 400 && same(r.json, INVALID) && inserted.length === 0, `${r.status} ${r.text}`);
  };

  const normal = await accept("a normal booking is saved exactly as sent", {}, booking({ status: "Pending" }));
  check(
    "the response has only a message and the tracking token",
    same(Object.keys(normal.json), ["success", "message", "trackingToken"])
  );
  await accept("tomorrow", { appointmentDate: "2027-02-02" });
  await accept("day 365", { appointmentDate: "2028-02-01" });
  setClock("2028-02-28T06:00:00.000Z");
  await accept("29 February in a leap year", { appointmentDate: "2028-02-29" });
  setClock("2027-02-01T06:00:00.000Z");

  // 7 February 2027 is a Sunday; the 8th to the 13th are Monday to Saturday.
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  for (const [index, day] of days.entries()) {
    const appointmentDate = `2027-02-${String(7 + index).padStart(2, "0")}`;
    const offered = index === 0 ? SUNDAY : WEEKDAY;
    const wrong = [];
    for (const slot of new Set([...WEEKDAY, ...SUNDAY])) {
      const session = slot.includes("AM") ? "Morning" : "Evening";
      const forged = session === "Morning" ? "Evening" : "Morning";
      const r = await post({ appointmentDate, slot, session: forged });
      const ok = offered.includes(slot)
        ? r.status === 201 && inserted[0].slot === slot && inserted[0].session === session
        : r.status === 400 && inserted.length === 0;
      if (!ok) wrong.push(slot);
    }
    check(`${day}: only its ${offered.length} slots, forged session corrected`, wrong.length === 0, wrong.join(", "));
  }

  await accept("a missing session is worked out", { session: undefined }, { session: "Morning" });
  await accept("an invalid session is replaced", { session: { $ne: 1 } }, { session: "Morning" });
  await accept("age 1", { age: 1 });
  await accept("age 120", { age: 120 });
  await accept("gender Female", { gender: "Female" });
  await accept("gender Other", { gender: "Other" });
  await accept("two-letter name", { patientName: "Om" });
  await accept("Hindi name", { patientName: "राम कुमार" });
  await accept("spaces around text are trimmed", { patientName: "  Om Rai ", reason: " knee pain " }, { patientName: "Om Rai", reason: "knee pain" });
  await accept("a valid email", { email: "a.b+c@example.co.in" });
  await accept("no email field", { email: undefined }, { email: "" });
  await accept("an existing patient", { existingPatient: true });
  await accept("a 2-word reason", { reason: words(2) });
  await accept("a 200-word reason", { reason: words(200) });
  for (const language of ["en", "hi"]) {
    const options = translations[language].reasonOptions.slice(0, -1); // the last is "Other", sent as typed text
    const wrong = [];
    for (const reason of options) {
      const r = await post({ reason });
      if (r.status !== 201 || inserted[0].reason !== reason) wrong.push(reason);
    }
    check(`all ${options.length} listed reasons (${language})`, options.length === 12 && wrong.length === 0, wrong.join(", "));
  }

  console.log("\nName and age: the booking page and the server agree");
  const agree = async (field, pageRule, value, expected) => {
    const r = await post({ [field]: value });
    check(
      `${field} ${JSON.stringify(value)} is ${expected ? "accepted" : "refused"} by both`,
      pageRule(value) === expected && r.status === (expected ? 201 : 400) && inserted.length === (expected ? 1 : 0),
      `page ${pageRule(value)}, server ${r.status}`
    );
  };
  for (const age of [1, 40, 120]) await agree("age", isAge, age, true);
  for (const age of [0, 121, 40.5, -5, NaN]) await agree("age", isAge, age, false);
  for (const name of ["Om", " Om ", "A B", "राम", "Ramesh Kumar Sahu"]) await agree("patientName", isName, name, true);
  for (const name of ["", "A", "A ", " A", "   "]) await agree("patientName", isName, name, false);
  for (const language of ["en", "hi"]) {
    const t = translations[language];
    check(`error messages exist (${language})`, [t.nameTooShort, t.ageMin, t.ageMax, t.ageWhole].every(Boolean));
  }

  const injected = await post({
    _id: "aaaaaaaaaaaaaaaaaaaaaaaa",
    id: "aaaaaaaaaaaaaaaaaaaaaaaa",
    __v: 7,
    status: "Confirmed",
    createdAt: "2001-01-01T00:00:00.000Z",
    updatedAt: "2001-01-01T00:00:00.000Z",
    isAdmin: true,
    $set: { status: "Confirmed" },
  });
  const saved = inserted[0];
  check(
    "injected _id, __v, status, timestamps and extra fields are ignored",
    injected.status === 201 &&
      String(saved._id) !== "aaaaaaaaaaaaaaaaaaaaaaaa" &&
      saved.__v === 0 &&
      saved.status === "Pending" &&
      saved.createdAt.getUTCFullYear() > 2001 &&
      saved.updatedAt.getUTCFullYear() > 2001 &&
      !["id", "isAdmin", "$set"].some((key) => key in saved),
    injected.text
  );

  console.log("\nPOST /api/appointments: refused bookings");
  for (const field of Object.keys(booking()).filter((key) => key !== "email" && key !== "session")) {
    await refuse(`missing ${field}`, { [field]: undefined });
    await refuse(`null ${field}`, { [field]: null });
    await refuse(`${field} sent as a list`, { [field]: [booking()[field]] });
    await refuse(`${field} sent as an object`, { [field]: { $ne: null } });
  }
  await refuse("today", { appointmentDate: "2027-02-01" });
  await refuse("yesterday", { appointmentDate: "2027-01-31" });
  await refuse("day 366", { appointmentDate: "2028-02-02" });
  await refuse("a day that does not exist", { appointmentDate: "2027-02-30" });
  await refuse("29 February in a non-leap year", { appointmentDate: "2027-02-29" });
  await refuse("month 13", { appointmentDate: "2027-13-01" });
  await refuse("UTC timestamp", { appointmentDate: "2027-02-03T18:30:00.000Z" });
  await refuse("timestamp in milliseconds", { appointmentDate: 1801679400000 });
  await refuse("other date format", { appointmentDate: "04/02/2027" });
  await refuse("empty date", { appointmentDate: "" });
  for (const slot of ["3:33 AM", "8:00 am", "08:00 AM", " 8:00 AM", "8:00", "", 800]) {
    await refuse(`slot ${JSON.stringify(slot)}`, { slot });
  }
  for (const age of [0, 121, -5, 40.5, "40", "", true]) await refuse(`age ${JSON.stringify(age)}`, { age });
  for (const name of ["", "   ", "A", " A ", 12345]) await refuse(`name ${JSON.stringify(name)}`, { patientName: name });
  for (const gender of ["", "male", "Unknown"]) await refuse(`gender ${JSON.stringify(gender)}`, { gender });
  for (const phone of ["", "5000000000", "900000000", "90000000000", "+919000000000", "90000 00000", "9000000000\n", 9000000000]) {
    await refuse(`phone ${JSON.stringify(phone)}`, { phone });
  }
  for (const email of ["name", "a@b", "a b@c.de", "a@b.c d", "@b.co", null, 5, ["a@b.co"], {}]) {
    await refuse(`email ${JSON.stringify(email)}`, { email });
  }
  for (const reason of ["", "   ", "pain", 12]) await refuse(`reason ${JSON.stringify(reason)}`, { reason });
  await refuse("a 201-word reason", { reason: words(201) });
  for (const value of ["Yes", "true", 1]) await refuse(`existing patient ${JSON.stringify(value)}`, { existingPatient: value });

  console.log("\nPOST /api/appointments: malformed requests");
  const malformed = [
    ["a list of bookings", JSON.stringify([booking(), booking()]), "application/json", 400, INVALID],
    ["a list holding one booking", JSON.stringify([booking()]), "application/json", 400, INVALID],
    ["an empty list", "[]", "application/json", 400, INVALID],
    ["an empty object", "{}", "application/json", 400, INVALID],
    ["no body", undefined, null, 400, INVALID],
    ["a body that is not JSON", "hello", "text/plain", 400, INVALID],
    ["null", "null", "application/json", 400, UNREADABLE],
    ["a bare string", '"hello"', "application/json", 400, UNREADABLE],
    ["broken JSON", '{"patientName": "Test', "application/json", 400, UNREADABLE],
    ["an oversized body", JSON.stringify(booking({ reason: words(30000) })), "application/json", 413, UNREADABLE],
  ];
  for (const [label, body, type, status, expected] of malformed) {
    const r = await send(body, type);
    check(`refused: ${label} (${status})`, r.status === status && same(r.json, expected) && inserted.length === 0, `${r.status} ${r.text}`);
  }

  console.log("\nSecurity check");
  const REFUSED = { success: false, message: "The security check did not succeed. Please try again." };
  const UNAVAILABLE = {
    success: false,
    message: "The security check is not available. Please reload the page or call the clinic.",
  };
  const logged = [];
  const realError = console.error;
  console.error = (...parts) => logged.push(parts.join(" "));
  const outcome = async (label, status, { reply = null, changes = {}, headers, calls = 1 } = {}) => {
    turnstile.reply = reply;
    const r = await send(JSON.stringify({ turnstileToken: TEST_TOKEN, ...booking(changes) }), undefined, headers);
    turnstile.reply = null;
    const wanted = { 403: REFUSED, 503: UNAVAILABLE }[status];
    check(
      `${label} (${status})`,
      r.status === status &&
        (wanted ? same(r.json, wanted) : r.json.success === true) &&
        inserted.length === (status === 201 ? 1 : 0) &&
        turnstile.calls.length === calls,
      `${r.status} ${r.text} calls ${turnstile.calls.length}`
    );
    return r;
  };
  const answer = (body, init) => () => Response.json(body, init);
  const solvedOn = (hostname) => answer({ success: true, hostname, "error-codes": [] });

  for (const token of [undefined, null, "", 5, {}, [TEST_TOKEN], "x".repeat(2049)]) {
    const label = typeof token === "string" ? `a ${token.length}-character token` : `token ${JSON.stringify(token)}`;
    await outcome(label, 403, { changes: { turnstileToken: token }, calls: 0 });
  }
  await outcome("a forged token", 403, { changes: { turnstileToken: "forged" } });
  for (const code of ["invalid-input-response", "timeout-or-duplicate"]) {
    await outcome(code, 403, { reply: answer({ success: false, "error-codes": [code] }) });
  }
  for (const code of ["invalid-input-secret", "internal-error", "bad-request"]) {
    await outcome(code, 503, { reply: answer({ success: false, "error-codes": [code] }) });
  }
  await outcome("Cloudflare cannot be reached", 503, { reply: async () => { throw new TypeError("fetch failed"); } });
  await outcome("Cloudflare never answers", 503, {
    reply: ({ signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))),
  });
  await outcome("a reply that is not JSON", 503, { reply: () => new Response("<html>") });
  await outcome("a server error that claims success", 503, {
    reply: answer({ success: true, hostname: TEST_HOSTNAME }, { status: 500 }),
  });
  for (const body of [null, [], {}, "yes", { success: "true", hostname: TEST_HOSTNAME }, { success: 1, hostname: TEST_HOSTNAME }, { success: false, hostname: TEST_HOSTNAME }, { hostname: TEST_HOSTNAME }]) {
    await outcome(`the reply ${JSON.stringify(body)}`, 503, { reply: answer(body) });
  }

  const early = await post({ age: 0 });
  check("invalid details are a 400 and never reach Cloudflare", early.status === 400 && same(early.json, INVALID) && turnstile.calls.length === 0);
  const clean = await post({});
  check("the booking is Pending and does not keep the token", clean.status === 201 && inserted[0].status === "Pending" && !JSON.stringify(inserted[0]).includes(TEST_TOKEN) && !("turnstileToken" in inserted[0]));
  check("only the key and the token are sent to Cloudflare", same(turnstile.calls, [{ secret: TEST_SECRET, response: TEST_TOKEN }]));

  console.log("\nSecurity check: where it was solved");
  const withHosts = async (list, run) => {
    process.env.TURNSTILE_ALLOWED_HOSTNAMES = list;
    await run();
    process.env.TURNSTILE_ALLOWED_HOSTNAMES = TEST_HOSTNAME;
  };
  await withHosts("localhost", async () => {
    await outcome("localhost", 201, { reply: solvedOn("localhost") });
    await outcome("LOCALHOST", 201, { reply: solvedOn("LOCALHOST") });
    for (const name of ["evil.com", "localhost.evil.com", "evil-localhost", "www.localhost", "127.0.0.1", "localhost,evil.com", " localhost", "", null, undefined, 5, ["localhost"]]) {
      await outcome(`solved on ${JSON.stringify(name)}`, 403, { reply: solvedOn(name) });
    }
    await outcome("Cloudflare's test keys, in the normal setup", 403);
    await outcome("a request that claims to be from localhost", 403, {
      reply: solvedOn("evil.com"),
      changes: { hostname: "localhost" },
      headers: { origin: "http://localhost:5173", referer: "http://localhost:5173/", "x-forwarded-host": "localhost" },
    });
    await outcome("a request that claims to be from elsewhere", 201, {
      reply: solvedOn("localhost"),
      changes: { hostname: "evil.com" },
      headers: { origin: "https://evil.com", referer: "https://evil.com/" },
    });
  });
  await withHosts(" Clinic.example , ,localhost ", async () => {
    await outcome("the first of several names", 201, { reply: solvedOn("clinic.example") });
    await outcome("the last of several names", 201, { reply: solvedOn("localhost") });
    await outcome("www. of a listed name", 403, { reply: solvedOn("www.clinic.example") });
  });
  for (const list of ["", " ", ",", " , ,"]) {
    await withHosts(list, () => outcome(`the list ${JSON.stringify(list)}`, 503, { calls: 0 }));
  }

  console.log("\nSecurity check: no way around it");
  const environment = process.env.NODE_ENV;
  for (const mode of ["production", "development", "test", undefined]) {
    if (mode) process.env.NODE_ENV = mode;
    else delete process.env.NODE_ENV;
    await outcome(`NODE_ENV ${mode}: no token`, 403, { changes: { turnstileToken: undefined }, calls: 0 });
    delete process.env.TURNSTILE_ALLOWED_HOSTNAMES;
    await outcome(`NODE_ENV ${mode}: no list`, 503, { calls: 0 });
    process.env.TURNSTILE_ALLOWED_HOSTNAMES = TEST_HOSTNAME;
    delete process.env.TURNSTILE_SECRET_KEY;
    await outcome(`NODE_ENV ${mode}: no key`, 503, { calls: 0 });
    process.env.TURNSTILE_SECRET_KEY = TEST_SECRET;
  }
  if (environment === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = environment;
  console.error = realError;
  check("every refusal is logged without the token or the key", logged.length > 0 && !/DUMMY|forged|xxxx|0x0000|1x0000/i.test(logged.join()));

  const usedByServer = new Set();
  const follow = (url) => {
    if (usedByServer.has(url.href)) return;
    usedByServer.add(url.href);
    for (const [, path] of fs.readFileSync(url, "utf8").matchAll(/(?:from|import)\s*\(?\s*["'](\.[^"']+)["']/g)) follow(new URL(path, url));
  };
  follow(new URL("../server.js", import.meta.url));
  const files = [...usedByServer];
  check("the server uses the real check and no test script", files.some((f) => f.endsWith("/utils/turnstile.js")) && !files.some((f) => f.includes("/scripts/")), files.join());
  const settings = new Set(fs.readFileSync(new URL("../utils/turnstile.js", import.meta.url), "utf8").match(/process\.env\.\w+|process\.env(?!\.)/g));
  check("the check has only its two settings", same([...settings].sort(), ["process.env.TURNSTILE_ALLOWED_HOSTNAMES", "process.env.TURNSTILE_SECRET_KEY"]), [...settings].join());

  console.log("\nUnexpected failures");
  insertError = new Error("secret-host.example.net refused the connection");
  const down = await post({});
  check(
    "a database failure is a 500 that hides the internal error",
    down.status === 500 && same(down.json, { success: false, message: "Appointment booking failed. Please try again." }),
    `${down.status} ${down.text}`
  );
  const crash = await fetch(`${base}/fail`);
  const crashBody = await crash.json();
  check(
    "any other failure is a generic JSON 500",
    crash.status === 500 && same(crashBody, { success: false, message: "Something went wrong. Please try again." }),
    `${crash.status} ${JSON.stringify(crashBody)}`
  );
  const serverSource = fs.readFileSync(new URL("../server.js", import.meta.url), "utf8");
  const uses = [...serverSource.matchAll(/^app\.(?:use|get)\((.*)$/gm)].map((m) => m[1]);
  check("server.js registers the error handler last", uses.at(-1) === "errorHandler);", uses.at(-1));
} catch (error) {
  failed += 1;
  console.error(`\nTest run aborted: ${error?.name ?? "Error"}: ${error?.message}`);
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));

  console.log(`\n${passed} passed, ${failed} failed.`);
  // Not process.exit(): on Windows it crashes while fetch sockets are still closing.
  process.exitCode = failed === 0 ? 0 : 1;
}
