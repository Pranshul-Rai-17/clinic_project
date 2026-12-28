import express from "express";
import {
  createAppointment,
  createTrackingLink,
  getAppointment,
  getAppointments,
  getStats,
  searchAppointments,
  trackAppointment,
  updateStatus,
} from "../controllers/appointmentController.js";
import { requireCsrf } from "../middleware/csrf.js";
import { bookingLimiter, trackingLimiter } from "../middleware/rateLimiters.js";
import requireAdmin from "../middleware/requireAdmin.js";

const router = express.Router();

// Public
router.post("/", bookingLimiter, createAppointment);
router.post("/track", trackingLimiter, trackAppointment);

// Admin only
router.get("/", requireAdmin, getAppointments);
router.post("/search", requireAdmin, requireCsrf, searchAppointments);
router.get("/stats", requireAdmin, getStats);
router.get("/:id", requireAdmin, getAppointment);
router.patch("/:id/status", requireAdmin, requireCsrf, updateStatus);
router.post("/:id/tracking-link", requireAdmin, requireCsrf, createTrackingLink);

export default router;
