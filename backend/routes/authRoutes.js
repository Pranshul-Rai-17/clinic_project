
import express from "express";

import {
  login,
  logout,
  me,
} from "../controllers/authController.js";

import requireAdmin from "../middleware/requireAdmin.js";
import { requireCsrf } from "../middleware/csrf.js";

import {
  loginIpLimiter,
  loginAccountLimiter,
} from "../middleware/rateLimiters.js";

const router = express.Router();

// Public login, protected against repeated failed attempts.
router.post(
  "/login",
  loginIpLimiter,
  loginAccountLimiter,
  login
);

// Logout requires an authenticated session and valid CSRF token.
router.post(
  "/logout",
  requireAdmin,
  requireCsrf,
  logout
);

// Check the currently authenticated admin.
router.get(
  "/me",
  requireAdmin,
  me
);

export default router;
