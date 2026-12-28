// Checks the one-off booking repair.
//
//   npm run test:booking-repair      (from the backend folder)
//
// Never connects to MongoDB: an in-memory stand-in holds made-up records.

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { checkRecords } from "../utils/bookingIndex.js";
import { proposeRepairs, runRepair, verifyPlan } from "../utils/bookingRepair.js";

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
const id = (n) => new mongoose.Types.ObjectId(String(n).padStart(24, "0"));

// 4 February 2027 is a Thursday, 7 February a Sunday.
const record = (n, changes) => {
  const doc = {
    _id: id(n),
    patientName: "Private Name",
    email: "private@example.com",
    reason: "Private reason",
    phone: `98765000${String(n).padStart(2, "0")}`,
    appointmentDate: "2027-02-04",
    slot: "8:00 AM",
    session: "Morning",
    status: "Pending",
    createdAt: new Date(Date.UTC(2026, 0, n)),
    updatedAt: new Date(Date.UTC(2026, 0, n, 1)),
    ...changes,
  };
  for (const key of Object.keys(doc)) if (doc[key] === undefined) delete doc[key];
  return doc;
};

// The known situation: three missing slots and one Sunday slot, where two of
// those four are also duplicates of each other. All are Pending.
const known = (changes = {}) => [
  record(1, { phone: "9876500001", appointmentDate: "2027-02-07", slot: "7:30 AM", ...changes.sunday }),
  record(2, { phone: "9876500001", appointmentDate: "2027-02-07", slot: undefined, ...changes.twin }),
  record(3, { slot: undefined, ...changes.morning }),
  record(4, { slot: undefined, session: "Evening" }),
  record(5),
  record(6, { status: "Confirmed", slot: "8:00 PM", session: "Evening" }),
  record(7, { status: "Cancelled", slot: undefined }),
];
const CANCEL = { status: "Cancelled" };

// ---- stand-in database: any call not listed here throws ----
function fakeDb(docs, { beforeWrite } = {}) {
  let stored = docs.map((doc) => ({ ...doc }));
  let writes = 0;
  const only = (allowed) =>
    new Proxy(allowed, {
      get(target, key) {
        if (key === "then") return undefined;
        if (!(key in target)) throw new Error(`unexpected database call: ${String(key)}`);
        return target[key];
      },
    });
  const matches = (doc, filter) =>
    Object.entries(filter).every(([key, test]) => {
      if (key === "_id") return doc._id.equals(test);
      if ("$exists" in test) return key in doc === test.$exists;
      if ("$type" in test) return doc[key] === null;
      return same(doc[key], test.$eq);
    });
  const collection = only({
    find: (_filter, { projection }) => ({
      toArray: async () =>
        stored.map((doc) => Object.fromEntries(Object.entries(doc).filter(([key]) => key === "_id" || projection[key]))),
    }),
    updateOne: async (filter, update, { session }) => {
      if (session !== "session" || !same(Object.keys(update), ["$set"])) throw new Error("unsafe update");
      writes += 1;
      beforeWrite?.(writes, stored);
      const doc = stored.find((candidate) => matches(candidate, filter));
      if (doc) Object.assign(doc, update.$set);
      return { matchedCount: doc ? 1 : 0 };
    },
  });
  return {
    db: only({ collection: () => collection }),
    transaction: async (work) => {
      const before = stored.map((doc) => ({ ...doc }));
      try {
        await work("session");
      } catch (error) {
        stored = before;
        throw error;
      }
    },
    records: () => stored,
    writes: () => writes,
  };
}

async function run(fake, { plan, apply = false, confirm = async () => true, database = "clinic" } = {}) {
  const lines = [];
  const { log, error } = console;
  console.log = console.error = (line) => lines.push(String(line));
  try {
    const result = await runRepair({ db: fake.db, database, plan, apply, confirm, transaction: fake.transaction });
    return { ...result, output: lines.join("\n") };
  } finally {
    Object.assign(console, { log, error });
  }
}

try {
  console.log("\nProposal");
  const docs = known();
  const { errors, records } = proposeRepairs(docs);
  const at = (list, n) => list.find((item) => item._id === String(id(n)));
  check("exactly the four problem records are proposed", errors.length === 0 && same(records.map((item) => item._id).sort(), [1, 2, 3, 4].map((n) => String(id(n)))), errors.join("; "));
  check("the only change is status to Cancelled", records.every((item) => same(item.set, CANCEL)));
  check("both invalid duplicates are cancelled", Boolean(at(records, 1) && at(records, 2)));
  check(
    "reasons are given",
    same(at(records, 1).why, ["groups with the same phone, date and session", "slots not offered on that weekday"]) &&
      same(at(records, 2).why, ["groups with the same phone, date and session", "missing slot"]) &&
      same(at(records, 3).why, ["missing slot"])
  );
  for (const slot of [null, ""]) {
    const result = proposeRepairs(known({ morning: { slot } }));
    check(`a slot stored as ${JSON.stringify(slot)} counts as missing`, result.errors.length === 0 && result.records.length === 4, result.errors.join("; "));
  }

  console.log("\nRefusing unexpected data");
  const refusesProposal = (label, list) => {
    const result = proposeRepairs(list);
    check(label, result.errors.length > 0 && result.records.length === 0, JSON.stringify(result.records));
  };
  refusesProposal("already clean data", [record(5)]);
  refusesProposal("a valid booking in the duplicate group", [
    ...known({ twin: { phone: "9876500002" } }),
    record(8, { phone: "9876500001", appointmentDate: "2027-02-07" }),
  ]);
  refusesProposal("a third, valid member in the duplicate group", [...known(), record(8, { phone: "9876500001", appointmentDate: "2027-02-07" })]);
  refusesProposal("a second duplicate group", [...known(), record(8), record(9, { phone: "9876500008" })]);
  refusesProposal("no duplicate group", known({ twin: { phone: "9876500002" } }));
  refusesProposal("a fourth missing slot", [...known(), record(8, { slot: undefined })]);
  refusesProposal("a second weekday mismatch", [...known(), record(8, { slot: "9:30 AM" })]);
  refusesProposal("a bad phone", [...known(), record(8, { phone: "+919876500008" })]);
  refusesProposal("an unknown status", [...known(), record(8, { status: "Odd" })]);
  refusesProposal("an old-format date", known({ morning: { appointmentDate: new Date("2027-02-03T18:30:00Z") } }));
  refusesProposal("a session mismatch that is not a missing slot", known({ morning: { slot: "8:00 PM" } }));
  for (const status of ["Confirmed", "Completed"]) refusesProposal(`a problem record that is ${status}`, known({ morning: { status } }));

  console.log("\nRefusing a plan that does not match");
  check("the unedited plan is accepted", verifyPlan(records, docs).errors.length === 0);
  const refusesPlan = (label, edit) => {
    const plan = structuredClone(records);
    const replaced = edit(plan);
    check(label, verifyPlan(Array.isArray(replaced) ? replaced : plan, docs).errors.length > 0);
  };
  for (const field of ["phone", "appointmentDate", "slot", "session", "status", "createdAt", "updatedAt"]) {
    refusesPlan(`different expected ${field}`, (plan) => void (at(plan, 1).expect[field] = "something else"));
  }
  refusesPlan("a missing expected value", (plan) => void delete at(plan, 1).expect.updatedAt);
  refusesPlan("an extra expected field", (plan) => void (at(plan, 1).expect.other = 1));
  refusesPlan("null expected where the slot is absent", (plan) => void (at(plan, 3).expect.slot = null));
  refusesPlan("an unknown id", (plan) => void (at(plan, 1)._id = String(id(99))));
  refusesPlan("a record listed twice", (plan) => void plan.push(structuredClone(at(plan, 1))));
  refusesPlan("a repair left out", (plan) => plan.filter((item) => item !== at(plan, 3)));
  refusesPlan("an empty plan", () => []);
  check("a plan that is not a list", verifyPlan({}, docs).errors.length > 0 && verifyPlan(undefined, docs).errors.length > 0);
  const healthy = verifyPlan(
    [...records, { _id: String(id(5)), expect: { ...at(records, 3).expect, phone: "ends 0005", slot: "8:00 AM", createdAt: docs[4].createdAt.toISOString(), updatedAt: docs[4].updatedAt.toISOString() }, set: CANCEL }],
    docs
  ).errors;
  check("a healthy record, even with correct values", same(healthy, [`${id(5)}: this record has no problem to repair`]), healthy.join("; "));
  refusesPlan("a record without changes", (plan) => void (at(plan, 1).set = {}));
  refusesPlan("another status", (plan) => void (at(plan, 1).set.status = "Completed"));
  for (const field of ["slot", "session", "phone", "updatedAt"]) {
    refusesPlan(`also changing ${field}`, (plan) => void (at(plan, 1).set[field] = "8:00 AM"));
  }
  refusesPlan("a plan from the earlier version, with placeholder slots", (plan) => void (at(plan, 3).set = { slot: "7:30 AM" }));

  console.log("\nRunning the repair");
  let fake = fakeDb(known());
  const dry = await run(fake);
  check("the default run only proposes", dry.code === 0 && fake.writes() === 0 && dry.output.includes("DRY RUN") && same(dry.plan.records, records));
  check("output shows no names, emails, reasons or full phones", !/private|98765/i.test(dry.output + JSON.stringify(dry.plan)), dry.output);
  const plan = JSON.parse(JSON.stringify(dry.plan)); // as it comes back from the saved file
  let r = await run(fake, { plan });
  check("a plan without --apply writes nothing", r.code === 0 && fake.writes() === 0);
  r = await run(fake, { plan, apply: true, confirm: async () => false });
  check("no confirmation, no writes", r.code === 1 && fake.writes() === 0);
  r = await run(fake, { plan, apply: true, database: "other" });
  check("a plan for another database is refused", r.code === 2 && fake.writes() === 0);

  r = await run(fake, { plan, apply: true });
  const after = fake.records();
  check("applying cancels the four records", r.code === 0 && fake.writes() === 4 && checkRecords(after).every((c) => c.count === 0), r.output);
  check(
    "nothing is deleted or added, and only the four statuses differ",
    same(after, known().map((doc, i) => (i < 4 ? { ...doc, ...CANCEL } : doc)))
  );
  r = await run(fake, { plan, apply: true });
  check("running it again is refused", r.code === 2 && fake.writes() === 4);

  fake = fakeDb(known());
  r = await run(fake, {
    plan,
    apply: true,
    confirm: async () => {
      fake.records()[0].status = "Confirmed";
      return true;
    },
  });
  check("a change made while confirming stops the repair", r.code === 2 && fake.writes() === 0);
  fake = fakeDb(known(), {
    beforeWrite: (n, list) => {
      if (n === 4) for (const doc of list) doc.updatedAt = new Date();
    },
  });
  r = await run(fake, { plan, apply: true });
  check("a change before the last write undoes the first three", r.code === 2 && fake.writes() === 4 && same(fake.records(), known()));

  console.log("\nCommand line");
  // No database address, so the script cannot connect.
  const cli = (...args) =>
    spawnSync(process.execPath, [fileURLToPath(new URL("./repairBookings.js", import.meta.url)), ...args], {
      env: { ...process.env, MONGO_URI: "" },
      encoding: "utf8",
    });
  for (const args of [["--apply"], ["--apply", "--save-plan=x"], ["--plan=x", "--save-plan=y"], ["--plan"], ["--plan="], ["--force"], ["--plan=x", "--plan=y"]]) {
    const result = cli(...args);
    check(`${args.join(" ")} is refused with usage help`, result.status === 1 && result.stdout.includes("Usage:"), result.stdout + result.stderr);
  }
  for (const args of [[], ["--save-plan=x"], ["--plan=x"], ["--plan=x", "--apply"]]) {
    const result = cli(...args);
    check(`${args.join(" ") || "no option"} is understood`, result.stderr.includes("MONGO_URI is not set"), result.stdout + result.stderr);
  }
} catch (error) {
  failed += 1;
  console.error(`\nTest run aborted: ${error?.name ?? "Error"}: ${error?.message}`);
} finally {
  console.log(`\n${passed} passed, ${failed} failed.`);
  process.exitCode = failed === 0 ? 0 : 1;
}
