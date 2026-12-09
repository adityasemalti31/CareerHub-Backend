const env = require("./config/env");
const db = require("./config/db");
const app = require("./app");

const server = app.listen(env.port, async () => {
  console.log(
    `CareerHub Backend listening on port ${env.port} (${env.nodeEnv})`
  );
  try {
    await db.testConnection();
    console.log(
      `MySQL connected (${env.db.host}:${env.db.port}/${env.db.database})`
    );
  } catch (err) {
    console.warn(
      `Warning: MySQL connection check failed on startup: ${err.message}`
    );
  }
});

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down gracefully...`);
  server.close(async () => {
    try {
      await db.closePool();
    } catch (err) {
      console.error("Error closing MySQL pool:", err);
    }
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
