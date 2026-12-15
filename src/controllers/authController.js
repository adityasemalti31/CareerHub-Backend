const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const db = require("../config/db");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { slugify } = require("../utils/helpers");

function signToken(user, rememberMe = true) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      institutionId: user.institution_id || null,
    },
    env.jwt.secret,
    {
      expiresIn: rememberMe ? env.jwt.rememberExpiresIn : env.jwt.expiresIn,
    }
  );
}

function sanitizeUser(user, institution = null) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    institutionId: user.institution_id || null,
    institution: institution
      ? {
          id: institution.id,
          name: institution.name,
          slug: institution.slug,
          code: institution.code,
          plan: institution.plan,
          status: institution.status,
          isVerified: Boolean(institution.is_verified),
        }
      : null,
    status: user.status,
    avatarUrl: user.avatar_url || null,
    lastLoginAt: user.last_login_at || null,
    createdAt: user.created_at,
  };
}

async function fetchUserInstitution(institutionId) {
  if (!institutionId) return null;
  const rows = await db.query(
    "SELECT id, name, slug, code, plan, status, is_verified FROM institutions WHERE id = ? LIMIT 1",
    [institutionId]
  );
  return rows[0] || null;
}

function generateInstitutionCode(name) {
  const prefix = slugify(name).replace(/-/g, "").toUpperCase().slice(0, 5) || "INST";
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `${prefix}-${rand}`;
}

const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    confirmPassword,
    acceptedTerms,
    role = "student",
    institutionName,
    institutionCode,
    city = "",
    phone = "",
  } = req.body || {};

  if (!["student", "institution"].includes(role)) {
    throw new AppError(
      "Invalid role selected. Allowed roles: student, institution.",
      400
    );
  }

  if (!name || String(name).trim().length < 2) {
    throw new AppError("Full name must be at least 2 characters.", 400);
  }

  if (
    role === "institution" &&
    (!institutionName || String(institutionName).trim().length < 2)
  ) {
    throw new AppError("Institution name is required.", 400);
  }

  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new AppError("Please provide a valid email address.", 400);
  }

  if (!password || String(password).length < 8) {
    throw new AppError("Password must contain at least 8 characters.", 400);
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new AppError("Passwords do not match.", 400);
  }

  if (acceptedTerms === false) {
    throw new AppError("Please accept the Terms and Conditions.", 400);
  }

  const existing = await db.query(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail]
  );
  if (existing.length > 0) {
    throw new AppError("An account with this email already exists.", 409);
  }

  let linkedInstitutionId = null;
  if (role === "student" && institutionCode && String(institutionCode).trim()) {
    const instRows = await db.query(
      "SELECT id, status FROM institutions WHERE code = ? LIMIT 1",
      [String(institutionCode).trim().toUpperCase()]
    );
    if (instRows.length === 0) {
      throw new AppError("Invalid institution invite code.", 400);
    }
    if (instRows[0].status !== "active") {
      throw new AppError("This institution is currently not active.", 400);
    }
    linkedInstitutionId = instRows[0].id;
  }

  const passwordHash = await bcrypt.hash(String(password), 12);

  const createdUserId = await db.withTransaction(async (conn) => {
    const [userRes] = await conn.query(
      "INSERT INTO users (name, email, password_hash, role, institution_id, status, last_login_at) VALUES (?, ?, ?, ?, ?, 'active', NOW())",
      [
        String(name).trim(),
        normalizedEmail,
        passwordHash,
        role,
        linkedInstitutionId,
      ]
    );
    const userId = userRes.insertId;

    if (role === "institution") {
      const cleanInstName = String(institutionName).trim();
      const baseSlug = slugify(cleanInstName) || `inst-${userId}`;
      const uniqueSlug = `${baseSlug}-${userId}`;
      const inviteCode = generateInstitutionCode(cleanInstName);

      const [instRes] = await conn.query(
        `INSERT INTO institutions
          (name, slug, code, owner_user_id, email, phone, city, plan, status, is_verified, max_students)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'free', 'active', 0, 100)`,
        [
          cleanInstName,
          uniqueSlug,
          inviteCode,
          userId,
          normalizedEmail,
          String(phone).trim(),
          String(city).trim(),
        ]
      );

      await conn.query("UPDATE users SET institution_id = ? WHERE id = ?", [
        instRes.insertId,
        userId,
      ]);
    }

    return userId;
  });

  const users = await db.query(
    "SELECT id, name, email, role, institution_id, status, avatar_url, last_login_at, created_at FROM users WHERE id = ? LIMIT 1",
    [createdUserId]
  );

  const user = users[0];
  const institution = await fetchUserInstitution(user.institution_id);
  const token = signToken(user, true);

  res.status(201).json({
    success: true,
    message:
      role === "institution"
        ? "Institution workspace created successfully."
        : "Account created successfully.",
    token,
    user: sanitizeUser(user, institution),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe = true } = req.body || {};
  const normalizedEmail = String(email || "").trim().toLowerCase();

  if (!normalizedEmail || !password) {
    throw new AppError("Email and password are required.", 400);
  }

  const users = await db.query(
    "SELECT id, name, email, password_hash, role, institution_id, status, avatar_url, last_login_at, created_at FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail]
  );

  if (users.length === 0) {
    throw new AppError("Invalid email or password.", 401);
  }

  const user = users[0];
  if (user.status !== "active") {
    throw new AppError("Your account has been blocked. Contact support.", 403);
  }

  const passwordValid = await bcrypt.compare(
    String(password),
    user.password_hash
  );
  if (!passwordValid) {
    throw new AppError("Invalid email or password.", 401);
  }

  await db.query("UPDATE users SET last_login_at = NOW() WHERE id = ?", [
    user.id,
  ]);

  const institution = await fetchUserInstitution(user.institution_id);
  const token = signToken(user, Boolean(rememberMe));

  res.json({
    success: true,
    message: "Signed in successfully.",
    token,
    user: sanitizeUser(user, institution),
  });
});

const getMe = asyncHandler(async (req, res) => {
  const institution = await fetchUserInstitution(req.user.institution_id);
  res.json({
    success: true,
    user: sanitizeUser(req.user, institution),
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const { name, avatarUrl, currentPassword, newPassword } = req.body || {};

  const users = await db.query(
    "SELECT id, name, email, password_hash, role, institution_id, status, avatar_url, last_login_at, created_at FROM users WHERE id = ? LIMIT 1",
    [req.user.id]
  );
  const currentUser = users[0];

  const updates = [];
  const params = [];

  if (name !== undefined) {
    if (String(name).trim().length < 2) {
      throw new AppError("Name must be at least 2 characters.", 400);
    }
    updates.push("name = ?");
    params.push(String(name).trim());
  }

  if (avatarUrl !== undefined) {
    updates.push("avatar_url = ?");
    params.push(avatarUrl ? String(avatarUrl).trim() : null);
  }

  if (newPassword !== undefined) {
    if (!currentPassword) {
      throw new AppError(
        "Current password is required to set a new password.",
        400
      );
    }
    const matches = await bcrypt.compare(
      String(currentPassword),
      currentUser.password_hash
    );
    if (!matches) {
      throw new AppError("Current password is incorrect.", 401);
    }
    if (String(newPassword).length < 8) {
      throw new AppError("New password must be at least 8 characters.", 400);
    }
    updates.push("password_hash = ?");
    params.push(await bcrypt.hash(String(newPassword), 12));
  }

  if (updates.length === 0) {
    throw new AppError("No profile fields provided to update.", 400);
  }

  params.push(req.user.id);
  await db.query(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, params);

  const refreshed = await db.query(
    "SELECT id, name, email, role, institution_id, status, avatar_url, last_login_at, created_at FROM users WHERE id = ? LIMIT 1",
    [req.user.id]
  );
  const institution = await fetchUserInstitution(refreshed[0].institution_id);

  res.json({
    success: true,
    message: "Profile updated successfully.",
    user: sanitizeUser(refreshed[0], institution),
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateMe,
  sanitizeUser,
};
