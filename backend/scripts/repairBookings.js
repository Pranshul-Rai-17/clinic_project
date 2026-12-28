// One-off repair for the four known test bookings found by npm run index:bookings:
// three with a missing slot and one with a slot not offered on its weekday.
// All four are cancelled; no slot is invented.
//
//   npm run repair:bookings                                 DRY RUN: proposes changes, writes nothing
//   npm run repair:bookings -- --save-plan="<new file>"     DRY RUN: also saves the proposal to review
//   npm run repair:bookings -- --plan="<file>"              DRY RUN: checks a reviewed plan
//   npm run repair:bookings -- --plan="<file>" --apply      asks you to confirm, then applies that plan
//
// Safety:
//  * Never deletes. The only change is status from Pending to Cancelled; every
//    other field, including createdAt and updatedAt, keeps its value.
//  * Refuses if the audit finds anything other than the known problems, or if
//    any record differs from the values in the plan.
//  * All changes are made in one transaction: every one, or none.
//  * Names, emails and reasons are never read. Phones show the last 4 digits.
//  * The plan holds record ids and the old values. Keep it outside the project
//    and keep it until you are happy with the result.

import "dotenv/config";
import fs from "node:fs/promises";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import { runRepair } from "../utils/bookingRepair.js";
import { readInput } from "../utils/cliPrompt.js";

const args = process.argv.slice(2);
const valueOf = (flag) => args.find((arg) => arg.startsWith(`${flag}=`))?.slice(flag.length + 1);

const planFile = valueOf("--plan");
const saveFile = valueOf("--save-plan");
const apply = args.includes("--apply");
const valid =
  args.length === [planFile, saveFile, apply].filter(Boolean).length &&
  !(planFile && saveFile) &&
  !(apply && !planFile);

let exitCode = 1;

async function confirm() {
  const answer = await readInput("\nType REPAIR (in capitals) to continue, anything else cancels: ");
  return answer.trim() === "REPAIR";
}

try {
  if (!valid) {
    console.log(
      "Usage: npm run repair:bookings                              (dry run)\n" +
        '       npm run repair:bookings -- --save-plan="<new file>"  (dry run, saves the proposal)\n' +
        '       npm run repair:bookings -- --plan="<file>"           (dry run, checks a plan)\n' +
        '       npm run repair:bookings -- --plan="<file>" --apply'
    );
  } else if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not set. Check backend/.env and try again.");
  } else {
    const plan = planFile ? JSON.parse(await fs.readFile(planFile, "utf8")) : undefined;

    console.log("\n=== Booking repair ===\n");
    await connectDB(); // exits the process itself if the connection fails
    const result = await runRepair({
      db: mongoose.connection.db,
      database: mongoose.connection.name,
      plan,
      apply,
      confirm,
      transaction: (work) =>
        mongoose.connection.getClient().withSession((session) => session.withTransaction(() => work(session))),
    });
    exitCode = result.code;

    if (saveFile && result.plan) {
      // "wx" refuses to overwrite an existing file.
      await fs.writeFile(saveFile, `${JSON.stringify(result.plan, null, 2)}\n`, { flag: "wx" });
      console.log(`Plan saved to ${saveFile}`);
    }
  }
} catch (error) {
  exitCode = 1;
  // Type and code only: database messages can contain patient details.
  console.error(`\nStopped (${error?.name ?? "Error"}${error?.code ? ` ${error.code}` : ""}).`);
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

process.exit(exitCode);
