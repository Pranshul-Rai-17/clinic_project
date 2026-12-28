import { CANCELLED_STATUS, checkRecords, COLLECTION, phoneEnding, shown } from "./bookingIndex.js";

// What the audit of the known test records found. Anything else means the
// data is not what this one-off repair was written for, so it refuses to run.
// (The audit reports a missing slot under "sessions".) Four slots are invalid
// and only four records fail, so both duplicates are among the invalid ones.
const EXPECTED_FAILURES = { duplicates: 1, phones: 0, statuses: 0, dates: 0, sessions: 3, slots: 1 };
const EXPECTED_RECORDS = 4;
const EXPECTED_STATUS = "Pending";

const CHANGE = { status: CANCELLED_STATUS };
const VERIFIED = ["phone", "appointmentDate", "slot", "session", "status", "createdAt", "updatedAt"];

class RepairRefused extends Error {}

const slotMissing = (doc) => doc.slot === undefined || doc.slot === null || doc.slot === "";

/** The values a record must still have when the repair is applied. */
function snapshot(doc) {
  const { phone, ...rest } = Object.fromEntries(VERIFIED.map((field) => [field, doc[field]]));

  return JSON.parse(JSON.stringify({ ...rest, phone: phoneEnding(phone) }));
}

/** Returns { errors, failing }: failing maps each problem record to its reasons. */
function inspect(docs) {
  const checks = checkRecords(docs);
  const errors = checks
    .filter(({ key, count }) => count !== EXPECTED_FAILURES[key])
    .map(({ key, label, count }) => `expected ${EXPECTED_FAILURES[key]} ${label}, found ${count}`);

  const failing = new Map();
  for (const { key, label, groups } of checks) {
    for (const doc of groups.flat()) {
      const reason = key === "sessions" && slotMissing(doc) ? "missing slot" : label;
      failing.set(doc, [...(failing.get(doc) ?? []), reason]);
      if (key === "sessions" && !slotMissing(doc)) {
        errors.push(`${doc._id}: the session problem is not caused by a missing slot`);
      }
    }
  }

  if (failing.size !== EXPECTED_RECORDS) {
    errors.push(`expected ${EXPECTED_RECORDS} records with problems, found ${failing.size}`);
  }
  for (const doc of failing.keys()) {
    if (doc.status !== EXPECTED_STATUS) errors.push(`${doc._id}: status is not ${EXPECTED_STATUS}`);
  }
  return { errors, failing };
}

/** Returns { errors, records }. Nothing is proposed if anything is unexpected. */
export function proposeRepairs(docs) {
  const { errors, failing } = inspect(docs);
  if (errors.length) return { errors, records: [] };

  const records = [...failing].map(([doc, why]) => ({
    _id: String(doc._id),
    expect: snapshot(doc),
    set: { ...CHANGE },
    why,
  }));
  return { errors: verifyPlan(records, docs).errors, records };
}

/** Checks a plan against the current records. Returns { errors, targets }. */
export function verifyPlan(records, docs) {
  const { errors, failing } = inspect(docs);
  const targets = new Set();

  for (const record of Array.isArray(records) ? records : []) {
    const id = String(record?._id);
    const refuse = (problem) => errors.push(`${id}: ${problem}`);
    const doc = docs.find((candidate) => String(candidate._id) === id);

    if (!doc) {
      refuse("no record with this id");
      continue;
    }
    if (targets.has(doc)) refuse("listed twice");
    if (!failing.has(doc)) refuse("this record has no problem to repair");
    targets.add(doc);

    const now = snapshot(doc);
    const expect = record.expect ?? {};
    for (const field of new Set([...VERIFIED, ...Object.keys(expect)])) {
      if (now[field] !== expect[field]) refuse(`${field} is not the expected value`);
    }
    if (JSON.stringify(record.set) !== JSON.stringify(CHANGE)) {
      refuse(`the only change allowed is status to ${CANCELLED_STATUS}`);
    }
  }

  // Try the changes in memory: every audit check must then pass.
  const after = docs.map((doc) => (targets.has(doc) ? { ...doc, ...CHANGE } : doc));
  for (const { label, count } of checkRecords(after)) {
    if (count) errors.push(`after the repair there would still be ${count} ${label}`);
  }

  return { errors, targets: [...targets] };
}

// ---- running -----------------------------------------------------------------
const readRecords = (db, session) =>
  db
    .collection(COLLECTION)
    .find({}, { projection: Object.fromEntries(VERIFIED.map((field) => [field, 1])), session })
    .toArray();

// Matches a record only while every verified field is exactly as it was read.
function exactFilter(doc) {
  const exact = (value) => {
    if (value === undefined) return { $exists: false };
    return value === null ? { $type: "null" } : { $eq: value };
  };

  return { _id: doc._id, ...Object.fromEntries(VERIFIED.map((field) => [field, exact(doc[field])])) };
}

function printChanges(records, docs) {
  for (const { _id } of records) {
    const doc = docs.find((candidate) => String(candidate._id) === _id);
    console.log(`\n  _id ${_id}`);
    console.log(
      `    date ${shown(doc.appointmentDate)}  slot ${shown(doc.slot)}  session ${shown(doc.session)}  ` +
        `phone ${phoneEnding(doc.phone)}  (all unchanged)`
    );
    console.log(`    status ${shown(doc.status)}  ->  ${shown(CHANGE.status)}`);
    console.log(`    why: ${inspect(docs).failing.get(doc).join("; ")}`);
  }
}

function printRefusal(errors) {
  console.log("\nREFUSED. Nothing was changed:");
  for (const error of errors) console.log(`  - ${error}`);
}

/**
 * Without `plan`: proposes one. With `plan`: checks it, and only with `apply`
 * writes it, all or nothing. Returns { code, plan }; code 0 fine, 1 not done,
 * 2 refused.
 */
export async function runRepair({ db, database, plan, apply, confirm, transaction }) {
  const docs = await readRecords(db);
  console.log(`  ${docs.length} record(s) read from "${database}".`);

  if (!plan) {
    const { errors, records } = proposeRepairs(docs);
    if (errors.length) {
      printRefusal(errors);
      return { code: 2 };
    }
    console.log("\nPROPOSED CHANGES, for review:");
    printChanges(records, docs);
    console.log("\nDRY RUN: nothing was changed.");
    return { code: 0, plan: { database, records } };
  }

  const { errors } = verifyPlan(plan.records, docs);
  if (plan.database !== database) errors.unshift("the plan was made for a different database");
  if (errors.length) {
    printRefusal(errors);
    return { code: 2 };
  }
  console.log("\nPLANNED CHANGES (every id and expected value matches):");
  printChanges(plan.records, docs);

  if (!apply) {
    console.log("\nDRY RUN: nothing was changed.");
    return { code: 0 };
  }
  if (!(await confirm())) {
    console.log("\nCancelled. Nothing was changed.");
    return { code: 1 };
  }

  try {
    await transaction(async (session) => {
      const current = verifyPlan(plan.records, await readRecords(db, session));
      if (current.errors.length) throw new RepairRefused();

      for (const doc of current.targets) {
        const result = await db.collection(COLLECTION).updateOne(exactFilter(doc), { $set: CHANGE }, { session });
        if (result.matchedCount !== 1) throw new RepairRefused();
      }
    });
  } catch (error) {
    if (!(error instanceof RepairRefused)) throw error;
    printRefusal(["a record changed while you were confirming; run the dry run again"]);
    return { code: 2 };
  }

  const remaining = checkRecords(await readRecords(db)).filter(({ count }) => count > 0);
  console.log(`\nCancelled ${plan.records.length} record(s).`);
  if (remaining.length) {
    console.log("New problems have appeared since. Run npm run index:bookings.");
    return { code: 2 };
  }
  console.log("Every record check now passes.");
  return { code: 0 };
}
