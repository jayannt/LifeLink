// Centralised error handler. Never leak stack traces to normal users.
export const notFound = (req, res, next) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
};

export const errorHandler = (err, req, res, next) => {
  // Mongoose duplicate-key error
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyValue || {}).join(", ");
    return res
      .status(409)
      .json({ message: `Duplicate value for: ${field}`, field });
  }
  // Mongoose validation error
  if (err && err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join("; ") });
  }
  // Mongoose cast error
  if (err && err.name === "CastError") {
    return res
      .status(400)
      .json({ message: `Invalid ${err.path}: ${err.value}` });
  }
  const status = err.status || 500;
  const message =
    err.message && status < 500
      ? err.message
      : "Something went wrong on the server. Please try again.";
  // Full error is logged server-side only.
  console.error("[ERROR]", status, err.message);
  res.status(status).json({ message });
};

export default errorHandler;
