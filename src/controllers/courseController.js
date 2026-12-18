const db = require("../config/db");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination, parseJsonArray } = require("../utils/helpers");

function formatCourse(row) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    category: row.category,
    instructor: row.instructor,
    description: row.description,
    lessons: row.lessons,
    duration: row.duration,
    level: row.level,
    rating: Number(row.rating),
    studentsCount: row.students_count,
    price: row.price,
    originalPrice: row.original_price,
    image: row.image_url,
    color: row.color,
    featured: Boolean(row.featured),
    tags: parseJsonArray(row.tags),
    status: row.status,
    createdAt: row.created_at,
  };
}

const listCourses = asyncHandler(async (req, res) => {
  const { search = "", category = "", level = "", featured, sort = "popular" } =
    req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = ["status = 'published'"];
  const params = [];

  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(title LIKE ? OR category LIKE ? OR description LIKE ? OR CAST(tags AS CHAR) LIKE ?)");
    params.push(term, term, term, term);
  }

  if (category && category !== "All Courses") {
    where.push("category = ?");
    params.push(category);
  }

  if (level && level !== "All Levels") {
    where.push("level = ?");
    params.push(level);
  }

  if (featured === "true" || featured === "1") {
    where.push("featured = 1");
  }

  const whereSql = `WHERE ${where.join(" AND ")}`;

  let orderSql = "ORDER BY featured DESC, students_count DESC, id ASC";
  if (sort === "top-rated" || sort === "Top Rated") {
    orderSql = "ORDER BY rating DESC, students_count DESC";
  } else if (sort === "a-z" || sort === "A-Z") {
    orderSql = "ORDER BY title ASC";
  }

  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM courses ${whereSql}`,
    params
  );
  const total = countRows[0].total;

  const rows = await db.query(
    `SELECT * FROM courses ${whereSql} ${orderSql} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: rows.map(formatCourse),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

const getCourseById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isNumeric = /^\d+$/.test(id);

  const rows = await db.query(
    `SELECT * FROM courses WHERE ${isNumeric ? "id = ?" : "slug = ?"} AND status = 'published' LIMIT 1`,
    [isNumeric ? Number(id) : id]
  );

  if (rows.length === 0) {
    throw new AppError("Course not found.", 404);
  }

  res.json({
    success: true,
    data: formatCourse(rows[0]),
  });
});

const enrollInCourse = asyncHandler(async (req, res) => {
  const courseId = Number(req.params.id);
  if (!Number.isInteger(courseId) || courseId <= 0) {
    throw new AppError("Invalid course ID.", 400);
  }

  const courseRows = await db.query(
    "SELECT id, title FROM courses WHERE id = ? AND status = 'published' LIMIT 1",
    [courseId]
  );
  if (courseRows.length === 0) {
    throw new AppError("Course not found.", 404);
  }

  const result = await db.withTransaction(async (conn) => {
    const [existing] = await conn.query(
      "SELECT id FROM course_enrollments WHERE user_id = ? AND course_id = ? LIMIT 1",
      [req.user.id, courseId]
    );
    if (existing.length > 0) {
      return { alreadyEnrolled: true, enrollmentId: existing[0].id };
    }

    const [insertRes] = await conn.query(
      "INSERT INTO course_enrollments (user_id, course_id, progress_percent) VALUES (?, ?, 0)",
      [req.user.id, courseId]
    );
    await conn.query(
      "UPDATE courses SET students_count = students_count + 1 WHERE id = ?",
      [courseId]
    );
    return { alreadyEnrolled: false, enrollmentId: insertRes.insertId };
  });

  res.status(result.alreadyEnrolled ? 200 : 201).json({
    success: true,
    message: result.alreadyEnrolled
      ? "Already enrolled in this course."
      : "Enrolled in course successfully.",
    enrollmentId: result.enrollmentId,
  });
});

const getMyEnrollments = asyncHandler(async (req, res) => {
  const rows = await db.query(
    `SELECT ce.id AS enrollment_id, ce.progress_percent, ce.enrolled_at, c.*
     FROM course_enrollments ce
     INNER JOIN courses c ON c.id = ce.course_id
     WHERE ce.user_id = ?
     ORDER BY ce.enrolled_at DESC`,
    [req.user.id]
  );

  res.json({
    success: true,
    data: rows.map((row) => ({
      enrollmentId: row.enrollment_id,
      progressPercent: row.progress_percent,
      enrolledAt: row.enrolled_at,
      course: formatCourse(row),
    })),
  });
});

const updateMyEnrollmentProgress = asyncHandler(async (req, res) => {
  const courseId = Number(req.params.id);
  const progress = Math.min(
    100,
    Math.max(0, Number.parseInt(req.body?.progressPercent, 10) || 0)
  );

  const result = await db.query(
    "UPDATE course_enrollments SET progress_percent = ? WHERE user_id = ? AND course_id = ?",
    [progress, req.user.id, courseId]
  );

  if (result.affectedRows === 0) {
    throw new AppError("Enrollment not found for this course.", 404);
  }

  res.json({
    success: true,
    message: "Course progress updated.",
    progressPercent: progress,
  });
});

module.exports = {
  formatCourse,
  listCourses,
  getCourseById,
  enrollInCourse,
  getMyEnrollments,
  updateMyEnrollmentProgress,
};
