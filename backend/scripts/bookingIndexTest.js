// Checks the "one booking per phone, date and session" rule and its index script.
//
//   npm run test:booking-index      (from the backend folder)
//
// Never connects to MongoDB. A small in-memory stand-in applies the index
// definition the way MongoDB does; it does not prove the real index works.

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import express from "express";
import mongoose from "mongoose";
import errorHandler from "../middleware/errorHandler.js";
import Admin from "../models/Admin.js";
import Appointment from "../models/Appointment.js";
import appointmentRoutes from "../routes/appointmentRoutes.js";
import {
  BLOCKING_STATUSES,
  CANCELLED_STATUS,
  canBeActive,
  checkRecords,
  indexState,
  isBookingConflict,
  runBookingIndex,
  serverSupportsIndex,
} from "../utils/bookingIndex.js";
import { translations } from "../../src/data/translations.js";
import { TEST_TOKEN, fakeTurnstile } from "./fakeTurnstile.js";

fakeTurnstile();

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

function duplicateKeyError(keys, doc) {
  return new mongoose.mongo.MongoServerError({
    message: `E11000 duplicate key error collection: clinic.appointments dup key: { phone: "${doc.phone}" }`,
    code: 11000,
    keyPattern: keys,
    keyValue: Object.fromEntries(Object.keys(keys).map((key) => [key, doc[key]])),
  });
}

// Written out in full, so a change to the definition has to be deliberate.
const EXPECTED_KEYS = { phone: 1, appointmentDate: 1, session: 1 };
const EXPECTED_OPTIONS = {
  name: "one_active_booking_per_phone_session",
  unique: true,
  partialFilterExpression: { status: { $in: ["Pending", "Confirmed", "Completed"] } },
};
const LIVE_INDEX = { v: 2, key: EXPECTED_KEYS, ...EXPECTED_OPTIONS };

// ---- in-memory stand-in for the collection and its index ----
const [indexKeys, indexOptions] = Appointment.schema.indexes()[0] ?? [{}, {}];
let records = [];
let nextError = null;

function store(doc) {
  const covered = (d) => indexOptions.partialFilterExpression.status.$in.includes(d.status);
  const clash = records.some(
    (other) =>
      String(other._id) !== String(doc._id) &&
      covered(doc) &&
      covered(other) &&
      Object.keys(indexKeys).every((key) => other[key] === doc[key])
  );
  if (clash) throw duplicateKeyError(indexKeys, doc);
  records = [...records.filter((other) => String(other._id) !== String(doc._id)), doc];
}
const setStatus = (doc, status) => store({ ...doc, status });

Appointment.collection.insertOne = async (doc) => {
  await new Promise((resolve) => setTimeout(resolve, 5));
  if (nextError) throw nextError;
  store(doc);
  return { acknowledged: true, insertedId: doc._id };
};

// ---- fake database for the index script: anything not listed here throws ----
function fakeDb({ docs = [], indexes = [], version = "8.0.4", fcv = "8.0", createError = null, missing = false } = {}) {
  const calls = [];
  const only = (allowed) =>
    new Proxy(allowed, {
      get(target, key) {
        if (key === "then") return undefined;
        if (!(key in target)) throw new Error(`unexpected database call: ${String(key)}`);
        return target[key];
      },
    });
  const db = only({
    listCollections: () => ({ toArray: async () => (missing ? [] : [{ name: "appointments" }]) }),
    admin: () =>
      only({
        command: async (command) => {
          if (command.buildInfo) return { version };
          if (command.getParameter && fcv) return { featureCompatibilityVersion: { version: fcv } };
          throw new Error("not authorised");
        },
      }),
    collection: () =>
      only({
        indexes: async () => indexes,
        // Returns only the requested fields, as MongoDB would.
        find: (_filter, { projection }) => ({
          toArray: async () =>
            docs.map((doc) => Object.fromEntries(Object.entries(doc).filter(([key]) => key === "_id" || projection[key]))),
        }),
        createIndex: async (keys, options) => {
          calls.push([keys, options]);
          if (createError) throw createError;
          indexes = [...indexes, { v: 2, key: keys, ...options }];
        },
      }),
  });
  return { db, calls };
}

async function runScript(setup, { apply = false, details = false, answer = true } = {}) {
  const { db, calls } = fakeDb(setup);
  const lines = [];
  const { log, error } = console;
  console.log = console.error = (line) => lines.push(String(line));
  let asked = 0;
  try {
    const code = await runBookingIndex({
      db,
      apply,
      details,
      confirm: async () => {
        asked += 1;
        return answer;
      },
    });
    return { code, created: calls, asked, output: lines.join("\n") };
  } finally {
    Object.assign(console, { log, error });
  }
}

const record = (changes) => ({
  _id: new mongoose.Types.ObjectId(),
  phone: "9000000000",
  appointmentDate: "2027-02-04",
  slot: "8:00 AM",
  session: "Morning",
  status: "Pending",
  ...changes,
});

// A new address per request, so the booking limit does not stop the test.
let visitor = 0;
const nextIp = () => `10.0.${(visitor >> 8) & 255}.${visitor++ & 255}`;

let server;

try {
  console.log("\nIndex definition");
  check("the model has exactly this one index", same(Appointment.schema.indexes(), [[EXPECTED_KEYS, EXPECTED_OPTIONS]]), JSON.stringify(Appointment.schema.indexes()));
  check("Appointment indexes are never created automatically", Appointment.schema.options.autoIndex === false);
  check(
    "Admin still creates its unique username index automatically",
    Admin.schema.options.autoIndex !== false &&
      mongoose.get("autoIndex") !== false &&
      Admin.schema.indexes().some(([keys, options]) => keys.username === 1 && options.unique === true)
  );
  check(
    "every status in the model either blocks or is Cancelled",
    same([...Appointment.schema.path("status").enumValues].sort(), [...BLOCKING_STATUSES, CANCELLED_STATUS].sort())
  );

  console.log("\nBooking the same session twice");
  Date.now = () => Date.parse("2027-02-01T06:00:00.000Z");
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json());
  app.use("/api/appointments", appointmentRoutes);
  app.use(errorHandler);
  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const book = async (changes) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/appointments`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": nextIp() },
      body: JSON.stringify({
        patientName: "Test Patient",
        age: 40,
        gender: "Male",
        phone: "9000000000",
        email: "",
        appointmentDate: "2027-02-04",
        slot: "8:00 AM",
        reason: "Follow-up Consultation",
        existingPatient: false,
        turnstileToken: TEST_TOKEN,
        ...changes,
      }),
    });
    return { status: response.status, json: await response.json() };
  };
  const CONFLICT = {
    success: false,
    message: "We could not complete this booking. Please try another session or date, or contact the clinic.",
  };

  check("the first booking is accepted", (await book()).status === 201);
  const again = await book({ slot: "8:30 AM", patientName: "Someone Else" });
  check("the same phone, date and session is a 409", again.status === 409 && records.length === 1, String(again.status));
  const unchecked = await book({ turnstileToken: "forged" });
  check("without the security check it is a 403, so nobody learns a booking exists", unchecked.status === 403 && records.length === 1, String(unchecked.status));
  check("the 409 has only the generic message", same(again.json, CONFLICT), JSON.stringify(again.json));
  check("the other session is accepted", (await book({ slot: "8:00 PM" })).status === 201);
  check("another date is accepted", (await book({ appointmentDate: "2027-02-05" })).status === 201);
  check("another phone is accepted", (await book({ phone: "9000000001" })).status === 201);

  records = [];
  const burst = await Promise.all(Array.from({ length: 20 }, () => book()));
  check(
    "20 bookings at once: one accepted, 19 refused",
    burst.filter((r) => r.status === 201).length === 1 && burst.filter((r) => r.status === 409).length === 19 && records.length === 1
  );

  console.log("\nCancelling and reactivating");
  for (const status of BLOCKING_STATUSES) {
    records = [];
    await book();
    setStatus(records[0], status);
    check(`a ${status} booking blocks another`, (await book()).status === 409);
  }
  records = [];
  await book();
  const first = records[0];
  setStatus(first, "Cancelled");
  check("cancelling frees the session", (await book()).status === 201 && records.length === 2);
  let reactivation = null;
  try {
    setStatus(first, "Confirmed");
  } catch (error) {
    reactivation = error;
  }
  check(
    "reactivating after someone rebooked is refused as a booking conflict",
    isBookingConflict(reactivation) && records.find((r) => r._id === first._id).status === "Cancelled"
  );
  setStatus(records.find((r) => r._id !== first._id), "Cancelled");
  setStatus({ ...first }, "Confirmed");
  check("reactivating works when the session is free, and blocks again", (await book()).status === 409);
  records = [record({ status: "Cancelled" }), record({ status: "Cancelled" })];
  check("several cancelled bookings never block", (await book()).status === 201);

  console.log("\nOther database errors");
  const FAILED = { success: false, message: "Appointment booking failed. Please try again." };
  const sample = { phone: "9000000000" };
  const others = [
    ["a duplicate _id", duplicateKeyError({ _id: 1 }, sample)],
    ["a duplicate on phone alone", duplicateKeyError({ phone: 1 }, sample)],
    ["a duplicate on a wider index", duplicateKeyError({ ...EXPECTED_KEYS, slot: 1 }, sample)],
    ["a duplicate without index details", Object.assign(new Error("E11000"), { code: 11000 })],
    ["another error naming the same fields", Object.assign(new Error("x"), { code: 112, keyPattern: EXPECTED_KEYS })],
  ];
  for (const [label, error] of others) {
    nextError = error;
    const r = await book({ phone: "9000000009" });
    check(`${label} stays a generic 500`, r.status === 500 && same(r.json, FAILED), `${r.status} ${JSON.stringify(r.json)}`);
  }
  nextError = null;

  console.log("\nBooking page message");
  const { en, hi } = translations;
  check("English matches the server", en.bookingConflict === CONFLICT.message);
  check("Hindi is translated", /[\u0900-\u097F]/.test(hi.bookingConflict ?? ""));

  console.log("\nServer support");
  for (const [version, fcv, expected] of [
    ["5.0.30", "5.0", false],
    ["6.0.1", "5.0", false],
    ["6.0.1", "6.0", true],
    ["6.0.1", undefined, false],
    ["7.0.2", undefined, true],
    ["7.0.2", "6.0", true],
    ["8.0.4", "8.0", true],
    ["10.0.0", "10.0", true],
    [undefined, undefined, false],
  ]) {
    check(`MongoDB ${version}, compatibility ${fcv ?? "unreadable"}: ${expected ? "supported" : "refused"}`, serverSupportsIndex(version, fcv) === expected);
  }

  console.log("\nExisting index");
  check("none", indexState([{ key: { _id: 1 }, name: "_id_" }]) === "missing");
  check("the right one", indexState([LIVE_INDEX]) === "ready");
  for (const [label, change] of [
    ["not unique", { unique: undefined }],
    ["a different filter", { partialFilterExpression: { status: { $in: ["Pending"] } } }],
    ["no filter", { partialFilterExpression: undefined }],
    ["different fields", { key: { phone: 1 } }],
    ["a different name", { name: "other" }],
  ]) {
    check(`${label} is a conflict`, indexState([{ ...LIVE_INDEX, ...change }]) === "conflict");
  }

  console.log("\nRecord checks");
  const DUPLICATE = 0, PHONE = 1, STATUS = 2, DATE = 3, SESSION = 4, SLOT = 5;
  const finds = (label, docs, expected) => {
    const counts = checkRecords(docs).map((c) => c.count);
    const wanted = [0, 0, 0, 0, 0, 0].map((_, i) => expected[i] ?? 0);
    check(label, same(counts, wanted), counts.join());
  };
  finds("clean records pass", [record(), record({ slot: "8:00 PM", session: "Evening" }), record({ appointmentDate: "2027-02-05" })], {});
  finds("exact duplicates", [record(), record({ slot: "8:30 AM" })], { [DUPLICATE]: 1 });
  finds("three of the same are one group", [record(), record(), record()], { [DUPLICATE]: 1 });
  finds("cancelled records are not duplicates", [record(), record({ status: "Cancelled" })], {});
  for (const phone of ["+91 90000 00000", "919000000000", "09000000000", "0091-9000000000", 9000000000]) {
    finds(`duplicate hidden by phone format ${JSON.stringify(phone)}`, [record(), record({ phone })], { [DUPLICATE]: 1, [PHONE]: 1 });
  }
  finds("duplicate hidden by the old date format", [record(), record({ appointmentDate: new Date("2027-02-03T18:30:00Z") })], { [DUPLICATE]: 1, [DATE]: 1 });
  for (const phone of [undefined, null, "", "12345", "5000000000"]) finds(`bad phone ${JSON.stringify(phone)}`, [record({ phone })], { [PHONE]: 1 });
  finds("records without a phone are not grouped together", [record({ phone: "" }), record({ phone: "" })], { [PHONE]: 2 });
  for (const status of [undefined, null, "", "pending", "Booked"]) finds(`bad status ${JSON.stringify(status)}`, [record({ status })], { [STATUS]: 1 });
  finds("an unknown status fails on its own, not as a duplicate", [record(), record({ status: "Booked" })], { [STATUS]: 1 });
  finds("an unknown status fails even with a missing slot", [record({ status: "Booked", slot: undefined })], { [STATUS]: 1 });
  for (const date of [undefined, null, "2027-02-30", "04/02/2027", new Date(NaN), new Date("2027-02-04T09:15:00Z")]) {
    finds(`bad date ${JSON.stringify(date)}`, [record({ appointmentDate: date })], { [DATE]: 1 });
  }
  for (const change of [{ session: "Evening" }, { session: undefined }, { slot: undefined }, { slot: undefined, session: undefined }]) {
    finds(`session problem ${JSON.stringify(change)}`, [record(change)], { [SESSION]: 1 });
  }

  finds("a slot that is not a time", [record({ slot: "Any time" })], { [SESSION]: 1, [SLOT]: 1 });
  // 7 February 2027 is a Sunday.
  const SUNDAY = "2027-02-07";
  for (const slot of ["7:30 AM", "8:00 PM", "8:30 PM", "9:00 PM"]) {
    finds(`${slot} on a Sunday`, [record({ appointmentDate: SUNDAY, slot, session: slot.endsWith("AM") ? "Morning" : "Evening" })], { [SLOT]: 1 });
  }
  for (const slot of ["9:00 AM", "9:30 AM", "10:00 AM"]) finds(`${slot} on a weekday`, [record({ slot })], { [SLOT]: 1 });
  finds("slots offered on both kinds of day pass", [record(), record({ appointmentDate: SUNDAY }), record({ appointmentDate: SUNDAY, slot: "8:30 AM", phone: "9000000001" })], {});
  for (const change of [{ slot: undefined }, { session: undefined }, { session: "Evening" }, { appointmentDate: SUNDAY, slot: "7:30 AM" }]) {
    finds(`cancelled record passes with ${Object.keys(change).join("/")} problem`, [record({ ...change, status: "Cancelled" })], {});
    for (const status of BLOCKING_STATUSES) {
      const [, , , , session, slot] = checkRecords([record({ ...change, status })]).map((c) => c.count);
      check(`the same problem fails when ${status}`, session + slot === 1, `${session}, ${slot}`);
    }
    check("and it may not be reactivated", !canBeActive(record({ ...change, status: "Cancelled" })));
  }
  check("a sound cancelled record may be reactivated", canBeActive(record({ status: "Cancelled" })));
  finds("a cancelled record still needs a valid phone and date", [record({ status: "Cancelled", phone: "12", appointmentDate: "x" })], { [PHONE]: 1, [DATE]: 1 });
  finds("the weekday is found for an old-format date", [record({ appointmentDate: new Date("2027-02-06T18:30:00Z"), slot: "7:30 AM" })], { [DATE]: 1, [SLOT]: 1 });

  console.log("\nIndex script");
  const clean = { docs: [record(), record({ phone: "9000000001" })] };
  let r = await runScript(clean);
  check("default run on clean data reports ready and changes nothing", r.code === 0 && r.created.length === 0 && r.asked === 0 && r.output.includes("READ ONLY"));
  r = await runScript(clean, { apply: true });
  check("--apply on clean data creates exactly this index", r.code === 0 && same(r.created, [[EXPECTED_KEYS, EXPECTED_OPTIONS]]) && r.asked === 1);
  r = await runScript(clean, { apply: true, answer: false });
  check("--apply without confirmation changes nothing", r.code === 1 && r.created.length === 0);
  r = await runScript({ ...clean, indexes: [LIVE_INDEX] }, { apply: true });
  check("--apply with the index in place changes nothing", r.code === 0 && r.created.length === 0 && r.asked === 0);
  r = await runScript({ docs: [record(), record({ status: "Cancelled", slot: undefined })] }, { apply: true });
  check("--apply is not blocked by a cancelled record with a missing slot", r.code === 0 && r.created.length === 1);
  for (const [label, setup] of [
    ["duplicates", { docs: [record(), record()] }],
    ["a bad phone", { docs: [record({ phone: "+919000000000" })] }],
    ["an unknown status", { docs: [record({ status: "Booked" })] }],
    ["an old-format date", { docs: [record({ appointmentDate: new Date("2027-02-03T18:30:00Z") })] }],
    ["a session mismatch", { docs: [record({ session: "Evening" })] }],
    ["a weekday slot on a Sunday", { docs: [record({ appointmentDate: "2027-02-07", slot: "7:30 AM" })] }],
    ["an old server", { ...clean, version: "5.0.30", fcv: "5.0" }],
    ["an old compatibility version", { ...clean, version: "6.0.1", fcv: "5.0" }],
    ["an unreadable compatibility version on MongoDB 6", { ...clean, version: "6.0.1", fcv: null }],
    ["a different index in the way", { ...clean, indexes: [{ ...LIVE_INDEX, unique: undefined }] }],
  ]) {
    r = await runScript(setup, { apply: true });
    check(`--apply refuses: ${label}`, r.code === 2 && r.created.length === 0 && r.asked === 0, `${r.code}`);
  }
  r = await runScript({ missing: true }, { apply: true });
  check("--apply refuses: no appointments collection", r.code === 1 && r.created.length === 0);
  r = await runScript({ ...clean, createError: duplicateKeyError(EXPECTED_KEYS, record()) }, { apply: true });
  check("a duplicate arriving during creation is reported without the phone number", r.code === 2 && !r.output.includes("9000000000"));

  const messy = [record({ patientName: "Private Name" }), record({ patientName: "Private Name" }), record({ phone: "+919876543210", status: "Odd", appointmentDate: "2020-13-01" })];
  r = await runScript({ docs: messy });
  check(
    "output has short ids only: no phone, name, date or full id",
    messy.every((doc) => r.output.includes(`…${String(doc._id).slice(-6)}`) && !r.output.includes(String(doc._id))) &&
      !/90000|98765|Private|2027-|2020-|Odd/.test(r.output),
    r.output
  );

  console.log("\n--details");
  const personal = { patientName: "Private Name", email: "private@example.com", reason: "Private reason" };
  const pair = [record({ ...personal, phone: "9876543210" }), record({ ...personal, phone: "+91 98765 43210", slot: "8:30 AM" })];
  const odd = record({ ...personal, phone: "1234", status: "Odd", appointmentDate: new Date("2027-02-03T18:30:00Z"), slot: undefined });
  const healthy = record({ ...personal, phone: "9000001111" });
  const all = [...pair, odd, healthy];
  const plain = await runScript({ docs: all });
  r = await runScript({ docs: all }, { details: true });
  const line = (doc) => r.output.split("\n").find((text) => text.includes(`_id ${doc._id}`)) ?? "";
  check(
    "a failing record shows full id, date, slot, session, status and phone ending",
    line(pair[1]) === `    _id ${pair[1]._id}  date "2027-02-04"  slot "8:30 AM"  session "Morning"  status "Pending"  phone ends 3210`,
    line(pair[1])
  );
  check("both duplicates are listed together", r.output.includes(`(1 of 1)\n${line(pair[0])}\n${line(pair[1])}`), r.output);
  check(
    "missing, old-format and unknown values are readable, and a short phone is hidden",
    line(odd).endsWith('date "2027-02-03T18:30:00.000Z"  slot (missing)  session "Morning"  status "Odd"  phone missing or too short'),
    line(odd)
  );
  check("a record is listed under every check it fails", r.output.split(`_id ${odd._id}`).length - 1 === 3, r.output);
  check("records without problems are not listed", !r.output.includes(String(healthy._id)) && !r.output.includes("1111"));
  check("no names, emails, reasons or full phones", !/private|98765|43210|1234\b/i.test(r.output.replace(/_id \w+/g, "")), r.output);
  check("the exit code is the same and nothing is changed", r.code === plain.code && r.code === 2 && r.created.length === 0 && r.asked === 0);
  check(
    "it only adds lines to the default report",
    !plain.output.includes("_id ") && plain.output.split("\n").every((text) => r.output.split("\n").includes(text))
  );
  r = await runScript(clean, { details: true });
  check("clean data: nothing listed, nothing created", r.code === 0 && r.created.length === 0 && r.output.includes("No records need attention."));

  // The script file itself, with no database address, so it cannot connect.
  const cli = (...args) =>
    spawnSync(process.execPath, [fileURLToPath(new URL("./bookingIndex.js", import.meta.url)), ...args], {
      env: { ...process.env, MONGO_URI: "" },
      encoding: "utf8",
    });
  for (const args of [["--details", "--apply"], ["--apply", "--details"], ["--detail"]]) {
    const run = cli(...args);
    check(`${args.join(" ")} is refused with usage help`, run.status === 1 && run.stdout.includes("Usage:"), run.stdout + run.stderr);
  }
  const accepted = cli("--details");
  check("--details is accepted, then stops without a database address", accepted.status === 1 && accepted.stderr.includes("MONGO_URI is not set") && !accepted.stdout.includes("Usage:"), accepted.stdout + accepted.stderr);
} catch (error) {
  failed += 1;
  console.error(`\nTest run aborted: ${error?.name ?? "Error"}: ${error?.message}`);
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));

  console.log(`\n${passed} passed, ${failed} failed.`);
  // Not process.exit(): on Windows it crashes while fetch sockets are still closing.
  process.exitCode = failed === 0 ? 0 : 1;
}
