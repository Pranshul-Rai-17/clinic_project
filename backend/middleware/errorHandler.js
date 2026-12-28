// Last middleware in the app: broken JSON, oversized bodies and unexpected
// failures get a JSON reply, never a stack trace.
export default function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error?.status >= 400 && error.status < 500) {
    return res.status(error.status).json({
      success: false,
      message: "Invalid request.",
    });
  }

  console.error(`Request failed (${error?.name ?? "Error"})`);

  return res.status(500).json({
    success: false,
    message: "Something went wrong. Please try again.",
  });
}
