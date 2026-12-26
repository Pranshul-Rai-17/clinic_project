// Usage (from the backend folder):   npm run create-admin
//
// Creates a clinic admin account. This is the ONLY way to create an admin —
// there is deliberately no public signup endpoint.
//
// The password is typed into the terminal with echo turned off, so it never
// appears on screen, in shell history, in environment variables or in logs.

import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Admin from "../models/Admin.js";
import { hashPassword, validatePasswordStrength } from "../utils/password.js";

const USERNAME_PATTERN = /^[a-z0-9._-]{3,50}$/;

/**
 * Reads one line from the terminal. With { hidden: true } nothing is echoed.
 * Uses raw mode so it works the same in Windows cmd/PowerShell and Unix shells.
 */
function readInput(question, { hidden = false } = {}) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;

    if (!stdin.isTTY) {
      reject(
        new Error(
          "This script must be run in an interactive terminal (not piped or run through nodemon)."
        )
      );
      return;
    }

    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let value = "";

    const cleanup = () => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
    };

    const onData = (chunk) => {
      // Arrow keys / function keys arrive as escape sequences — ignore them.
      if (chunk.startsWith("\u001b")) return;

      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n" || ch === "\u0004") {
          cleanup();
          stdout.write("\n");
          resolve(value);
          return;
        }

        if (ch === "\u0003") {
          // Ctrl+C
          cleanup();
          stdout.write("\nCancelled.\n");
          process.exit(130);
        }

        if (ch === "\u007f" || ch === "\b") {
          if (value.length > 0) {
            value = [...value].slice(0, -1).join("");
            if (!hidden) stdout.write("\b \b");
          }
          continue;
        }

        if (ch < " ") continue; // ignore other control characters

        value += ch;
        if (!hidden) stdout.write(ch);
      }
    };

    stdin.on("data", onData);
  });
}

async function main() {
  console.log("\n=== Create clinic admin account ===\n");

  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not set. Check backend/.env and try again.");
    return 1;
  }

  const username = (await readInput("Admin username: ")).trim().toLowerCase();

  if (!USERNAME_PATTERN.test(username)) {
    console.error(
      "\nUsername must be 3-50 characters: lowercase letters, numbers, dot, dash or underscore."
    );
    return 1;
  }

  const password = await readInput(
    "Password (min 12 characters, a long passphrase is best): ",
    { hidden: true }
  );

  const problems = validatePasswordStrength(password, { username });
  if (problems.length > 0) {
    console.error("\nPassword rejected:");
    problems.forEach((p) => console.error(`  - ${p}`));
    return 1;
  }

  const confirm = await readInput("Confirm password: ", { hidden: true });
  if (confirm !== password) {
    console.error("\nPasswords do not match. Nothing was created.");
    return 1;
  }

  console.log("\nConnecting to MongoDB...");
  await connectDB(); // exits the process itself if the connection fails

  const existing = await Admin.exists({ username });
  if (existing) {
    console.error(
      `\nAn admin named "${username}" already exists. Nothing was changed.`
    );
    return 1;
  }

  const passwordHash = await hashPassword(password);
  await Admin.create({ username, passwordHash });

  console.log(`\n✅ Admin "${username}" created. You can now log in with it once the login route exists.`);
  return 0;
}

let exitCode = 1;

try {
  exitCode = await main();
} catch (error) {
  if (error?.code === 11000) {
    console.error("\nThat username is already taken. Nothing was changed.");
  } else {
    // Print the error type, code and message only — never the whole error
    // object. The password and its hash are never part of these messages.
    console.error(
      `\nCould not create the admin (${error?.name ?? "Error"}${
        error?.code ? ` ${error.code}` : ""
      }): ${error?.message ?? "unknown error"}`
    );
  }
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

process.exit(exitCode);