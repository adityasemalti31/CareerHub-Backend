const path = require("path");
require("dotenv").config({ path: path.resolve(process.cwd(), ".env") });

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === "") return fallback;
  return String(value).toLowerCase() === "true";
}

function parseInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

const nodeEnv = process.env.NODE_ENV || "development";
const jwtSecret =
  process.env.JWT_SECRET ||
  (nodeEnv === "production" ? "" : "careerhub_dev_jwt_secret_change_in_prod");

if (nodeEnv === "production" && (!jwtSecret || jwtSecret.length < 32)) {
  throw new Error(
    "JWT_SECRET must be set to at least 32 characters in production."
  );
}

const corsOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port: parseInteger(process.env.PORT, 5000),
  corsOrigins,
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: parseInteger(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "careerhub_db",
    connectionLimit: parseInteger(process.env.DB_CONNECTION_LIMIT, 10),
    ssl: parseBoolean(process.env.DB_SSL, false),
    sslRejectUnauthorized: parseBoolean(
      process.env.DB_SSL_REJECT_UNAUTHORIZED,
      true
    ),
  },
  jwt: {
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    rememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN || "30d",
  },
  seedAdmin: {
    name: process.env.ADMIN_NAME || "CareerHub Admin",
    email: process.env.ADMIN_EMAIL || "admin@careerhub.com",
    password: process.env.ADMIN_PASSWORD || "Admin@123456",
  },
};
