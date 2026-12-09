const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const db = require("../src/config/db");
const env = require("../src/config/env");
const app = require("../src/app");

async function request(server, method, path, { body, token } = {}) {
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}${path}`;
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test("CareerHub Backend API verification", async (t) => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  const originalQuery = db.query;
  const originalTestConnection = db.testConnection;
  const originalWithTransaction = db.withTransaction;

  t.after(async () => {
    db.query = originalQuery;
    db.testConnection = originalTestConnection;
    db.withTransaction = originalWithTransaction;
    await new Promise((resolve) => server.close(resolve));
  });

  await t.test("GET /api/health returns healthy when DB responds", async () => {
    db.testConnection = async () => {};
    const { status, data } = await request(server, "GET", "/api/health");
    assert.equal(status, 200);
    assert.equal(data.success, true);
    assert.equal(data.database, "connected");
  });

  await t.test("POST /api/auth/register validates password length and creates student", async () => {
    const bad = await request(server, "POST", "/api/auth/register", {
      body: { name: "Aarav", email: "aarav@example.com", password: "short" },
    });
    assert.equal(bad.status, 400);

    db.query = async (sql) => {
      if (sql.includes("SELECT id FROM users")) return [];
      if (sql.includes("INSERT INTO users")) return { insertId: 10 };
      if (sql.includes("SELECT id, name, email, role")) {
        return [
          {
            id: 10,
            name: "Aarav",
            email: "aarav@example.com",
            role: "student",
            status: "active",
            avatar_url: null,
            last_login_at: null,
            created_at: new Date().toISOString(),
          },
        ];
      }
      return [];
    };

    const ok = await request(server, "POST", "/api/auth/register", {
      body: {
        name: "Aarav",
        email: "aarav@example.com",
        password: "Password123",
        confirmPassword: "Password123",
        acceptedTerms: true,
      },
    });
    assert.equal(ok.status, 201);
    assert.equal(ok.data.success, true);
    assert.ok(ok.data.token);
    assert.equal(ok.data.user.role, "student");
  });

  await t.test("POST /api/auth/login verifies password and returns JWT", async () => {
    const hash = await bcrypt.hash("Admin@123456", 4);
    db.query = async (sql) => {
      if (sql.includes("SELECT id, name, email, password_hash")) {
        return [
          {
            id: 1,
            name: "Admin",
            email: "admin@careerhub.com",
            password_hash: hash,
            role: "admin",
            status: "active",
            avatar_url: null,
            last_login_at: null,
            created_at: new Date().toISOString(),
          },
        ];
      }
      return [];
    };

    const res = await request(server, "POST", "/api/auth/login", {
      body: { email: "admin@careerhub.com", password: "Admin@123456" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.user.role, "admin");
    assert.ok(res.data.token);
  });

  await t.test("GET /api/courses returns paginated courses", async () => {
    db.query = async (sql) => {
      if (sql.includes("SELECT COUNT(*)")) return [{ total: 1 }];
      return [
        {
          id: 1,
          title: "Complete Java Programming Masterclass",
          slug: "complete-java-programming-masterclass",
          category: "Programming",
          instructor: "Career Hub Academy",
          description: "Master Java",
          lessons: 48,
          duration: "32 Hours",
          level: "Beginner",
          rating: 4.9,
          students_count: 2400,
          price: "Free",
          original_price: "",
          image_url: "https://example.com/img.jpg",
          color: "blue",
          featured: 1,
          tags: JSON.stringify(["Java"]),
          status: "published",
          created_at: new Date().toISOString(),
        },
      ];
    };

    const res = await request(server, "GET", "/api/courses?category=Programming");
    assert.equal(res.status, 200);
    assert.equal(res.data.data.length, 1);
    assert.equal(res.data.data[0].featured, true);
    assert.equal(res.data.pagination.total, 1);
  });

  await t.test("Admin routes block student tokens and allow admin tokens", async () => {
    const studentToken = jwt.sign({ sub: 2, role: "student" }, env.jwt.secret);
    const adminToken = jwt.sign({ sub: 1, role: "admin" }, env.jwt.secret);

    db.query = async (_sql, params) => {
      if (params && params[0] === 2) {
        return [{ id: 2, name: "Student", email: "s@e.com", role: "student", status: "active" }];
      }
      if (params && params[0] === 1) {
        return [{ id: 1, name: "Admin", email: "a@e.com", role: "admin", status: "active" }];
      }
      return [{ total: 5, active: 5, published: 4, unread: 1, pending: 2 }];
    };

    const forbidden = await request(server, "GET", "/api/admin/dashboard", {
      token: studentToken,
    });
    assert.equal(forbidden.status, 403);

    const allowed = await request(server, "GET", "/api/admin/dashboard", {
      token: adminToken,
    });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.data.success, true);
    assert.equal(allowed.data.data.overview.users.total, 5);
  });

  await t.test("POST /api/mock-tests/:id/submit grades questions accurately", async () => {
    const studentToken = jwt.sign({ sub: 2, role: "student" }, env.jwt.secret);

    db.query = async (sql, params) => {
      if (sql.includes("FROM users WHERE id = ?")) {
        return [{ id: 2, name: "Student", email: "s@e.com", role: "student", status: "active" }];
      }
      if (sql.includes("FROM mock_tests WHERE id = ?")) {
        return [{ id: 1, total_marks: 4 }];
      }
      if (sql.includes("FROM mock_test_questions WHERE mock_test_id = ?")) {
        return [
          {
            id: 101,
            correct_option_index: 1,
            marks: 2,
            negative_marks: 0.5,
            explanation: "Article 14",
          },
          {
            id: 102,
            correct_option_index: 2,
            marks: 2,
            negative_marks: 0.5,
            explanation: "RBI",
          },
        ];
      }
      return [];
    };

    db.withTransaction = async (cb) =>
      cb({
        query: async () => [{ insertId: 77 }],
      });

    const res = await request(server, "POST", "/api/mock-tests/1/submit", {
      token: studentToken,
      body: { answers: { 101: 1, 102: 0 }, timeTakenSeconds: 45 },
    });

    assert.equal(res.status, 201);
    assert.equal(res.data.data.attemptId, 77);
    assert.equal(res.data.data.correctCount, 1);
    assert.equal(res.data.data.wrongCount, 1);
    assert.equal(res.data.data.score, 1.5);
  });
});
