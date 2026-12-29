import jwt from "jsonwebtoken";

// Lets /api requests through only when Netlify forwarded them from the production website.
//
// This says which website a request came through, never who sent it. Admin login, CSRF,
// Turnstile, booking validation and rate limits all still apply after it.
//
// Limits: the signature does not cover the method, address, body or visitor, so anyone who
// obtained one could reuse it with a different request until `exp`. Netlify does not document
// how long that is. It should only ever travel over HTTPS between Netlify and this server.
const LOCAL_MODES = ["development"];
const MIN_SECRET_LENGTH = 32;

const isSiteUrl = (value) =>
  URL.canParse(value) && value.startsWith("https://") && new URL(value).origin === value;

/** Null in local development, where there is no Netlify. Anywhere else, all three are required. */
function readSettings(env) {
  if (LOCAL_MODES.includes(env.NODE_ENV)) return null;

  const secret = env.NETLIFY_PROXY_SECRET?.trim() ?? "";
  const siteId = env.NETLIFY_SITE_ID?.trim() ?? "";
  const siteUrls = (env.NETLIFY_SITE_URLS ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);

  const problems = [
    secret.length < MIN_SECRET_LENGTH && `NETLIFY_PROXY_SECRET needs at least ${MIN_SECRET_LENGTH} characters`,
    !siteId && "NETLIFY_SITE_ID is missing",
    !(siteUrls.length > 0 && siteUrls.every(isSiteUrl)) &&
      "NETLIFY_SITE_URLS needs https addresses without a path or final slash",
  ].filter(Boolean);

  if (problems.length > 0) {
    throw new Error(`${problems.join("; ")}. On your own computer, set NODE_ENV=development instead.`);
  }

  return { secret, siteId, siteUrls };
}

/** Why the request must be refused, or null. Never contains the signature or the secret. */
function refusalReason(req, { secret, siteId, siteUrls }) {
  const signature = req.get("x-nf-sign");
  if (!signature) return "no signature";

  let claims;
  try {
    claims = jwt.verify(signature, secret, { algorithms: ["HS256"], issuer: "netlify" });
  } catch (error) {
    // Other errors can quote part of the signature.
    return error instanceof jwt.JsonWebTokenError ? error.message : "unreadable signature";
  }

  // Netlify wrote these values, and none is secret. Showing them makes a wrong setting easy to fix.
  const shown = (value) => String(JSON.stringify(value)).slice(0, 100);

  // The library accepts a signature that has no expiry at all.
  if (typeof claims.exp !== "number") return "no expiry";
  if (claims.deploy_context !== "production") return `deploy_context is ${shown(claims.deploy_context)}`;
  if (claims.netlify_id !== siteId) return `netlify_id is ${shown(claims.netlify_id)}`;
  if (!siteUrls.includes(claims.site_url)) return `site_url is ${shown(claims.site_url)}`;

  // Old production deploys stay online at their own addresses, possibly with valid signatures.
  // Browsers send Origin with every POST and PATCH, so nobody can sign in or book from one.
  const origin = req.get("origin");
  if (origin !== undefined && !siteUrls.includes(origin)) return "sent from another address";

  return null;
}

/** For /api only: the health check at / must work without a signature. */
export function createNetlifyOnly(env = process.env) {
  const settings = readSettings(env);

  return (req, res, next) => {
    res.set("Cache-Control", "no-store, private");

    const reason = settings && refusalReason(req, settings);
    if (!reason) return next();

    console.error(`API request refused (${reason})`);

    return res.status(403).json({ success: false, message: "Forbidden." });
  };
}
