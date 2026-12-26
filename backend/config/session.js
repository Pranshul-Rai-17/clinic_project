
import session from "express-session";
import MongoStore from "connect-mongo";
import mongoose from "mongoose";

export const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;

let cachedSettings = null;

function parseBoolean(value, variableName) {
  if (value === undefined || value === "") return undefined;

  const normalised = String(value).trim().toLowerCase();

  if (["true", "1", "yes"].includes(normalised)) return true;
  if (["false", "0", "no"].includes(normalised)) return false;

  throw new Error(`${variableName} must be "true" or "false".`);
}

export function getSessionSettings() {
  if (cachedSettings) return cachedSettings;

  const env = process.env;
  const isProduction = env.NODE_ENV === "production";

  const secret = env.SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "SESSION_SECRET is missing or too short (need at least 32 characters)."
    );
  }

  const secureOverride = parseBoolean(
    env.COOKIE_SECURE,
    "COOKIE_SECURE"
  );

  if (isProduction && secureOverride === false) {
    throw new Error(
      "COOKIE_SECURE=false is not allowed when NODE_ENV=production."
    );
  }

  const secure = secureOverride ?? isProduction;

  const sameSite = (env.COOKIE_SAMESITE || "lax")
    .trim()
    .toLowerCase();

  if (!["lax", "strict", "none"].includes(sameSite)) {
    throw new Error(
      'COOKIE_SAMESITE must be "lax", "strict" or "none".'
    );
  }

  if (sameSite === "none" && !secure) {
    throw new Error(
      'COOKIE_SAMESITE="none" requires secure cookies.'
    );
  }

  const domain = env.COOKIE_DOMAIN?.trim() || undefined;

  const name =
    secure && !domain ? "__Host-clinic_sid" : "clinic_sid";

  cachedSettings = {
    secret,
    name,
    cookie: {
      httpOnly: true,
      secure,
      sameSite,
      path: "/",
      maxAge: SESSION_LIFETIME_MS,
      ...(domain ? { domain } : {}),
    },
  };

  return cachedSettings;
}

export function createSessionMiddleware({ store } = {}) {
  const { secret, name, cookie } = getSessionSettings();

  let sessionStore = store;

  if (!sessionStore) {
    if (mongoose.connection.readyState !== 1) {
      throw new Error(
        "Connect to MongoDB (await connectDB()) before creating the session middleware."
      );
    }

    sessionStore = MongoStore.create({
      client: mongoose.connection.getClient(),
      collectionName: "sessions",
      ttl: SESSION_LIFETIME_MS / 1000,
      autoRemove: "native",
      stringify: false,
      touchAfter: 24 * 60 * 60,
    });
  }

  return session({
    name,
    secret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    unset: "destroy",
    cookie,
  });
}
