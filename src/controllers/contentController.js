const db = require("../config/db");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/helpers");

const listCurrentAffairs = asyncHandler(async (req, res) => {
  const { category = "", search = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = ["status = 'published'"];
  const params = [];

  if (category && category !== "All") {
    where.push("LOWER(category) = LOWER(?)");
    params.push(category);
  }

  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(title LIKE ? OR summary LIKE ? OR content LIKE ?)");
    params.push(term, term, term);
  }

  const whereSql = `WHERE ${where.join(" AND ")}`;

  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM current_affairs ${whereSql}`,
    params
  );

  const rows = await db.query(
    `SELECT * FROM current_affairs ${whereSql} ORDER BY published_date DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: rows,
    pagination: {
      page,
      limit,
      total: countRows[0].total,
      totalPages: Math.ceil(countRows[0].total / limit),
    },
  });
});

const getCurrentAffairById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isNumeric = /^\d+$/.test(id);
  const rows = await db.query(
    `SELECT * FROM current_affairs WHERE ${isNumeric ? "id = ?" : "slug = ?"} AND status = 'published' LIMIT 1`,
    [isNumeric ? Number(id) : id]
  );

  if (rows.length === 0) {
    throw new AppError("Current affair article not found.", 404);
  }

  res.json({ success: true, data: rows[0] });
});

const listStudyMaterials = asyncHandler(async (req, res) => {
  const { type = "", examCategory = "", search = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = ["status = 'published'"];
  const params = [];

  if (type) {
    where.push("type = ?");
    params.push(type);
  }

  if (examCategory) {
    where.push("exam_category = ?");
    params.push(examCategory);
  }

  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(title LIKE ? OR subject LIKE ? OR description LIKE ?)");
    params.push(term, term, term);
  }

  const whereSql = `WHERE ${where.join(" AND ")}`;

  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM study_materials ${whereSql}`,
    params
  );

  const rows = await db.query(
    `SELECT * FROM study_materials ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: rows,
    pagination: {
      page,
      limit,
      total: countRows[0].total,
      totalPages: Math.ceil(countRows[0].total / limit),
    },
  });
});

const submitContactMessage = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body || {};

  if (!name || String(name).trim().length < 2) {
    throw new AppError("Name is required.", 400);
  }
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new AppError("Valid email address is required.", 400);
  }
  if (!subject || !message) {
    throw new AppError("Subject and message are required.", 400);
  }

  const result = await db.query(
    "INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)",
    [
      String(name).trim(),
      normalizedEmail,
      String(subject).trim(),
      String(message).trim(),
    ]
  );

  res.status(201).json({
    success: true,
    message: "Your message has been received. Our team will get back to you.",
    id: result.insertId,
  });
});

const submitFranchiseInquiry = asyncHandler(async (req, res) => {
  const { name, email, phone, city, state = "", investmentBudget = "", message = "" } =
    req.body || {};

  if (!name || !email || !phone || !city) {
    throw new AppError("Name, email, phone, and city are required.", 400);
  }

  const result = await db.query(
    `INSERT INTO franchise_inquiries
      (name, email, phone, city, state, investment_budget, message)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      String(name).trim(),
      String(email).trim().toLowerCase(),
      String(phone).trim(),
      String(city).trim(),
      String(state).trim(),
      String(investmentBudget).trim(),
      String(message).trim(),
    ]
  );

  res.status(201).json({
    success: true,
    message: "Franchise inquiry submitted successfully.",
    id: result.insertId,
  });
});

module.exports = {
  listCurrentAffairs,
  getCurrentAffairById,
  listStudyMaterials,
  submitContactMessage,
  submitFranchiseInquiry,
};
