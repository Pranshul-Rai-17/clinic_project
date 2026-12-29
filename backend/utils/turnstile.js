// Asks Cloudflare whether a visitor passed the security check on the booking form.
// Nothing here may skip that question: any missing setting means the booking is refused.
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 5000;
const MAX_TOKEN_LENGTH = 2048;

// The visitor's token was at fault. Any other code means our settings or Cloudflare.
const TOKEN_ERRORS = ["missing-input-response", "invalid-input-response", "timeout-or-duplicate"];

// Exact names only, separated by commas. No default, so localhost cannot reach production unnoticed.
const allowedHostnames = () =>
  (process.env.TURNSTILE_ALLOWED_HOSTNAMES ?? "")
    .split(",")
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);

// Logs only a short reason: never the token, the key or anything a visitor typed.
function stop(result, reason) {
  console.error(`Turnstile ${result} (${reason})`);

  return result;
}

/** Returns "passed", "refused" (the visitor may try again) or "unavailable". */
export async function checkTurnstile(token) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const hostnames = allowedHostnames();

  if (!secret) return stop("unavailable", "TURNSTILE_SECRET_KEY is not set");
  if (hostnames.length === 0) return stop("unavailable", "TURNSTILE_ALLOWED_HOSTNAMES is not set");
  if (typeof token !== "string" || !token || token.length > MAX_TOKEN_LENGTH) {
    return stop("refused", "no usable token");
  }

  let ok;
  let reply;
  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token }),
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    ok = response.ok;
    reply = await response.json();
  } catch (error) {
    return stop("unavailable", error?.name ?? "Error");
  }

  if (ok && reply?.success === true) {
    // Cloudflare's own record of where the check was solved, not what the browser claims.
    const { hostname } = reply;

    return typeof hostname === "string" && hostnames.includes(hostname.toLowerCase())
      ? "passed"
      : stop("refused", "hostname-not-allowed");
  }

  const codes = Array.isArray(reply?.["error-codes"]) ? reply["error-codes"] : [];
  const known = codes.filter((code) => /^[a-z-]{1,40}$/.test(code)).join(", ") || "unexpected reply";
  const tokenAtFault = codes.length > 0 && codes.every((code) => TOKEN_ERRORS.includes(code));

  return stop(tokenAtFault ? "refused" : "unavailable", known);
}
