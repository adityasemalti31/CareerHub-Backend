const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const env = require("../config/env");
const { buildPoolConfig } = require("../config/db");

async function splitAndExecuteSql(connection, sqlText) {
  const statements = sqlText
    .split(/;\s*(?:\r?\n|$)/)
    .map((stmt) => stmt.trim())
    .filter((stmt) => stmt && !stmt.startsWith("--"));

  for (const statement of statements) {
    await connection.query(statement);
  }
}

async function initDatabase() {
  const serverConfig = buildPoolConfig(false);
  const connection = await mysql.createConnection(serverConfig);

  try {
    console.log(`Connecting to MySQL at ${env.db.host}:${env.db.port}...`);

    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${env.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE \`${env.db.database}\``);

    const schemaSql = fs.readFileSync(
      path.resolve(__dirname, "../../sql/schema.sql"),
      "utf8"
    );
    await splitAndExecuteSql(connection, schemaSql);
    console.log("Schema applied successfully.");

    const seedSql = fs.readFileSync(
      path.resolve(__dirname, "../../sql/seed.sql"),
      "utf8"
    );
    await splitAndExecuteSql(connection, seedSql);
    console.log("Seed data applied successfully.");

    // Seed sample questions for mock test #1 if none exist
    const [questionCountRows] = await connection.query(
      "SELECT COUNT(*) AS count FROM mock_test_questions"
    );
    if (questionCountRows[0].count === 0) {
      const [firstTest] = await connection.query(
        "SELECT id FROM mock_tests ORDER BY id ASC LIMIT 1"
      );
      if (firstTest.length > 0) {
        const testId = firstTest[0].id;
        await connection.query(
          `INSERT INTO mock_test_questions
            (mock_test_id, question_text, options, correct_option_index, marks, negative_marks, explanation, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            testId,
            "Which Article of the Indian Constitution deals with the Right to Equality before Law?",
            JSON.stringify(["Article 12", "Article 14", "Article 19", "Article 21"]),
            1,
            2.0,
            0.66,
            "Article 14 guarantees equality before the law and equal protection of the laws within the territory of India.",
            1,
            testId,
            "Which institution is responsible for conducting monetary policy in India?",
            JSON.stringify(["SEBI", "NABARD", "Reserve Bank of India", "NITI Aayog"]),
            2,
            2.0,
            0.66,
            "The Reserve Bank of India (RBI) formulates and implements India's monetary policy.",
            2,
          ]
        );
      }
    }

    // Seed sample video lectures for the first video class if none exist
    const [lectureCountRows] = await connection.query(
      "SELECT COUNT(*) AS count FROM video_lectures"
    );
    if (lectureCountRows[0].count === 0) {
      const [classes] = await connection.query(
        "SELECT id, slug FROM video_classes ORDER BY id ASC"
      );
      for (const cls of classes) {
        await connection.query(
          `INSERT INTO video_lectures
            (video_class_id, title, description, video_url, duration_minutes, is_preview, sort_order)
           VALUES (?, ?, ?, ?, ?, 1, 1), (?, ?, ?, ?, ?, 0, 2)`,
          [
            cls.id,
            "Lecture 1: Introduction & Core Concepts",
            "Complete conceptual overview and exam strategy roadmap.",
            "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            32,
            cls.id,
            "Lecture 2: Deep Dive & Solved Examples",
            "Step-by-step problem solving and previous year questions.",
            "https://www.youtube.com/watch?v=M7lc1UVf-VE",
            45,
          ]
        );
      }
    }

    // Create default admin user if not present
    const [existingAdmin] = await connection.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [env.seedAdmin.email]
    );
    if (existingAdmin.length === 0) {
      const passwordHash = await bcrypt.hash(env.seedAdmin.password, 12);
      await connection.query(
        "INSERT INTO users (name, email, password_hash, role, status) VALUES (?, ?, ?, 'admin', 'active')",
        [env.seedAdmin.name, env.seedAdmin.email, passwordHash]
      );
      console.log(`Seeded admin user: ${env.seedAdmin.email}`);
    } else {
      console.log(`Admin user already exists: ${env.seedAdmin.email}`);
    }

    console.log("Database initialization completed.");
  } finally {
    await connection.end();
  }
}

initDatabase()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Database initialization failed:", err);
    process.exit(1);
  });
