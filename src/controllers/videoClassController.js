const db = require("../config/db");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/helpers");

function formatVideoClass(row) {
  return {
    id: row.id,
    institutionId: row.institution_id,
    institutionName: row.institution_name || "CareerHub Academy",
    courseId: row.course_id,
    title: row.title,
    slug: row.slug,
    subject: row.subject,
    category: row.category,
    instructor: row.instructor,
    description: row.description,
    level: row.level,
    thumbnailUrl: row.thumbnail_url,
    durationLabel: row.duration_label,
    lessonsCount: Number(row.lectures_count || 0),
    isFree: Boolean(row.is_free),
    price: Number(row.price || 0),
    status: row.status,
    createdAt: row.created_at,
  };
}

function formatLecture(row) {
  return {
    id: row.id,
    videoClassId: row.video_class_id,
    title: row.title,
    description: row.description || "",
    videoUrl: row.video_url,
    durationMinutes: row.duration_minutes,
    isPreview: Boolean(row.is_preview),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

const listVideoClasses = asyncHandler(async (req, res) => {
  const { category = "", level = "", search = "", institutionId = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = ["vc.status = 'published'"];
  const params = [];

  if (category && category !== "All") {
    where.push("vc.category = ?");
    params.push(category);
  }
  if (level && level !== "All Levels") {
    where.push("vc.level = ?");
    params.push(level);
  }
  if (institutionId) {
    where.push("vc.institution_id = ?");
    params.push(Number(institutionId));
  }
  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(vc.title LIKE ? OR vc.subject LIKE ? OR vc.instructor LIKE ?)");
    params.push(term, term, term);
  }

  const whereSql = `WHERE ${where.join(" AND ")}`;

  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM video_classes vc ${whereSql}`,
    params
  );

  const rows = await db.query(
    `SELECT vc.*, i.name AS institution_name,
            (SELECT COUNT(*) FROM video_lectures vl WHERE vl.video_class_id = vc.id) AS lectures_count
     FROM video_classes vc
     LEFT JOIN institutions i ON i.id = vc.institution_id
     ${whereSql}
     ORDER BY vc.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: rows.map(formatVideoClass),
    pagination: {
      page,
      limit,
      total: countRows[0].total,
      totalPages: Math.ceil(countRows[0].total / limit),
    },
  });
});

const getVideoClassById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isNumeric = /^\d+$/.test(id);

  const rows = await db.query(
    `SELECT vc.*, i.name AS institution_name,
            (SELECT COUNT(*) FROM video_lectures vl WHERE vl.video_class_id = vc.id) AS lectures_count
     FROM video_classes vc
     LEFT JOIN institutions i ON i.id = vc.institution_id
     WHERE ${isNumeric ? "vc.id = ?" : "vc.slug = ?"} AND vc.status = 'published'
     LIMIT 1`,
    [isNumeric ? Number(id) : id]
  );

  if (rows.length === 0) {
    throw new AppError("Video class not found.", 404);
  }

  const cls = rows[0];
  const lectures = await db.query(
    "SELECT * FROM video_lectures WHERE video_class_id = ? ORDER BY sort_order ASC, id ASC",
    [cls.id]
  );

  const upcomingSessions = await db.query(
    "SELECT * FROM live_sessions WHERE video_class_id = ? AND status IN ('scheduled', 'live') ORDER BY scheduled_at ASC LIMIT 5",
    [cls.id]
  );

  res.json({
    success: true,
    data: {
      ...formatVideoClass(cls),
      lectures: lectures.map(formatLecture),
      upcomingLiveSessions: upcomingSessions,
    },
  });
});

module.exports = {
  formatVideoClass,
  formatLecture,
  listVideoClasses,
  getVideoClassById,
};
