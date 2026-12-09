const env = require("../config/env");

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  // Handle MySQL duplicate key & constraint errors cleanly
  if (err.code === "ER_DUP_ENTRY") {
    statusCode = 409;
    message = "A record with this unique value already exists.";
  } else if (err.code === "ER_NO_REFERENCED_ROW_2") {
    statusCode = 400;
    message = "Referenced record does not exist.";
  } else if (err.code === "ER_BAD_FIELD_ERROR") {
    statusCode = 400;
    message = "Invalid query field.";
  }

  if (statusCode >= 500) {
    console.error("[CareerHub API Error]", err);
  }

  const payload = {
    success: false,
    message:
      statusCode >= 500 && env.isProduction
        ? "An unexpected server error occurred."
        : message,
  };

  if (err.details) {
    payload.details = err.details;
  }

  if (!env.isProduction && statusCode >= 500) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
