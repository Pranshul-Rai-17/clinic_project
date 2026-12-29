
import mongoose from "mongoose";
import Admin from "../models/Admin.js";
import { destroyAdminSession } from "../utils/sessionAuth.js";

const unauthorized = (res) =>
  res.status(401).json({
    success: false,
    message: "Authentication required.",
  });

export default async function requireAdmin(req, res, next) {
  try {
    const adminId = req.session?.adminId;

    if (!adminId) return unauthorized(res);

    const admin = mongoose.isValidObjectId(adminId)
      ? await Admin.findById(adminId).select(
          "username isActive passwordChangedAt"
        )
      : null;

    const passwordChangedSinceLogin =
      admin?.passwordChangedAt &&
      req.session.loginAt &&
      admin.passwordChangedAt.getTime() > req.session.loginAt;

    if (!admin || !admin.isActive || passwordChangedSinceLogin) {
      await destroyAdminSession(req, res);
      return unauthorized(res);
    }

    req.admin = {
      id: String(admin._id),
      username: admin.username,
    };

    // Patient information must never be cached.
    res.set("Cache-Control", "no-store, private");

    return next();
  } catch (error) {
    console.error(
      `requireAdmin failed (${error?.name ?? "Error"})`
    );

    return res.status(500).json({
      success: false,
      message: "Could not verify authentication.",
    });
  }
}
