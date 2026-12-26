
import { rateLimit, ipKeyGenerator } from "express-rate-limit";

const WINDOW_MS = 15 * 60 * 1000;

const tooManyAttempts = (_req, res) =>
  res.status(429).json({
    success: false,
    message: "Too many login attempts. Please try again later.",
  });

function normaliseUsername(value) {
  return typeof value === "string"
    ? value.trim().toLowerCase().slice(0, 50)
    : "-";
}

// Limit failed login attempts from one IP across all usernames.
export const loginIpLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: tooManyAttempts,
});

// Limit failed attempts against a particular username from one IP.
export const loginAccountLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) =>
    `${ipKeyGenerator(req.ip ?? "unknown")}|${normaliseUsername(req.body?.username)}`,
  handler: tooManyAttempts,
});
