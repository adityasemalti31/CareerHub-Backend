const jwt = require("jsonwebtoken");
const env = require("../config/env");
const db = require("../config/db");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) return null;
  return authHeader.slice(7).trim();
}

const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError("Authentication required. Provide a Bearer token.", 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt.secret);
  } catch {
    throw new AppError("Invalid or expired authentication token.", 401);
  }

  const users = await db.query(
    "SELECT id, name, email, role, institution_id, status, avatar_url, created_at FROM users WHERE id = ? LIMIT 1",
    [decoded.sub]
  );

  if (users.length === 0) {
    throw new AppError("Account no longer exists.", 401);
  }

  const user = users[0];
  if (user.status !== "active") {
    throw new AppError("Your account has been blocked. Contact support.", 403);
  }

  req.user = user;
  next();
});

function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== "admin") {
    return next(new AppError("Admin access required.", 403));
  }
  return next();
}

function requireInstitution(req, _res, next) {
  if (
    !req.user ||
    !["institution", "admin"].includes(req.user.role) ||
    (req.user.role === "institution" && !req.user.institution_id)
  ) {
    return next(new AppError("Institution account access required.", 403));
  }
  return next();
}

module.exports = {
  authenticate,
  requireAdmin,
  requireInstitution,
};
