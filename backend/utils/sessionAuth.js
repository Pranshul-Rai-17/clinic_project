
import crypto from "node:crypto";
import { getSessionSettings } from "../config/session.js";

const run = (fn) =>
  new Promise((resolve, reject) =>
    fn((error) => (error ? reject(error) : resolve()))
  );

export async function establishAdminSession(req, admin) {
  // Generate a fresh session ID after successful login.
  await run((done) => req.session.regenerate(done));

  req.session.adminId = String(admin._id);
  req.session.loginAt = Date.now();
  req.session.csrfToken = crypto.randomBytes(32).toString("hex");

  // Save before sending the login response.
  await run((done) => req.session.save(done));

  return req.session.csrfToken;
}

export async function destroyAdminSession(req, res) {
  if (req.session) {
    await run((done) => req.session.destroy(done));
  }

  // Clear the cookie using matching attributes.
  const { name, cookie } = getSessionSettings();
  const { maxAge: _ignored, ...clearOptions } = cookie;

  res.clearCookie(name, clearOptions);
}
