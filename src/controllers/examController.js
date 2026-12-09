const db = require("../config/db");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination, parseJsonArray } = require("../utils/helpers");

function formatExam(row) {
  return {
    id: row.id,
    name: row.name,
    short: row.short_name,
    slug: row.slug,
    category: row.category,
    description: row.description,
    level: row.level,
    subjects: row.subjects,
    tags: parseJsonArray(row.tags),
    iconKey: row.icon_key,
    color: row.color,
    popular: Boolean(row.popular),
    href: `/exams/${row.slug}`,
    status: row.status,
    createdAt: row.created_at,
  };
}

const listExams = asyncHandler(async (req, res) => {
  const { category = "", search = "", popular } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = ["status = 'published'"];
  const params = [];

  if (category && category !== "All Exams") {
    where.push("category = ?");
    params.push(category);
  }

  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(name LIKE ? OR short_name LIKE ? OR subjects LIKE ? OR description LIKE ?)");
    params.push(term, term, term, term);
  }

  if (popular === "true" || popular === "1") {
    where.push("popular = 1");
  }

  const whereSql = `WHERE ${where.join(" AND ")}`;

  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM exams ${whereSql}`,
    params
  );
  const total = countRows[0].total;

  const rows = await db.query(
    `SELECT * FROM exams ${whereSql} ORDER BY popular DESC, id ASC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: rows.map(formatExam),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

const getExamById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isNumeric = /^\d+$/.test(id);

  const rows = await db.query(
    `SELECT * FROM exams WHERE ${isNumeric ? "id = ?" : "slug = ?"} AND status = 'published' LIMIT 1`,
    [isNumeric ? Number(id) : id]
  );

  if (rows.length === 0) {
    throw new AppError("Exam not found.", 404);
  }

  const exam = rows[0];
  const mockTests = await db.query(
    "SELECT id, title, slug, subject, questions_count, duration_minutes, total_marks, difficulty, attempts_count, tag, color, is_free FROM mock_tests WHERE (exam_id = ? OR exam_category = ?) AND status = 'published' ORDER BY attempts_count DESC LIMIT 10",
    [exam.id, exam.short_name]
  );

  const materials = await db.query(
    "SELECT id, title, slug, type, subject, description, resource_url, is_free FROM study_materials WHERE (exam_category = ? OR exam_category = ?) AND status = 'published' ORDER BY id DESC LIMIT 10",
    [exam.short_name, exam.category]
  );

  res.json({
    success: true,
    data: {
      ...formatExam(exam),
      mockTests,
      studyMaterials: materials,
    },
  });
});

module.exports = {
  formatExam,
  listExams,
  getExamById,
};
