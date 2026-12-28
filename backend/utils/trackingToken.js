import crypto from "node:crypto";
import { addDays, isValidDateString, todayInIst } from "./istDate.js";

// A tracking token is "<appointment id>.<secret>". The id only finds the record;
// the secret gives access. Only the secret's hash is stored.
const TOKEN_PATTERN = /^([a-f0-9]{24})\.([A-Za-z0-9_-]{43})$/;
const VALID_DAYS_AFTER_VISIT = 30;

// The secret is 256 random bits, so a fast hash is enough: it cannot be guessed.
const hashSecret = (secret) => crypto.createHash("sha256").update(secret).digest("hex");

export function createTrackingSecret() {
  const secret = crypto.randomBytes(32).toString("base64url");

  return { secret, hash: hashSecret(secret) };
}

export const trackingToken = (id, secret) => `${id}.${secret}`;

export function readTrackingToken(token) {
  const match = typeof token === "string" ? token.match(TOKEN_PATTERN) : null;

  return match && { id: match[1], secret: match[2] };
}

export function secretMatches(secret, storedHash) {
  if (typeof storedHash !== "string") return false;

  const given = Buffer.from(hashSecret(secret));
  const stored = Buffer.from(storedHash);

  return given.length === stored.length && crypto.timingSafeEqual(given, stored);
}

export const canBeTracked = (appointmentDate) =>
  isValidDateString(appointmentDate) &&
  todayInIst() <= addDays(appointmentDate, VALID_DAYS_AFTER_VISIT);
