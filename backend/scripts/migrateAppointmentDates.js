// Converts appointment dates stored as Date values (moments in time) into
// calendar-date strings ("YYYY-MM-DD") in India time.
//
//   npm run migrate:dates                       DRY RUN (default): reads only, changes nothing
//   npm run migrate:dates -- --apply            backs up, asks you to confirm, then migrates
//   npm run migrate:dates -- --verify           reads only: reports the type of every stored date
//   npm run migrate:dates -- --restore="<file>" undo: puts back the original Date, but ONLY where the
//                                               record still holds exactly the value this tool wrote
//
// Safety:
//  * Nothing is ever deleted. Only the appointmentDate field is touched.
//  * It never runs on its own — you must pass --apply AND type MIGRATE.
//  * Before writing, a full backup of the collection is saved OUTSIDE the
//    project (default: <your home folder>/clinic-db-backups, or BACKUP_DIR).
//    The backup is then PROVEN exact: the file is read back, parsed, and every
//    document is re-serialised and compared BYTE-FOR-BYTE with the raw bytes
//    the database originally sent. Any difference in contents or BSON types
//    aborts the migration before anything is changed.
//  * The backup contains patient data. How well it is protected depends on the
//    folder permissions and on disk encryption — NOT on this script.
//    On Windows the file mode this script sets does not restrict access; see
//    the notes printed after the backup is written. Delete it once verified.
//  * Dates it cannot interpret with certainty are SKIPPED and listed — never guessed.
//  * It is safe to run repeatedly: already-migrated records are left alone.
//  * Output shows only the last 6 characters of each id and the dates —
//    never names, phone numbers or reasons.

import "dotenv/config";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import { readInput } from "../utils/cliPrompt.js";
import { classifyStoredDate, isValidDateString } from "../utils/istDate.js";

const { EJSON, serialize, deserialize } = mongoose.mongo.BSON;
const COLLECTION = "appointments";

const RULE_TEXT = {
  "ist-midnight": "midnight India time (booking page)",
  "utc-midnight": "bare date posted to the API",
};

// ---- command line ----------------------------------------------------------
const args = process.argv.slice(2);
const wantsApply = args.includes("--apply");
const wantsVerify = args.includes("--verify");
const restoreIndex = args.findIndex((a) => a === "--restore" || a.startsWith("--restore="));
const wantsRestore = restoreIndex !== -1;
let restoreFile = null;
if (wantsRestore) {
  const token = args[restoreIndex];
  restoreFile = token.includes("=") ? token.slice(token.indexOf("=") + 1) : args[restoreIndex + 1];
}

const knownFlags = args.filter(
  (a) => !(a === "--apply" || a === "--verify" || a === "--restore" || a.startsWith("--restore=") || a === restoreFile)
);
const modesChosen = [wantsApply, wantsVerify, wantsRestore].filter(Boolean).length;

function usage() {
  console.log(`
Usage (from the backend folder):
  npm run migrate:dates                        dry run - changes nothing
  npm run migrate:dates -- --apply             backup, confirm, then migrate
  npm run migrate:dates -- --verify            report stored date types (read-only)
  npm run migrate:dates -- --restore="<file>"  undo (only records unchanged since the migration)
`);
}

// ---- helpers ---------------------------------------------------------------
const shortId = (id) => `…${String(id).slice(-6)}`;
const describe = (value) =>
  value instanceof Date ? value.toISOString() : value === undefined ? "(missing)" : JSON.stringify(value);

function buildPlan(docs) {
  const plan = { convert: [], already: [], skip: [] };

  for (const doc of docs) {
    const value = doc.appointmentDate;

    if (value instanceof Date) {
      const result = classifyStoredDate(value);
      if (result.kind === "ist-midnight" || result.kind === "utc-midnight") {
        plan.convert.push({ _id: doc._id, stored: value, next: result.date, rule: RULE_TEXT[result.kind] });
      } else {
        plan.skip.push({
          _id: doc._id,
          stored: value,
          reason:
            result.kind === "invalid"
              ? "not a valid date"
              : "not midnight in India or UTC — the intended day depends on the creator's timezone; review by hand",
        });
      }
    } else if (typeof value === "string") {
      if (isValidDateString(value)) {
        plan.already.push({ _id: doc._id, stored: value });
      } else {
        plan.skip.push({ _id: doc._id, stored: value, reason: "text, but not in YYYY-MM-DD form; review by hand" });
      }
    } else {
      plan.skip.push({ _id: doc._id, stored: value, reason: "missing or unsupported type; review by hand" });
    }
  }

  return plan;
}

function printPlan(plan) {
  if (plan.convert.length) {
    console.log("\nWill be converted:");
    for (const item of plan.convert) {
      console.log(`  ${shortId(item._id)}  ${describe(item.stored)}  ->  ${item.next}   (${item.rule})`);
    }
  }
  if (plan.already.length) {
    console.log("\nAlready in the new format (left alone):");
    for (const item of plan.already) console.log(`  ${shortId(item._id)}  ${item.stored}`);
  }
  if (plan.skip.length) {
    console.log("\nNEEDS A HUMAN — will be skipped, not guessed:");
    for (const item of plan.skip) {
      console.log(`  ${shortId(item._id)}  ${describe(item.stored)}   (${item.reason})`);
    }
  }
  console.log(
    `\nSummary: ${plan.convert.length} to convert, ${plan.already.length} already done, ${plan.skip.length} need review.`
  );
}

const CLOUD_SYNC_FOLDER = /onedrive|dropbox|google ?drive|icloud|box sync/i;

function printBackupPrivacyNotes(dir) {
  console.log("It contains patient data. Keep it private, never commit it, and delete it once you have verified the migration.");

  if (process.platform === "win32") {
    console.log("\nWINDOWS NOTE: the permission mode this script sets is NOT enforced on Windows, so it does not");
    console.log("keep other people out. Who can open the file depends on the folder's permissions and on whether");
    console.log("the drive is encrypted (BitLocker). Check the folder with:");
    console.log(`  icacls "${dir}"`);
    console.log("and keep the backup on an encrypted drive.");
  }

  if (CLOUD_SYNC_FOLDER.test(dir)) {
    console.log("\n⚠️  WARNING: this folder looks like a cloud-synced folder. The backup may be uploaded to a third party.");
    console.log("   Set BACKUP_DIR to a folder that is not synced and run the migration again.");
  }
}

/**
 * Proves the backup file is an exact copy of the collection.
 *  1. the file on disk is exactly the text we wrote (nothing truncated/corrupted),
 *  2. it parses back with canonical EJSON,
 *  3. re-serialising each parsed document gives the SAME BYTES the database
 *     originally sent — so contents, field order and every BSON type
 *     (Int32 vs Double vs Long, Date, ObjectId...) are identical.
 */
async function verifyBackupFile(file, expectedText, rawDocs) {
  const onDisk = await fs.readFile(file, "utf8");
  if (onDisk !== expectedText) {
    throw new Error("Backup verification failed: the file on disk differs from what was written.");
  }

  const parsed = EJSON.parse(onDisk, { relaxed: false });
  if (!Array.isArray(parsed) || parsed.length !== rawDocs.length) {
    throw new Error("Backup verification failed: the document count does not match the collection.");
  }

  for (let i = 0; i < rawDocs.length; i += 1) {
    if (Buffer.compare(serialize(parsed[i]), rawDocs[i]) !== 0) {
      throw new Error(
        `Backup verification failed: record ${shortId(parsed[i]?._id)} (number ${i + 1}) does not round-trip exactly.`
      );
    }
  }
}

/**
 * Writes and verifies a backup. `rawDocs` are the documents exactly as the
 * server sent them (raw BSON bytes) — reading them normally would already have
 * flattened Int32/Double/Long into plain JS numbers and hidden any loss.
 * Throws (and removes the unverified file) if anything does not match.
 */
async function writeBackup(rawDocs) {
  const dir = process.env.BACKUP_DIR || path.join(os.homedir(), "clinic-db-backups");
  await fs.mkdir(dir, { recursive: true, mode: 0o700 });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(dir, `appointments-${mongoose.connection.name}-${stamp}.json`);

  // promoteValues:false keeps every BSON type distinct. Canonical EJSON
  // (relaxed:false) writes each type explicitly so it can be restored faithfully.
  const exact = rawDocs.map((raw) =>
    deserialize(raw, { promoteValues: false, promoteLongs: false, promoteBuffers: false })
  );
  const text = EJSON.stringify(exact, null, 2, { relaxed: false });

  try {
    // "wx" = refuse to overwrite an existing file. The mode below restricts the
    // file to its owner on Linux/macOS; on Windows it is NOT an access control.
    await fs.writeFile(file, text, { mode: 0o600, flag: "wx" });
    await verifyBackupFile(file, text, rawDocs);
  } catch (error) {
    if (error?.code !== "EEXIST") await fs.rm(file, { force: true }); // never leave an unverified copy of patient data behind
    throw error;
  }

  return { file, dir };
}
async function confirm(word) {
  const answer = await readInput(`Type ${word} (in capitals) to continue, anything else cancels: `);
  return answer.trim() === word;
}

// ---- modes -----------------------------------------------------------------
async function runDryRun(collection) {
  const docs = await collection.find({}, { projection: { appointmentDate: 1 } }).toArray();
  console.log(`Collection "${COLLECTION}" in database "${mongoose.connection.name}": ${docs.length} record(s).`);
  const plan = buildPlan(docs);
  printPlan(plan);
  console.log("\nDRY RUN — nothing was changed. Run again with --apply to migrate.");
  return plan.skip.length ? 2 : 0;
}

async function runApply(collection) {
  // One read, as raw bytes. The plan and the backup are both built from it,
  // so they describe exactly the same data.
  const rawDocs = await collection.find({}, { raw: true }).toArray();
  const docs = rawDocs.map((raw) => deserialize(raw));
  console.log(`Collection "${COLLECTION}" in database "${mongoose.connection.name}": ${docs.length} record(s).`);
  const plan = buildPlan(docs);
  printPlan(plan);

  if (plan.convert.length === 0) {
    console.log("\nNothing to convert.");
    return plan.skip.length ? 2 : 0;
  }

  console.log(`\nThis will change the appointmentDate field of ${plan.convert.length} record(s). Nothing is deleted.`);
  if (!(await confirm("MIGRATE"))) {
    console.log("\nCancelled. Nothing was changed.");
    return 1;
  }

  const { file: backupFile, dir: backupDir } = await writeBackup(rawDocs);
  console.log(`\nBackup saved and verified byte-for-byte: ${backupFile}`);
  printBackupPrivacyNotes(backupDir);

  // Each update only applies if the stored value is still exactly what we
  // read, so it can never overwrite a change made in the meantime.
  const result = await collection.bulkWrite(
    plan.convert.map((item) => ({
      updateOne: {
        filter: { _id: item._id, appointmentDate: item.stored },
        update: { $set: { appointmentDate: item.next } },
      },
    })),
    { ordered: false }
  );

  console.log(`\n✅ Converted ${result.modifiedCount} of ${plan.convert.length} record(s).`);
  if (result.modifiedCount !== plan.convert.length) {
    console.log("   Some records changed while the script ran and were left alone. Run the dry run again.");
    return 2;
  }
  if (plan.skip.length) {
    console.log(`   ${plan.skip.length} record(s) were skipped and still need review (see the list above).`);
    return 2;
  }
  console.log("   Next: run with --verify to confirm.");
  return 0;
}
async function runVerify(collection) {
  const docs = await collection.find({}, { projection: { appointmentDate: 1 } }).toArray();
  console.log(`Collection "${COLLECTION}" in database "${mongoose.connection.name}": ${docs.length} record(s).\n`);

  const counts = { "valid YYYY-MM-DD text": 0, "Date value (old format)": 0, "text in another format": 0, missing: 0, other: 0 };
  for (const doc of docs) {
    const value = doc.appointmentDate;
    if (typeof value === "string") counts[isValidDateString(value) ? "valid YYYY-MM-DD text" : "text in another format"] += 1;
    else if (value instanceof Date) counts["Date value (old format)"] += 1;
    else if (value === undefined || value === null) counts.missing += 1;
    else counts.other += 1;
  }

  for (const [label, count] of Object.entries(counts)) console.log(`  ${String(count).padStart(4)}  ${label}`);

  const clean = counts["valid YYYY-MM-DD text"] === docs.length;
  console.log(clean ? "\n✅ Every appointmentDate is a valid YYYY-MM-DD string." : "\n❌ Not clean yet — some records still need attention.");
  return clean ? 0 : 1;
}

async function readCurrentDates(collection, ids) {
  const docs = await collection
    .find({ _id: { $in: ids } }, { projection: { appointmentDate: 1 } })
    .toArray();
  return new Map(docs.map((doc) => [String(doc._id), { value: doc.appointmentDate }]));
}

function printRestorePlan(plan) {
  if (plan.restore.length) {
    console.log("\nWill be restored (still holds exactly the value the migration wrote):");
    for (const item of plan.restore) {
      console.log(`  ${shortId(item._id)}  ${JSON.stringify(item.expected)}  ->  ${item.original.toISOString()}`);
    }
  }
  if (plan.alreadyOriginal.length) {
    console.log("\nAlready holds the original Date (nothing to do):");
    for (const item of plan.alreadyOriginal) console.log(`  ${shortId(item._id)}  ${item.original.toISOString()}`);
  }
  if (plan.skipped.length) {
    console.log("\nSkipped — ambiguous original date (the migration never converted these, so there is nothing to undo):");
    for (const item of plan.skipped) console.log(`  ${shortId(item._id)}  ${item.original.toISOString()}`);
  }
  if (plan.conflicts.length) {
    console.log("\nCONFLICTS — left untouched:");
    for (const item of plan.conflicts) printConflict(item);
  }
  console.log(
    `\nSummary: ${plan.restore.length} to restore, ${plan.alreadyOriginal.length} already original, ` +
      `${plan.skipped.length} skipped, ${plan.conflicts.length} conflict(s).`
  );
}

function printConflict(item) {
  if (item.reason === "record no longer exists") {
    console.log(`  ${shortId(item._id)}  (${item.reason})`);
  } else {
    console.log(
      `  ${shortId(item._id)}  now ${describe(item.current)}, the migration wrote ${JSON.stringify(item.expected)}   (${item.reason})`
    );
  }
}

/**
 * Undo, safely. A record is restored ONLY if it still holds exactly the value
 * this tool would have written for its original Date. Anything else — a date
 * edited after the migration, a deleted record, an ambiguous original that the
 * migration never converted — is left untouched, and edits are reported as conflicts.
 */
async function runRestore(collection) {
  if (!restoreFile) {
    console.error('Give the backup file:  npm run migrate:dates -- --restore="C:\\path\\to\\backup.json"');
    return 1;
  }

  const backup = EJSON.parse(await fs.readFile(restoreFile, "utf8"), { relaxed: false });
  if (!Array.isArray(backup)) throw new Error("That file is not an appointments backup.");

  const hadDate = backup.filter((doc) => doc.appointmentDate instanceof Date);
  console.log(`Backup contains ${backup.length} record(s); ${hadDate.length} had a Date value in the backup.`);
  console.log("A record is restored only if it still holds EXACTLY the value this migration wrote for it.");
  console.log("No other field and no other record is touched.");

  // 1. For each original Date, work out the exact value the migration writes.
  //    Ambiguous originals were never converted, so they are skipped.
  const plan = { restore: [], alreadyOriginal: [], skipped: [], conflicts: [] };
  const candidates = [];
  for (const doc of hadDate) {
    const result = classifyStoredDate(doc.appointmentDate);
    if (result.kind === "ist-midnight" || result.kind === "utc-midnight") {
      candidates.push({ _id: doc._id, original: doc.appointmentDate, expected: result.date });
    } else {
      plan.skipped.push({ _id: doc._id, original: doc.appointmentDate });
    }
  }

  // 2. Compare with what each record holds right now.
  const currentById = await readCurrentDates(collection, candidates.map((item) => item._id));
  for (const item of candidates) {
    const current = currentById.get(String(item._id));

    if (!current) {
      plan.conflicts.push({ ...item, reason: "record no longer exists" });
    } else if (current.value === item.expected) {
      plan.restore.push(item); // exact string match: still the migrated value
    } else if (current.value instanceof Date && current.value.getTime() === item.original.getTime()) {
      plan.alreadyOriginal.push(item);
    } else {
      plan.conflicts.push({ ...item, current: current.value, reason: "changed since the migration" });
    }
  }

  printRestorePlan(plan);

  if (plan.restore.length === 0) {
    console.log("\nNothing to restore.");
    return plan.conflicts.length ? 2 : 0;
  }

  console.log(`\nThis will put the original Date back on ${plan.restore.length} record(s). Conflicts and skipped records are never touched.`);
  if (!(await confirm("RESTORE"))) {
    console.log("\nCancelled. Nothing was changed.");
    return 1;
  }

  // 3. Write. Each update applies only if the record STILL holds exactly the
  //    migrated value at this instant, so an edit made after the check above
  //    (for example while you were reading the plan) can never be overwritten.
  await collection.bulkWrite(
    plan.restore.map((item) => ({
      updateOne: {
        filter: { _id: item._id, appointmentDate: item.expected },
        update: { $set: { appointmentDate: item.original } },
      },
    })),
    { ordered: false }
  );

  // 4. Report what really happened, by reading the records again.
  const afterById = await readCurrentDates(collection, plan.restore.map((item) => item._id));
  let restored = 0;
  const lateConflicts = [];
  for (const item of plan.restore) {
    const after = afterById.get(String(item._id));
    if (after?.value instanceof Date && after.value.getTime() === item.original.getTime()) {
      restored += 1;
    } else {
      lateConflicts.push({
        ...item,
        current: after?.value,
        reason: after ? "changed while the script was running; left untouched" : "record no longer exists",
      });
    }
  }

  if (lateConflicts.length) {
    console.log("\nCONFLICTS found while writing — left untouched:");
    for (const item of lateConflicts) printConflict(item);
  }

  console.log(`\n✅ Restored ${restored} of ${plan.restore.length} record(s).`);

  const totalConflicts = plan.conflicts.length + lateConflicts.length;
  if (totalConflicts > 0) {
    console.log(`   ${totalConflicts} conflict(s) were left untouched. Review them by hand.`);
    return 2;
  }
  return 0;
}
// ---- main ------------------------------------------------------------------
async function main() {
  if (modesChosen > 1 || knownFlags.length > 0) {
    usage();
    return 1;
  }

  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not set. Check backend/.env and try again.");
    return 1;
  }

  console.log("\n=== Appointment date migration ===\n");
  await connectDB(); // exits the process itself if the connection fails

  const exists = await mongoose.connection.db.listCollections({ name: COLLECTION }).toArray();
  if (exists.length === 0) {
    console.error(`No collection named "${COLLECTION}" in database "${mongoose.connection.name}". Check MONGO_URI.`);
    return 1;
  }

  const collection = mongoose.connection.collection(COLLECTION);

  if (wantsVerify) return runVerify(collection);
  if (wantsRestore) return runRestore(collection);
  if (wantsApply) return runApply(collection);
  return runDryRun(collection);
}

let exitCode = 1;

try {
  exitCode = await main();
} catch (error) {
  console.error(`\nMigration stopped (${error?.name ?? "Error"}): ${error?.message ?? "unknown error"}`);
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

process.exit(exitCode);
