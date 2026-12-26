
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Admin from "../models/Admin.js";
import {
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
} from "../utils/password.js";
import { destroyAllSessionsForAdmin } from "../utils/sessionRevocation.js";
import { readInput } from "../utils/cliPrompt.js";

const USERNAME_PATTERN = /^[a-z0-9._-]{3,50}$/;

async function main() {
  console.log("\n=== Reset clinic admin password ===\n");

  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not set. Check backend/.env and try again.");
    return 1;
  }

  const username = (await readInput("Admin username: ")).trim().toLowerCase();

  if (!USERNAME_PATTERN.test(username)) {
    console.error("\nThat is not a valid username format. Nothing was changed.");
    return 1;
  }

  const password = await readInput(
    "New password (min 12 characters, a long passphrase is best): ",
    { hidden: true }
  );

  const problems = validatePasswordStrength(password, { username });

  if (problems.length > 0) {
    console.error("\nPassword rejected:");
    problems.forEach((p) => console.error(`  - ${p}`));
    return 1;
  }

  const confirm = await readInput("Confirm new password: ", { hidden: true });

  if (confirm !== password) {
    console.error("\nPasswords do not match. Nothing was changed.");
    return 1;
  }

  console.log("\nConnecting to MongoDB...");
  await connectDB();

  const admin = await Admin.findOne({ username }).select("+passwordHash");

  if (!admin) {
    console.error(`\nNo admin named "${username}" exists. Nothing was changed.`);
    return 1;
  }

  if (await verifyPassword(password, admin.passwordHash)) {
    console.error("\nThe new password is the same as the current one. Nothing was changed.");
    return 1;
  }

  const passwordHash = await hashPassword(password);

  // Update password and record when it changed.
  await Admin.updateOne(
    { _id: admin._id },
    { passwordHash, passwordChangedAt: new Date() }
  );

  // Revoke sessions across every device.
  const revoked = await destroyAllSessionsForAdmin(admin._id);

  console.log(`\n✅ Password updated for "${username}".`);
  console.log(`   ${revoked} active session(s) were signed out.`);

  if (!admin.isActive) {
    console.log(
      "   Note: this account is disabled (isActive: false), so login stays blocked until it is re-enabled."
    );
  }

  return 0;
}

let exitCode = 1;

try {
  exitCode = await main();
} catch (error) {
  console.error(
    `\nCould not reset the password (${error?.name ?? "Error"}${
      error?.code ? ` ${error.code}` : ""
    }): ${error?.message ?? "unknown error"}`
  );
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

process.exit(exitCode);
