const crypto = require("crypto");
const db = require("../config/db");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { slugify, parseJsonArray } = require("../utils/helpers");
const { formatCourse } = require("./courseController");
const { formatVideoClass, formatLecture } = require("./videoClassController");
const { formatLiveSession } = require("./liveSessionController");
const { formatMockTest, formatQuestion } = require("./mockTestController");

function resolveInstitutionId(req) {
  if (req.user.role === "admin" && req.query.institutionId) {
    return Number(req.query.institutionId);
  }
  return req.user.institution_id;
}

const getInstitutionDashboard = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  if (!instId) {
    throw new AppError("No institution workspace linked to this account.", 404);
  }

  const [instRows, studentCount, classCount, liveCount, courseCount, mockTestCount] =
    await Promise.all([
      db.query("SELECT * FROM institutions WHERE id = ? LIMIT 1", [instId]),
      db.query(
        "SELECT COUNT(*) AS total FROM users WHERE institution_id = ? AND role = 'student'",
        [instId]
      ),
      db.query(
        "SELECT COUNT(*) AS total FROM video_classes WHERE institution_id = ?",
        [instId]
      ),
      db.query(
        "SELECT COUNT(*) AS total, SUM(status = 'live') AS live_now FROM live_sessions WHERE institution_id = ?",
        [instId]
      ),
      db.query(
        "SELECT COUNT(*) AS total FROM courses WHERE institution_id = ?",
        [instId]
      ),
      db.query(
        "SELECT COUNT(*) AS total FROM mock_tests WHERE institution_id = ?",
        [instId]
      ),
    ]);

  if (instRows.length === 0) {
    throw new AppError("Institution not found.", 404);
  }

  res.json({
    success: true,
    data: {
      institution: instRows[0],
      metrics: {
        students: Number(studentCount[0].total || 0),
        videoClasses: Number(classCount[0].total || 0),
        liveSessions: Number(liveCount[0].total || 0),
        liveNow: Number(liveCount[0].live_now || 0),
        courses: Number(courseCount[0].total || 0),
        mockTests: Number(mockTestCount[0].total || 0),
      },
    },
  });
});

const listInstitutionStudents = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const rows = await db.query(
    "SELECT id, name, email, status, last_login_at, created_at FROM users WHERE institution_id = ? AND role = 'student' ORDER BY created_at DESC",
    [instId]
  );
  res.json({ success: true, data: rows });
});

// ---- INSTITUTION VIDEO CLASSES ----

const listInstitutionClasses = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const rows = await db.query(
    `SELECT vc.*, i.name AS institution_name,
            (SELECT COUNT(*) FROM video_lectures vl WHERE vl.video_class_id = vc.id) AS lectures_count
     FROM video_classes vc
     LEFT JOIN institutions i ON i.id = vc.institution_id
     WHERE vc.institution_id = ?
     ORDER BY vc.id DESC`,
    [instId]
  );
  res.json({ success: true, data: rows.map(formatVideoClass) });
});

const createInstitutionClass = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const {
    title,
    subject = "General",
    category = "Government",
    instructor,
    description,
    level = "Beginner",
    thumbnailUrl = "",
    durationLabel = "10 Hours",
    isFree = true,
    price = 0,
    status = "published",
  } = req.body || {};

  if (!title || !description) {
    throw new AppError("Title and description are required.", 400);
  }

  const slug = `${slugify(title)}-${Date.now().toString(36)}`;
  const result = await db.query(
    `INSERT INTO video_classes
      (institution_id, title, slug, subject, category, instructor, description, level, thumbnail_url, duration_label, is_free, price, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      instId,
      String(title).trim(),
      slug,
      String(subject).trim(),
      String(category).trim(),
      String(instructor || req.user.name).trim(),
      String(description).trim(),
      level,
      String(thumbnailUrl).trim(),
      String(durationLabel).trim(),
      isFree ? 1 : 0,
      Number(price) || 0,
      status,
      req.user.id,
    ]
  );

  const rows = await db.query(
    `SELECT vc.*, i.name AS institution_name, 0 AS lectures_count
     FROM video_classes vc LEFT JOIN institutions i ON i.id = vc.institution_id
     WHERE vc.id = ? LIMIT 1`,
    [result.insertId]
  );
  res.status(201).json({
    success: true,
    message: "Video class created successfully.",
    data: formatVideoClass(rows[0]),
  });
});

const addLectureToInstitutionClass = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const classId = Number(req.params.id);
  const {
    title,
    description = "",
    videoUrl,
    durationMinutes = 20,
    isPreview = false,
    sortOrder = 1,
  } = req.body || {};

  if (!title || !videoUrl) {
    throw new AppError("Lecture title and videoUrl are required.", 400);
  }

  const owned = await db.query(
    "SELECT id FROM video_classes WHERE id = ? AND institution_id = ? LIMIT 1",
    [classId, instId]
  );
  if (owned.length === 0) {
    throw new AppError("Video class not found in your institution.", 404);
  }

  const result = await db.query(
    `INSERT INTO video_lectures
      (video_class_id, title, description, video_url, duration_minutes, is_preview, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      classId,
      String(title).trim(),
      String(description).trim(),
      String(videoUrl).trim(),
      Number(durationMinutes) || 20,
      isPreview ? 1 : 0,
      Number(sortOrder) || 1,
    ]
  );

  const rows = await db.query(
    "SELECT * FROM video_lectures WHERE id = ? LIMIT 1",
    [result.insertId]
  );
  res.status(201).json({
    success: true,
    message: "Lecture added successfully.",
    data: formatLecture(rows[0]),
  });
});

const deleteInstitutionClass = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const classId = Number(req.params.id);
  const result = await db.query(
    "DELETE FROM video_classes WHERE id = ? AND institution_id = ?",
    [classId, instId]
  );
  if (result.affectedRows === 0) {
    throw new AppError("Video class not found.", 404);
  }
  res.json({ success: true, message: "Video class deleted." });
});

// ---- INSTITUTION LIVE SESSIONS ----

const listInstitutionLiveSessions = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const rows = await db.query(
    `SELECT ls.*, i.name AS institution_name,
            (SELECT COUNT(*) FROM live_session_registrations lsr WHERE lsr.live_session_id = ls.id) AS participants_count
     FROM live_sessions ls
     LEFT JOIN institutions i ON i.id = ls.institution_id
     WHERE ls.institution_id = ?
     ORDER BY ls.scheduled_at DESC`,
    [instId]
  );
  res.json({ success: true, data: rows.map(formatLiveSession) });
});

const createInstitutionLiveSession = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const {
    title,
    subject = "Live Doubt Session",
    category = "Government",
    hostName,
    description = "",
    scheduledAt,
    durationMinutes = 60,
    meetingUrl = "",
    videoClassId = null,
    status = "scheduled",
  } = req.body || {};

  if (!title || !scheduledAt) {
    throw new AppError("Title and scheduledAt are required.", 400);
  }

  const roomCode = `CH-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const resolvedUrl =
    String(meetingUrl).trim() || `https://meet.jit.si/CareerHub-${roomCode}`;

  const result = await db.query(
    `INSERT INTO live_sessions
      (institution_id, video_class_id, title, subject, category, host_name, description, scheduled_at, duration_minutes, meeting_url, meeting_room_code, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      instId,
      videoClassId || null,
      String(title).trim(),
      String(subject).trim(),
      String(category).trim(),
      String(hostName || req.user.name).trim(),
      String(description).trim(),
      String(scheduledAt).replace("T", " ").slice(0, 19),
      Number(durationMinutes) || 60,
      resolvedUrl,
      roomCode,
      status,
      req.user.id,
    ]
  );

  const rows = await db.query(
    `SELECT ls.*, i.name AS institution_name, 0 AS participants_count
     FROM live_sessions ls LEFT JOIN institutions i ON i.id = ls.institution_id
     WHERE ls.id = ? LIMIT 1`,
    [result.insertId]
  );
  res.status(201).json({
    success: true,
    message: "Live session scheduled successfully.",
    data: formatLiveSession(rows[0]),
  });
});

const updateInstitutionLiveSession = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const sessionId = Number(req.params.id);
  const { status, title, meetingUrl } = req.body || {};

  const updates = [];
  const params = [];
  if (status !== undefined) {
    if (!["scheduled", "live", "ended", "cancelled"].includes(status)) {
      throw new AppError("Invalid live session status.", 400);
    }
    updates.push("status = ?");
    params.push(status);
  }
  if (title !== undefined) {
    updates.push("title = ?");
    params.push(String(title).trim());
  }
  if (meetingUrl !== undefined) {
    updates.push("meeting_url = ?");
    params.push(String(meetingUrl).trim());
  }

  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }

  params.push(sessionId, instId);
  const result = await db.query(
    `UPDATE live_sessions SET ${updates.join(", ")} WHERE id = ? AND institution_id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("Live session not found.", 404);
  }

  const rows = await db.query(
    `SELECT ls.*, i.name AS institution_name,
            (SELECT COUNT(*) FROM live_session_registrations lsr WHERE lsr.live_session_id = ls.id) AS participants_count
     FROM live_sessions ls LEFT JOIN institutions i ON i.id = ls.institution_id
     WHERE ls.id = ? LIMIT 1`,
    [sessionId]
  );
  res.json({
    success: true,
    message: "Live session updated.",
    data: formatLiveSession(rows[0]),
  });
});

const deleteInstitutionLiveSession = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const sessionId = Number(req.params.id);
  const result = await db.query(
    "DELETE FROM live_sessions WHERE id = ? AND institution_id = ?",
    [sessionId, instId]
  );
  if (result.affectedRows === 0) {
    throw new AppError("Live session not found.", 404);
  }
  res.json({ success: true, message: "Live session deleted." });
});

// ---- INSTITUTION COURSES ----

const listInstitutionCourses = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const rows = await db.query(
    "SELECT * FROM courses WHERE institution_id = ? ORDER BY id DESC",
    [instId]
  );
  res.json({ success: true, data: rows.map(formatCourse) });
});

const createInstitutionCourse = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const {
    title,
    category = "Programming",
    instructor,
    description,
    lessons = 10,
    duration = "10 Hours",
    level = "Beginner",
    price = "Free",
    tags = [],
  } = req.body || {};

  if (!title || !description) {
    throw new AppError("Title and description are required.", 400);
  }

  const slug = `${slugify(title)}-${Date.now().toString(36)}`;
  const result = await db.query(
    `INSERT INTO courses
      (institution_id, title, slug, category, instructor, description, lessons, duration, level, price, tags, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`,
    [
      instId,
      String(title).trim(),
      slug,
      String(category).trim(),
      String(instructor || req.user.name).trim(),
      String(description).trim(),
      Number(lessons) || 10,
      String(duration).trim(),
      level,
      String(price).trim(),
      JSON.stringify(parseJsonArray(tags)),
      req.user.id,
    ]
  );
  const rows = await db.query("SELECT * FROM courses WHERE id = ? LIMIT 1", [
    result.insertId,
  ]);
  res.status(201).json({
    success: true,
    message: "Course created successfully.",
    data: formatCourse(rows[0]),
  });
});

const deleteInstitutionCourse = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const courseId = Number(req.params.id);
  const result = await db.query(
    "DELETE FROM courses WHERE id = ? AND institution_id = ?",
    [courseId, instId]
  );
  if (result.affectedRows === 0) {
    throw new AppError("Course not found.", 404);
  }
  res.json({ success: true, message: "Course deleted." });
});

// ---- INSTITUTION MOCK TESTS ----

const listInstitutionMockTests = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const rows = await db.query(
    "SELECT * FROM mock_tests WHERE institution_id = ? ORDER BY id DESC",
    [instId]
  );
  res.json({ success: true, data: rows.map(formatMockTest) });
});

const createInstitutionMockTest = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const {
    title,
    exam = "UPSC",
    subject = "General Studies",
    duration = 60,
    marks = 100,
    difficulty = "Medium",
  } = req.body || {};

  if (!title) {
    throw new AppError("Mock test title is required.", 400);
  }

  const slug = `${slugify(title)}-${Date.now().toString(36)}`;
  const result = await db.query(
    `INSERT INTO mock_tests
      (institution_id, title, slug, exam_category, subject, questions_count, duration_minutes, total_marks, difficulty, is_free, status)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, 1, 'published')`,
    [
      instId,
      String(title).trim(),
      slug,
      String(exam).trim(),
      String(subject).trim(),
      Number(duration) || 60,
      Number(marks) || 100,
      difficulty,
    ]
  );

  const rows = await db.query("SELECT * FROM mock_tests WHERE id = ? LIMIT 1", [
    result.insertId,
  ]);
  res.status(201).json({
    success: true,
    message: "Mock test created successfully.",
    data: formatMockTest(rows[0]),
  });
});

const addQuestionToInstitutionMockTest = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const testId = Number(req.params.id);
  const {
    questionText,
    options,
    correctOptionIndex = 0,
    marks = 2,
    negativeMarks = 0.5,
    explanation = "",
  } = req.body || {};

  const parsedOptions = parseJsonArray(options);
  if (!questionText || parsedOptions.length < 2) {
    throw new AppError("Question text and at least 2 options are required.", 400);
  }

  const owned = await db.query(
    "SELECT id FROM mock_tests WHERE id = ? AND institution_id = ? LIMIT 1",
    [testId, instId]
  );
  if (owned.length === 0) {
    throw new AppError("Mock test not found in your institution.", 404);
  }

  const questionId = await db.withTransaction(async (conn) => {
    const [insertRes] = await conn.query(
      `INSERT INTO mock_test_questions
        (mock_test_id, question_text, options, correct_option_index, marks, negative_marks, explanation, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        testId,
        String(questionText).trim(),
        JSON.stringify(parsedOptions),
        Number(correctOptionIndex) || 0,
        Number(marks) || 2,
        Number(negativeMarks) || 0,
        String(explanation).trim(),
      ]
    );
    await conn.query(
      "UPDATE mock_tests SET questions_count = (SELECT COUNT(*) FROM mock_test_questions WHERE mock_test_id = ?) WHERE id = ?",
      [testId, testId]
    );
    return insertRes.insertId;
  });

  const rows = await db.query(
    "SELECT * FROM mock_test_questions WHERE id = ? LIMIT 1",
    [questionId]
  );
  res.status(201).json({
    success: true,
    message: "Question added to mock test.",
    data: formatQuestion(rows[0], true),
  });
});

const deleteInstitutionMockTest = asyncHandler(async (req, res) => {
  const instId = resolveInstitutionId(req);
  const testId = Number(req.params.id);
  const result = await db.query(
    "DELETE FROM mock_tests WHERE id = ? AND institution_id = ?",
    [testId, instId]
  );
  if (result.affectedRows === 0) {
    throw new AppError("Mock test not found.", 404);
  }
  res.json({ success: true, message: "Mock test deleted." });
});

module.exports = {
  getInstitutionDashboard,
  listInstitutionStudents,
  listInstitutionClasses,
  createInstitutionClass,
  addLectureToInstitutionClass,
  deleteInstitutionClass,
  listInstitutionLiveSessions,
  createInstitutionLiveSession,
  updateInstitutionLiveSession,
  deleteInstitutionLiveSession,
  listInstitutionCourses,
  createInstitutionCourse,
  deleteInstitutionCourse,
  listInstitutionMockTests,
  createInstitutionMockTest,
  addQuestionToInstitutionMockTest,
  deleteInstitutionMockTest,
};
