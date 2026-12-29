
import crypto from "node:crypto";
import Admin from "../models/Admin.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import {
  establishAdminSession,
  destroyAdminSession,
} from "../utils/sessionAuth.js";
import { getCsrfToken } from "../middleware/csrf.js";

const USERNAME_PATTERN = /^[a-z0-9._-]{3,50}$/;
const MAX_PASSWORD_LENGTH = 128;

const INVALID_CREDENTIALS = {
  success: false,
  message: "Invalid username or password.",
};

// Generate the dummy hash when this module loads, not during the first
// unknown-user login. The server connects to MongoDB before accepting requests.
const dummyHashPromise = hashPassword(
  crypto.randomBytes(24).toString("hex")
);

function sessionExpiry(req) {
  const expires = req.session?.cookie?.expires;
  return expires ? new Date(expires).toISOString() : null;
}

export const login = async (req, res) => {
  res.set("Cache-Control", "no-store, private");

  try {
    const { username, password } = req.body ?? {};

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required.",
      });
    }

    const normalisedUsername = username.trim().toLowerCase();

    const looksValid =
      USERNAME_PATTERN.test(normalisedUsername) &&
      password.length <= MAX_PASSWORD_LENGTH;

    const admin = looksValid
      ? await Admin.findOne({
          username: normalisedUsername,
        }).select("+passwordHash")
      : null;

    // Always perform exactly one bcrypt comparison.
    const hashToCheck = admin?.passwordHash ?? (await dummyHashPromise);

    const passwordMatches = await verifyPassword(
      password,
      hashToCheck
    );

    if (!admin || !admin.isActive || !passwordMatches) {
      return res.status(401).json(INVALID_CREDENTIALS);
    }

    // Record the login before creating the authenticated session.
    await Admin.updateOne(
      { _id: admin._id },
      { lastLoginAt: new Date() }
    );

    const csrfToken = await establishAdminSession(req, admin);

    return res.status(200).json({
      success: true,
      admin: {
        username: admin.username,
      },
      csrfToken,
      expiresAt: sessionExpiry(req),
    });

  } catch (error) {
    console.error(`Login failed (${error?.name ?? "Error"})`);

    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

export const logout = async (req, res) => {
  try {
    await destroyAdminSession(req, res);

    res.set("Cache-Control", "no-store, private");

    return res.status(200).json({
      success: true,
      message: "Logged out.",
    });

  } catch (error) {
    console.error(`Logout failed (${error?.name ?? "Error"})`);

    return res.status(500).json({
      success: false,
      message: "Logout failed. Please try again.",
    });
  }
};

export const me = (req, res) =>
  res.status(200).json({
    success: true,
    admin: {
      username: req.admin.username,
    },
    csrfToken: getCsrfToken(req),
    expiresAt: sessionExpiry(req),
  });
