// Checks whether the "one booking per phone, date and session" index can be
// created, and creates it only when asked.
//
//   npm run index:bookings               READ ONLY (default): reports, changes nothing
//   npm run index:bookings -- --details  READ ONLY: also lists each failing record
//   npm run index:bookings -- --apply    creates the index if every check passes and you confirm
//
// Appointments are never changed or deleted. Output shows only counts and the
// last 6 characters of record ids. --details adds full ids, date, slot, session,
// status and the last 4 digits of the phone, never names. The Appointment model is deliberately not
// loaded, because Mongoose may create a missing collection when it connects.

import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import { runBookingIndex } from "../utils/bookingIndex.js";
import { readInput } from "../utils/cliPrompt.js";

const args = process.argv.slice(2);
let exitCode = 1;

async function confirm() {
  const answer = await readInput("Type CREATE (in capitals) to continue, anything else cancels: ");
  return answer.trim() === "CREATE";
}

try {
  // One option at a time, so --details can never lead to a write.
  if (args.length > 1 || args.some((arg) => !["--apply", "--details"].includes(arg))) {
    console.log(
      "Usage: npm run index:bookings               (read only)\n" +
        "       npm run index:bookings -- --details  (read only, lists failing records)\n" +
        "       npm run index:bookings -- --apply"
    );
  } else if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not set. Check backend/.env and try again.");
  } else {
    console.log("\n=== Booking index ===\n");
    await connectDB(); // exits the process itself if the connection fails
    exitCode = await runBookingIndex({
      db: mongoose.connection.db,
      apply: args.includes("--apply"),
      details: args.includes("--details"),
      confirm,
    });
  }
} catch (error) {
  // Type and code only: database messages can contain patient phone numbers.
  console.error(`\nStopped (${error?.name ?? "Error"}${error?.code ? ` ${error.code}` : ""}).`);
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

process.exit(exitCode);
