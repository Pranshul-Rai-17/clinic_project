
import crypto from "node:crypto";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function safeEqual(a, b) {
  const first = Buffer.from(a);
  const second = Buffer.from(b);

  return (
    first.length === second.length &&
    crypto.timingSafeEqual(first, second)
  );
}

export function getCsrfToken(req) {
  return req.session?.csrfToken ?? null;
}

export function requireCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const expected = req.session?.csrfToken;
  const provided = req.get("x-csrf-token");

  if (
    !expected ||
    typeof provided !== "string" ||
    !safeEqual(provided, expected)
  ) {
    return res.status(403).json({
      success: false,
      message: "Invalid or missing CSRF token.",
    });
  }

  return next();
}
