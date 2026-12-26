
import bcrypt from "bcryptjs";

const BCRYPT_COST = 12;
const MIN_LENGTH = 12;
const MAX_BYTES = 72;

const COMMON_PASSWORDS = new Set([
  "password1234",
  "password12345",
  "123456789012",
  "1234567890123",
  "qwertyuiop12",
  "qwerty123456",
  "administrator",
  "admin12345678",
  "letmein12345",
  "welcome12345",
  "iloveyou1234",
]);

export function validatePasswordStrength(password, { username } = {}) {
  const problems = [];

  if (typeof password !== "string") {
    return ["Password must be text."];
  }

  if ([...password].length < MIN_LENGTH) {
    problems.push(`Password must be at least ${MIN_LENGTH} characters long.`);
  }

  if (Buffer.byteLength(password, "utf8") > MAX_BYTES) {
    problems.push(`Password must be at most ${MAX_BYTES} bytes.`);
  }

  if (/^(.)\1+$/u.test(password)) {
    problems.push("Password cannot be one repeated character.");
  }

  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    problems.push("That password is too common.");
  }

  if (
    username &&
    username.length >= 3 &&
    password.toLowerCase().includes(username.toLowerCase())
  ) {
    problems.push("Password must not contain the username.");
  }

  return problems;
}

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}
