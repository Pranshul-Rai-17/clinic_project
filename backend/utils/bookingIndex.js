import { PHONE_PATTERN, slotsForDate } from "./bookingRules.js";
import { classifyStoredDate, isValidDateString } from "./istDate.js";

// One phone number may hold one booking per date and session. Cancelled
// bookings are left out of the index, so cancelling frees the session.
export const BLOCKING_STATUSES = ["Pending", "Confirmed", "Completed"];
export const CANCELLED_STATUS = "Cancelled";

export const BOOKING_INDEX_KEYS = { phone: 1, appointmentDate: 1, session: 1 };
export const BOOKING_INDEX_OPTIONS = {
  name: "one_active_booking_per_phone_session",
  unique: true,
  partialFilterExpression: { status: { $in: BLOCKING_STATUSES } },
};

export const COLLECTION = "appointments";
const MIN_MAJOR_VERSION = 6; // $in in a partial index needs MongoDB 6.0

/** True only for a duplicate-key error raised by the booking index. */
export function isBookingConflict(error) {
  return (
    error?.code === 11000 &&
    Object.keys(error.keyPattern ?? {}).join() === Object.keys(BOOKING_INDEX_KEYS).join()
  );
}

// ---- record checks -----------------------------------------------------------
const shortId = (id) => `…${String(id).slice(-6)}`;

// Only used to spot duplicates hidden by formatting; nothing is rewritten.
function normalisePhone(value) {
  const digits = String(value ?? "").replace(/\D/g, "");

  return digits.replace(/^(?:0091|091|91|0)(?=\d{10}$)/, "");
}

const calendarDate = (value) =>
  isValidDateString(value) ? value : classifyStoredDate(value).date;

function sessionOfSlot(slot) {
  const half = typeof slot === "string" ? slot.trim().match(/(AM|PM)$/)?.[1] : undefined;

  return half && (half === "AM" ? "Morning" : "Evening");
}

/**
 * Returns [{ key, label, count, ids, groups }] for every check. A clean check has
 * count 0. `groups` holds the failing records, duplicates together.
 */
export function checkRecords(docs) {
  // The index ignores cancelled records, so their old slot data cannot break it.
  const inIndex = (doc) => BLOCKING_STATUSES.includes(doc.status);
  const single = (key, label, test) => {
    const failing = docs.filter(test);
    return {
      key,
      label,
      count: failing.length,
      ids: failing.map((doc) => shortId(doc._id)),
      groups: failing.map((doc) => [doc]),
    };
  };

  const groups = new Map();
  for (const doc of docs) {
    const phone = normalisePhone(doc.phone);
    const date = calendarDate(doc.appointmentDate);
    if (!inIndex(doc) || !phone || !date) continue;

    const key = JSON.stringify([phone, date, doc.session]);
    groups.set(key, [...(groups.get(key) ?? []), doc]);
  }
  const duplicates = [...groups.values()].filter((group) => group.length > 1);

  return [
    {
      key: "duplicates",
      label: "groups with the same phone, date and session",
      count: duplicates.length,
      ids: duplicates.map((group) => `[${group.map((doc) => shortId(doc._id)).join(" ")}]`),
      groups: duplicates,
    },
    single(
      "phones",
      "phone numbers not stored as 10 plain digits",
      (doc) => typeof doc.phone !== "string" || !PHONE_PATTERN.test(doc.phone)
    ),
    single(
      "statuses",
      "missing or unknown statuses",
      (doc) => ![...BLOCKING_STATUSES, CANCELLED_STATUS].includes(doc.status)
    ),
    single("dates", "dates not stored as YYYY-MM-DD text", (doc) => !isValidDateString(doc.appointmentDate)),
    single(
      "sessions",
      "sessions that are missing or do not match the slot",
      (doc) => inIndex(doc) && (!doc.session || doc.session !== sessionOfSlot(doc.slot))
    ),
    // A missing slot is already reported by the check above.
    single("slots", "slots not offered on that weekday", (doc) => {
      const date = calendarDate(doc.appointmentDate);
      return inIndex(doc) && Boolean(date && doc.slot) && !slotsForDate(date).includes(doc.slot);
    }),
  ];
}

/**
 * Whether a record would pass every check if it were active. The audit skips
 * slot data on cancelled records, so the staff status endpoint must call this
 * before reactivating one, and answer 409 when isBookingConflict() is true.
 */
export const canBeActive = (doc) =>
  checkRecords([{ ...doc, status: BLOCKING_STATUSES[0] }]).every(({ count }) => count === 0);

// Never shows a whole phone number, even if the stored value is very short.
export function phoneEnding(value) {
  const digits = String(value ?? "").replace(/\D/g, "");

  return digits.length > 4 ? `ends ${digits.slice(-4)}` : "missing or too short";
}

export const shown = (value) => (value === undefined ? "(missing)" : JSON.stringify(value));

/** Lines describing each failing record. Names, emails and reasons are never read. */
export function describeFailures(checks) {
  return checks.flatMap(({ label, groups }) =>
    groups.flatMap((group, index) => [
      `\n  ${label} (${index + 1} of ${groups.length})`,
      ...group.map(
        (doc) =>
          `    _id ${doc._id}  date ${shown(doc.appointmentDate)}  slot ${shown(doc.slot)}  ` +
          `session ${shown(doc.session)}  status ${shown(doc.status)}  phone ${phoneEnding(doc.phone)}`
      ),
    ])
  );
}

// ---- server and index checks -------------------------------------------------
const major = (version) => Number.parseInt(version, 10);

/** `fcv` is undefined when the database user is not allowed to read it. */
export function serverSupportsIndex(version, fcv) {
  if (!(major(version) >= MIN_MAJOR_VERSION)) return false;
  if (fcv !== undefined) return major(fcv) >= MIN_MAJOR_VERSION;

  // MongoDB 7 and later cannot run with a compatibility version below 6.0.
  return major(version) > MIN_MAJOR_VERSION;
}

async function readServer(db) {
  const { version } = await db.admin().command({ buildInfo: 1 });

  try {
    const reply = await db.admin().command({ getParameter: 1, featureCompatibilityVersion: 1 });
    return { version, fcv: reply.featureCompatibilityVersion?.version };
  } catch {
    return { version, fcv: undefined };
  }
}

/** "missing", "ready", or "conflict" when a different index is in the way. */
export function indexState(indexes) {
  const keys = JSON.stringify(BOOKING_INDEX_KEYS);
  const found = indexes.filter(
    (index) => index.name === BOOKING_INDEX_OPTIONS.name || JSON.stringify(index.key) === keys
  );
  if (found.length === 0) return "missing";

  const matches = found.every(
    (index) =>
      index.name === BOOKING_INDEX_OPTIONS.name &&
      JSON.stringify(index.key) === keys &&
      index.unique === true &&
      JSON.stringify(index.partialFilterExpression) ===
        JSON.stringify(BOOKING_INDEX_OPTIONS.partialFilterExpression)
  );
  return matches ? "ready" : "conflict";
}

/**
 * Checks everything and, only with `apply`, creates the index. Records are
 * never changed. `details` also lists each failing record. Returns the exit code: 0 fine, 1 not done, 2 needs attention.
 */
export async function runBookingIndex({ db, apply, details, confirm }) {
  const exists = await db.listCollections({ name: COLLECTION }).toArray();
  if (exists.length === 0) {
    console.error(`No collection named "${COLLECTION}" in this database. Check MONGO_URI.`);
    return 1;
  }

  const collection = db.collection(COLLECTION);
  const mark = (ok) => (ok ? "PASS" : "FAIL");

  const { version, fcv } = await readServer(db);
  const supported = serverSupportsIndex(version, fcv);
  console.log(`  ${mark(supported)}  MongoDB ${version}, compatibility version ${fcv ?? "not readable"} (needs 6.0 or later)`);

  const state = indexState(await collection.indexes());
  console.log(`  ${mark(state !== "conflict")}  booking index: ${state}`);

  const docs = await collection
    .find({}, { projection: { phone: 1, appointmentDate: 1, session: 1, slot: 1, status: 1 } })
    .toArray();
  const checks = checkRecords(docs);
  console.log(`\n  ${docs.length} record(s) checked:`);
  for (const { label, count, ids } of checks) {
    console.log(`  ${mark(count === 0)}  ${count} ${label}${count ? `: ${ids.join(", ")}` : ""}`);
  }

  if (details) {
    const lines = describeFailures(checks);
    console.log(lines.length ? "\n  Records that need attention:" : "\n  No records need attention.");
    for (const line of lines) console.log(line);
  }

  if (!supported || state === "conflict" || checks.some(({ count }) => count > 0)) {
    console.log("\nNot ready. Nothing was changed. Resolve every FAIL above by hand, then run this again.");
    return 2;
  }
  if (state === "ready") {
    console.log("\nThe booking index is already in place. Nothing to do.");
    return 0;
  }
  if (!apply) {
    console.log("\nREAD ONLY: nothing was changed. Every check passed; run again with --apply to create the index.");
    return 0;
  }

  console.log("\nThis will create one unique index. No appointment is changed.");
  if (!(await confirm())) {
    console.log("\nCancelled. Nothing was changed.");
    return 1;
  }

  try {
    await collection.createIndex(BOOKING_INDEX_KEYS, BOOKING_INDEX_OPTIONS);
  } catch (error) {
    if (error?.code !== 11000) throw error;
    // The database's own message would contain a phone number.
    console.log("\nA duplicate booking arrived during the check. The index was not created. Run this again.");
    return 2;
  }

  if (indexState(await collection.indexes()) !== "ready") {
    console.error("\nThe index could not be confirmed. Run this again to check.");
    return 1;
  }
  console.log("\nThe booking index is in place.");
  return 0;
}
