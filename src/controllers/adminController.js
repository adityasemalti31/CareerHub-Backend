const crypto = require("crypto");
const db = require("../config/db");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { slugify, parsePagination, parseJsonArray } = require("../utils/helpers");
const { sanitizeUser } = require("./authController");
const { formatCourse } = require("./courseController");
const { formatExam } = require("./examController");
const { formatMockTest, formatQuestion } = require("./mockTestController");
const { formatVideoClass, formatLecture } = require("./videoClassController");
const { formatLiveSession } = require("./liveSessionController");

function parsePositiveId(rawId, label = "ID") {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label}.`, 400);
  }
  return id;
}

// ---------- DASHBOARD ----------

const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    userCounts,
    institutionCounts,
    courseCounts,
    examCounts,
    testCounts,
    videoClassCounts,
    liveSessionCounts,
    attemptCounts,
    enrollmentCounts,
    contactCounts,
    franchiseCounts,
    recentUsers,
    recentAttempts,
    recentContacts,
  ] = await Promise.all([
    db.query("SELECT COUNT(*) AS total, SUM(status = 'active') AS active FROM users"),
    db.query("SELECT COUNT(*) AS total, SUM(status = 'active') AS active, SUM(is_verified = 1) AS verified FROM institutions"),
    db.query("SELECT COUNT(*) AS total, SUM(status = 'published') AS published FROM courses"),
    db.query("SELECT COUNT(*) AS total, SUM(status = 'published') AS published FROM exams"),
    db.query("SELECT COUNT(*) AS total, SUM(status = 'published') AS published FROM mock_tests"),
    db.query("SELECT COUNT(*) AS total, SUM(status = 'published') AS published FROM video_classes"),
    db.query("SELECT COUNT(*) AS total, SUM(status = 'live') AS live_now FROM live_sessions"),
    db.query("SELECT COUNT(*) AS total FROM mock_test_attempts"),
    db.query("SELECT COUNT(*) AS total FROM course_enrollments"),
    db.query("SELECT COUNT(*) AS total, SUM(status = 'new') AS unread FROM contact_messages"),
    db.query("SELECT COUNT(*) AS total, SUM(status = 'new') AS pending FROM franchise_inquiries"),
    db.query("SELECT id, name, email, role, status, created_at FROM users ORDER BY created_at DESC LIMIT 5"),
    db.query(
      `SELECT a.id, a.score, a.total_marks, a.submitted_at, u.name AS user_name, m.title AS mock_test_title
       FROM mock_test_attempts a
       INNER JOIN users u ON u.id = a.user_id
       INNER JOIN mock_tests m ON m.id = a.mock_test_id
       ORDER BY a.submitted_at DESC LIMIT 5`
    ),
    db.query("SELECT id, name, email, subject, status, created_at FROM contact_messages ORDER BY created_at DESC LIMIT 5"),
  ]);

  res.json({
    success: true,
    data: {
      overview: {
        users: {
          total: Number(userCounts[0].total || 0),
          active: Number(userCounts[0].active || 0),
        },
        institutions: {
          total: Number(institutionCounts[0].total || 0),
          active: Number(institutionCounts[0].active || 0),
          verified: Number(institutionCounts[0].verified || 0),
        },
        courses: {
          total: Number(courseCounts[0].total || 0),
          published: Number(courseCounts[0].published || 0),
        },
        exams: {
          total: Number(examCounts[0].total || 0),
          published: Number(examCounts[0].published || 0),
        },
        mockTests: {
          total: Number(testCounts[0].total || 0),
          published: Number(testCounts[0].published || 0),
        },
        videoClasses: {
          total: Number(videoClassCounts[0].total || 0),
          published: Number(videoClassCounts[0].published || 0),
        },
        liveSessions: {
          total: Number(liveSessionCounts[0].total || 0),
          liveNow: Number(liveSessionCounts[0].live_now || 0),
        },
        attempts: Number(attemptCounts[0].total || 0),
        enrollments: Number(enrollmentCounts[0].total || 0),
        contactMessages: {
          total: Number(contactCounts[0].total || 0),
          new: Number(contactCounts[0].unread || 0),
        },
        franchiseInquiries: {
          total: Number(franchiseCounts[0].total || 0),
          new: Number(franchiseCounts[0].pending || 0),
        },
      },
      recentUsers,
      recentAttempts,
      recentContacts,
    },
  });
});

// ---------- USERS ----------

const listUsers = asyncHandler(async (req, res) => {
  const { search = "", role = "", status = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = [];
  const params = [];

  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(name LIKE ? OR email LIKE ?)");
    params.push(term, term);
  }
  if (role) {
    where.push("role = ?");
    params.push(role);
  }
  if (status) {
    where.push("status = ?");
    params.push(status);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM users ${whereSql}`,
    params
  );
  const rows = await db.query(
    `SELECT id, name, email, role, institution_id, status, avatar_url, last_login_at, created_at FROM users ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: rows.map((r) => sanitizeUser(r)),
    pagination: {
      page,
      limit,
      total: countRows[0].total,
      totalPages: Math.ceil(countRows[0].total / limit),
    },
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const userId = parsePositiveId(req.params.id, "user ID");
  const { role, status, name } = req.body || {};

  const updates = [];
  const params = [];

  if (role !== undefined) {
    if (!["student", "institution", "admin"].includes(role)) {
      throw new AppError(
        "Invalid role. Allowed: student, institution, admin.",
        400
      );
    }
    if (userId === req.user.id && role !== "admin") {
      throw new AppError("You cannot remove your own admin role.", 400);
    }
    updates.push("role = ?");
    params.push(role);
  }

  if (status !== undefined) {
    if (!["active", "blocked"].includes(status)) {
      throw new AppError("Invalid status. Allowed: active, blocked.", 400);
    }
    if (userId === req.user.id && status === "blocked") {
      throw new AppError("You cannot block your own account.", 400);
    }
    updates.push("status = ?");
    params.push(status);
  }

  if (name !== undefined) {
    updates.push("name = ?");
    params.push(String(name).trim());
  }

  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }

  params.push(userId);
  const result = await db.query(
    `UPDATE users SET ${updates.join(", ")} WHERE id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("User not found.", 404);
  }

  const rows = await db.query(
    "SELECT id, name, email, role, status, avatar_url, last_login_at, created_at FROM users WHERE id = ? LIMIT 1",
    [userId]
  );
  res.json({
    success: true,
    message: "User updated successfully.",
    data: sanitizeUser(rows[0]),
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const userId = parsePositiveId(req.params.id, "user ID");
  if (userId === req.user.id) {
    throw new AppError("You cannot delete your own account.", 400);
  }

  const result = await db.query("DELETE FROM users WHERE id = ?", [userId]);
  if (result.affectedRows === 0) {
    throw new AppError("User not found.", 404);
  }

  res.json({ success: true, message: "User deleted successfully." });
});

// ---------- COURSES ----------

const listAllCourses = asyncHandler(async (req, res) => {
  const { search = "", category = "", status = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = [];
  const params = [];

  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(title LIKE ? OR category LIKE ? OR instructor LIKE ?)");
    params.push(term, term, term);
  }
  if (category) {
    where.push("category = ?");
    params.push(category);
  }
  if (status) {
    where.push("status = ?");
    params.push(status);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM courses ${whereSql}`,
    params
  );
  const rows = await db.query(
    `SELECT * FROM courses ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: rows.map(formatCourse),
    pagination: {
      page,
      limit,
      total: countRows[0].total,
      totalPages: Math.ceil(countRows[0].total / limit),
    },
  });
});

const createCourse = asyncHandler(async (req, res) => {
  const {
    title,
    slug,
    category,
    instructor = "Career Hub Academy",
    description,
    lessons = 0,
    duration = "0 Hours",
    level = "Beginner",
    rating = 4.8,
    price = "Free",
    originalPrice = "",
    image = "",
    color = "blue",
    featured = false,
    tags = [],
    status = "published",
  } = req.body || {};

  if (!title || !category || !description) {
    throw new AppError("Title, category, and description are required.", 400);
  }

  const courseSlug = slug ? slugify(slug) : slugify(title);
  const result = await db.query(
    `INSERT INTO courses
      (title, slug, category, instructor, description, lessons, duration, level, rating, price, original_price, image_url, color, featured, tags, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      String(title).trim(),
      courseSlug,
      String(category).trim(),
      String(instructor).trim(),
      String(description).trim(),
      Number(lessons) || 0,
      String(duration).trim(),
      level,
      Number(rating) || 4.8,
      String(price).trim(),
      String(originalPrice).trim(),
      String(image).trim(),
      String(color).trim(),
      featured ? 1 : 0,
      JSON.stringify(parseJsonArray(tags)),
      status,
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

const updateCourse = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.id, "course ID");
  const body = req.body || {};

  const fieldMap = {
    title: "title",
    category: "category",
    instructor: "instructor",
    description: "description",
    lessons: "lessons",
    duration: "duration",
    level: "level",
    rating: "rating",
    price: "price",
    originalPrice: "original_price",
    image: "image_url",
    color: "color",
    status: "status",
  };

  const updates = [];
  const params = [];

  for (const [inputKey, colName] of Object.entries(fieldMap)) {
    if (body[inputKey] !== undefined) {
      updates.push(`${colName} = ?`);
      params.push(body[inputKey]);
    }
  }

  if (body.slug !== undefined) {
    updates.push("slug = ?");
    params.push(slugify(body.slug));
  }
  if (body.featured !== undefined) {
    updates.push("featured = ?");
    params.push(body.featured ? 1 : 0);
  }
  if (body.tags !== undefined) {
    updates.push("tags = ?");
    params.push(JSON.stringify(parseJsonArray(body.tags)));
  }

  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }

  params.push(courseId);
  const result = await db.query(
    `UPDATE courses SET ${updates.join(", ")} WHERE id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("Course not found.", 404);
  }

  const rows = await db.query("SELECT * FROM courses WHERE id = ? LIMIT 1", [
    courseId,
  ]);
  res.json({
    success: true,
    message: "Course updated successfully.",
    data: formatCourse(rows[0]),
  });
});

const deleteCourse = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.id, "course ID");
  const result = await db.query("DELETE FROM courses WHERE id = ?", [courseId]);
  if (result.affectedRows === 0) {
    throw new AppError("Course not found.", 404);
  }
  res.json({ success: true, message: "Course deleted successfully." });
});

// ---------- EXAMS ----------

const listAllExams = asyncHandler(async (req, res) => {
  const { search = "", category = "", status = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = [];
  const params = [];

  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(name LIKE ? OR short_name LIKE ? OR subjects LIKE ?)");
    params.push(term, term, term);
  }
  if (category) {
    where.push("category = ?");
    params.push(category);
  }
  if (status) {
    where.push("status = ?");
    params.push(status);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM exams ${whereSql}`,
    params
  );
  const rows = await db.query(
    `SELECT * FROM exams ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: rows.map(formatExam),
    pagination: {
      page,
      limit,
      total: countRows[0].total,
      totalPages: Math.ceil(countRows[0].total / limit),
    },
  });
});

const createExam = asyncHandler(async (req, res) => {
  const {
    name,
    short,
    slug,
    category,
    description,
    level = "All Levels",
    subjects = "",
    tags = [],
    iconKey = "GraduationCap",
    color = "blue",
    popular = false,
    status = "published",
  } = req.body || {};

  if (!name || !short || !category || !description) {
    throw new AppError(
      "Name, short name, category, and description are required.",
      400
    );
  }

  const examSlug = slug ? slugify(slug) : slugify(name);
  const result = await db.query(
    `INSERT INTO exams
      (name, short_name, slug, category, description, level, subjects, tags, icon_key, color, popular, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      String(name).trim(),
      String(short).trim(),
      examSlug,
      String(category).trim(),
      String(description).trim(),
      String(level).trim(),
      String(subjects).trim(),
      JSON.stringify(parseJsonArray(tags)),
      String(iconKey).trim(),
      String(color).trim(),
      popular ? 1 : 0,
      status,
    ]
  );

  const rows = await db.query("SELECT * FROM exams WHERE id = ? LIMIT 1", [
    result.insertId,
  ]);
  res.status(201).json({
    success: true,
    message: "Exam created successfully.",
    data: formatExam(rows[0]),
  });
});

const updateExam = asyncHandler(async (req, res) => {
  const examId = parsePositiveId(req.params.id, "exam ID");
  const body = req.body || {};

  const fieldMap = {
    name: "name",
    short: "short_name",
    category: "category",
    description: "description",
    level: "level",
    subjects: "subjects",
    iconKey: "icon_key",
    color: "color",
    status: "status",
  };

  const updates = [];
  const params = [];

  for (const [inputKey, colName] of Object.entries(fieldMap)) {
    if (body[inputKey] !== undefined) {
      updates.push(`${colName} = ?`);
      params.push(body[inputKey]);
    }
  }
  if (body.slug !== undefined) {
    updates.push("slug = ?");
    params.push(slugify(body.slug));
  }
  if (body.popular !== undefined) {
    updates.push("popular = ?");
    params.push(body.popular ? 1 : 0);
  }
  if (body.tags !== undefined) {
    updates.push("tags = ?");
    params.push(JSON.stringify(parseJsonArray(body.tags)));
  }

  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }

  params.push(examId);
  const result = await db.query(
    `UPDATE exams SET ${updates.join(", ")} WHERE id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("Exam not found.", 404);
  }

  const rows = await db.query("SELECT * FROM exams WHERE id = ? LIMIT 1", [
    examId,
  ]);
  res.json({
    success: true,
    message: "Exam updated successfully.",
    data: formatExam(rows[0]),
  });
});

const deleteExam = asyncHandler(async (req, res) => {
  const examId = parsePositiveId(req.params.id, "exam ID");
  const result = await db.query("DELETE FROM exams WHERE id = ?", [examId]);
  if (result.affectedRows === 0) {
    throw new AppError("Exam not found.", 404);
  }
  res.json({ success: true, message: "Exam deleted successfully." });
});

// ---------- MOCK TESTS & QUESTIONS ----------

const listAllMockTests = asyncHandler(async (req, res) => {
  const { search = "", category = "", difficulty = "", status = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = [];
  const params = [];

  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(title LIKE ? OR subject LIKE ? OR exam_category LIKE ?)");
    params.push(term, term, term);
  }
  if (category) {
    where.push("exam_category = ?");
    params.push(category);
  }
  if (difficulty) {
    where.push("difficulty = ?");
    params.push(difficulty);
  }
  if (status) {
    where.push("status = ?");
    params.push(status);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM mock_tests ${whereSql}`,
    params
  );
  const rows = await db.query(
    `SELECT * FROM mock_tests ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: rows.map(formatMockTest),
    pagination: {
      page,
      limit,
      total: countRows[0].total,
      totalPages: Math.ceil(countRows[0].total / limit),
    },
  });
});

const createMockTest = asyncHandler(async (req, res) => {
  const {
    title,
    slug,
    examId = null,
    exam,
    subject,
    questions = 0,
    duration = 60,
    marks = 100,
    difficulty = "Medium",
    tag = "",
    color = "blue",
    isFree = true,
    price = 0,
    status = "published",
  } = req.body || {};

  if (!title || !exam || !subject) {
    throw new AppError("Title, exam category, and subject are required.", 400);
  }

  const testSlug = slug ? slugify(slug) : slugify(title);
  const result = await db.query(
    `INSERT INTO mock_tests
      (title, slug, exam_id, exam_category, subject, questions_count, duration_minutes, total_marks, difficulty, tag, color, is_free, price, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      String(title).trim(),
      testSlug,
      examId || null,
      String(exam).trim(),
      String(subject).trim(),
      Number(questions) || 0,
      Number(duration) || 60,
      Number(marks) || 100,
      difficulty,
      String(tag).trim(),
      String(color).trim(),
      isFree ? 1 : 0,
      Number(price) || 0,
      status,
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

const updateMockTest = asyncHandler(async (req, res) => {
  const testId = parsePositiveId(req.params.id, "mock test ID");
  const body = req.body || {};

  const fieldMap = {
    title: "title",
    examId: "exam_id",
    exam: "exam_category",
    subject: "subject",
    questions: "questions_count",
    duration: "duration_minutes",
    marks: "total_marks",
    difficulty: "difficulty",
    tag: "tag",
    color: "color",
    price: "price",
    status: "status",
  };

  const updates = [];
  const params = [];

  for (const [inputKey, colName] of Object.entries(fieldMap)) {
    if (body[inputKey] !== undefined) {
      updates.push(`${colName} = ?`);
      params.push(body[inputKey]);
    }
  }
  if (body.slug !== undefined) {
    updates.push("slug = ?");
    params.push(slugify(body.slug));
  }
  if (body.isFree !== undefined) {
    updates.push("is_free = ?");
    params.push(body.isFree ? 1 : 0);
  }

  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }

  params.push(testId);
  const result = await db.query(
    `UPDATE mock_tests SET ${updates.join(", ")} WHERE id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("Mock test not found.", 404);
  }

  const rows = await db.query("SELECT * FROM mock_tests WHERE id = ? LIMIT 1", [
    testId,
  ]);
  res.json({
    success: true,
    message: "Mock test updated successfully.",
    data: formatMockTest(rows[0]),
  });
});

const deleteMockTest = asyncHandler(async (req, res) => {
  const testId = parsePositiveId(req.params.id, "mock test ID");
  const result = await db.query("DELETE FROM mock_tests WHERE id = ?", [
    testId,
  ]);
  if (result.affectedRows === 0) {
    throw new AppError("Mock test not found.", 404);
  }
  res.json({ success: true, message: "Mock test deleted successfully." });
});

const listMockTestQuestions = asyncHandler(async (req, res) => {
  const testId = parsePositiveId(req.params.id, "mock test ID");
  const rows = await db.query(
    "SELECT * FROM mock_test_questions WHERE mock_test_id = ? ORDER BY sort_order ASC, id ASC",
    [testId]
  );

  res.json({
    success: true,
    data: rows.map((row) => formatQuestion(row, true)),
  });
});

const addMockTestQuestion = asyncHandler(async (req, res) => {
  const testId = parsePositiveId(req.params.id, "mock test ID");
  const {
    questionText,
    options,
    correctOptionIndex,
    marks = 2,
    negativeMarks = 0,
    explanation = "",
    sortOrder = 1,
  } = req.body || {};

  const parsedOptions = parseJsonArray(options);
  if (!questionText || parsedOptions.length < 2) {
    throw new AppError(
      "Question text and at least 2 options are required.",
      400
    );
  }

  const correctIdx = Number(correctOptionIndex);
  if (
    !Number.isInteger(correctIdx) ||
    correctIdx < 0 ||
    correctIdx >= parsedOptions.length
  ) {
    throw new AppError("Valid correctOptionIndex is required.", 400);
  }

  const testRows = await db.query(
    "SELECT id FROM mock_tests WHERE id = ? LIMIT 1",
    [testId]
  );
  if (testRows.length === 0) {
    throw new AppError("Mock test not found.", 404);
  }

  const questionId = await db.withTransaction(async (conn) => {
    const [insertRes] = await conn.query(
      `INSERT INTO mock_test_questions
        (mock_test_id, question_text, options, correct_option_index, marks, negative_marks, explanation, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        testId,
        String(questionText).trim(),
        JSON.stringify(parsedOptions),
        correctIdx,
        Number(marks) || 2,
        Number(negativeMarks) || 0,
        String(explanation).trim(),
        Number(sortOrder) || 1,
      ]
    );
    await conn.query(
      `UPDATE mock_tests
       SET questions_count = (SELECT COUNT(*) FROM mock_test_questions WHERE mock_test_id = ?)
       WHERE id = ?`,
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
    message: "Question added successfully.",
    data: formatQuestion(rows[0], true),
  });
});

const updateQuestion = asyncHandler(async (req, res) => {
  const questionId = parsePositiveId(req.params.questionId, "question ID");
  const body = req.body || {};

  const updates = [];
  const params = [];

  if (body.questionText !== undefined) {
    updates.push("question_text = ?");
    params.push(String(body.questionText).trim());
  }
  if (body.options !== undefined) {
    const parsedOptions = parseJsonArray(body.options);
    if (parsedOptions.length < 2) {
      throw new AppError("At least 2 options are required.", 400);
    }
    updates.push("options = ?");
    params.push(JSON.stringify(parsedOptions));
  }
  if (body.correctOptionIndex !== undefined) {
    updates.push("correct_option_index = ?");
    params.push(Number(body.correctOptionIndex));
  }
  if (body.marks !== undefined) {
    updates.push("marks = ?");
    params.push(Number(body.marks));
  }
  if (body.negativeMarks !== undefined) {
    updates.push("negative_marks = ?");
    params.push(Number(body.negativeMarks));
  }
  if (body.explanation !== undefined) {
    updates.push("explanation = ?");
    params.push(String(body.explanation).trim());
  }
  if (body.sortOrder !== undefined) {
    updates.push("sort_order = ?");
    params.push(Number(body.sortOrder));
  }

  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }

  params.push(questionId);
  const result = await db.query(
    `UPDATE mock_test_questions SET ${updates.join(", ")} WHERE id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("Question not found.", 404);
  }

  const rows = await db.query(
    "SELECT * FROM mock_test_questions WHERE id = ? LIMIT 1",
    [questionId]
  );
  res.json({
    success: true,
    message: "Question updated successfully.",
    data: formatQuestion(rows[0], true),
  });
});

const deleteQuestion = asyncHandler(async (req, res) => {
  const questionId = parsePositiveId(req.params.questionId, "question ID");

  const existing = await db.query(
    "SELECT mock_test_id FROM mock_test_questions WHERE id = ? LIMIT 1",
    [questionId]
  );
  if (existing.length === 0) {
    throw new AppError("Question not found.", 404);
  }

  const testId = existing[0].mock_test_id;
  await db.withTransaction(async (conn) => {
    await conn.query("DELETE FROM mock_test_questions WHERE id = ?", [
      questionId,
    ]);
    await conn.query(
      `UPDATE mock_tests
       SET questions_count = (SELECT COUNT(*) FROM mock_test_questions WHERE mock_test_id = ?)
       WHERE id = ?`,
      [testId, testId]
    );
  });

  res.json({ success: true, message: "Question deleted successfully." });
});

// ---------- CURRENT AFFAIRS ----------

const listAllCurrentAffairs = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const countRows = await db.query(
    "SELECT COUNT(*) AS total FROM current_affairs"
  );
  const rows = await db.query(
    "SELECT * FROM current_affairs ORDER BY published_date DESC, id DESC LIMIT ? OFFSET ?",
    [limit, offset]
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

const createCurrentAffair = asyncHandler(async (req, res) => {
  const {
    title,
    slug,
    category,
    summary,
    content,
    publishedDate,
    iconKey = "Newspaper",
    color = "blue",
    status = "published",
  } = req.body || {};

  if (!title || !category || !summary || !content) {
    throw new AppError(
      "Title, category, summary, and content are required.",
      400
    );
  }

  const dateVal = publishedDate || new Date().toISOString().slice(0, 10);
  const result = await db.query(
    `INSERT INTO current_affairs
      (title, slug, category, summary, content, published_date, icon_key, color, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      String(title).trim(),
      slug ? slugify(slug) : slugify(title),
      String(category).trim(),
      String(summary).trim(),
      String(content).trim(),
      dateVal,
      String(iconKey).trim(),
      String(color).trim(),
      status,
    ]
  );

  const rows = await db.query(
    "SELECT * FROM current_affairs WHERE id = ? LIMIT 1",
    [result.insertId]
  );
  res.status(201).json({
    success: true,
    message: "Current affair created successfully.",
    data: rows[0],
  });
});

const updateCurrentAffair = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "current affair ID");
  const body = req.body || {};
  const fieldMap = {
    title: "title",
    category: "category",
    summary: "summary",
    content: "content",
    publishedDate: "published_date",
    iconKey: "icon_key",
    color: "color",
    status: "status",
  };
  const updates = [];
  const params = [];
  for (const [k, col] of Object.entries(fieldMap)) {
    if (body[k] !== undefined) {
      updates.push(`${col} = ?`);
      params.push(body[k]);
    }
  }
  if (body.slug !== undefined) {
    updates.push("slug = ?");
    params.push(slugify(body.slug));
  }
  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }
  params.push(id);
  const result = await db.query(
    `UPDATE current_affairs SET ${updates.join(", ")} WHERE id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("Current affair not found.", 404);
  }
  const rows = await db.query(
    "SELECT * FROM current_affairs WHERE id = ? LIMIT 1",
    [id]
  );
  res.json({
    success: true,
    message: "Current affair updated successfully.",
    data: rows[0],
  });
});

const deleteCurrentAffair = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "current affair ID");
  const result = await db.query("DELETE FROM current_affairs WHERE id = ?", [
    id,
  ]);
  if (result.affectedRows === 0) {
    throw new AppError("Current affair not found.", 404);
  }
  res.json({ success: true, message: "Current affair deleted successfully." });
});

// ---------- STUDY MATERIALS ----------

const listAllStudyMaterials = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const countRows = await db.query(
    "SELECT COUNT(*) AS total FROM study_materials"
  );
  const rows = await db.query(
    "SELECT * FROM study_materials ORDER BY id DESC LIMIT ? OFFSET ?",
    [limit, offset]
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

const createStudyMaterial = asyncHandler(async (req, res) => {
  const {
    title,
    slug,
    type = "Notes",
    examCategory,
    subject = "",
    description,
    resourceUrl = "",
    isFree = true,
    status = "published",
  } = req.body || {};

  if (!title || !examCategory || !description) {
    throw new AppError(
      "Title, examCategory, and description are required.",
      400
    );
  }

  const result = await db.query(
    `INSERT INTO study_materials
      (title, slug, type, exam_category, subject, description, resource_url, is_free, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      String(title).trim(),
      slug ? slugify(slug) : slugify(title),
      type,
      String(examCategory).trim(),
      String(subject).trim(),
      String(description).trim(),
      String(resourceUrl).trim(),
      isFree ? 1 : 0,
      status,
    ]
  );

  const rows = await db.query(
    "SELECT * FROM study_materials WHERE id = ? LIMIT 1",
    [result.insertId]
  );
  res.status(201).json({
    success: true,
    message: "Study material created successfully.",
    data: rows[0],
  });
});

const updateStudyMaterial = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "study material ID");
  const body = req.body || {};
  const fieldMap = {
    title: "title",
    type: "type",
    examCategory: "exam_category",
    subject: "subject",
    description: "description",
    resourceUrl: "resource_url",
    status: "status",
  };
  const updates = [];
  const params = [];
  for (const [k, col] of Object.entries(fieldMap)) {
    if (body[k] !== undefined) {
      updates.push(`${col} = ?`);
      params.push(body[k]);
    }
  }
  if (body.slug !== undefined) {
    updates.push("slug = ?");
    params.push(slugify(body.slug));
  }
  if (body.isFree !== undefined) {
    updates.push("is_free = ?");
    params.push(body.isFree ? 1 : 0);
  }
  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }
  params.push(id);
  const result = await db.query(
    `UPDATE study_materials SET ${updates.join(", ")} WHERE id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("Study material not found.", 404);
  }
  const rows = await db.query(
    "SELECT * FROM study_materials WHERE id = ? LIMIT 1",
    [id]
  );
  res.json({
    success: true,
    message: "Study material updated successfully.",
    data: rows[0],
  });
});

const deleteStudyMaterial = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "study material ID");
  const result = await db.query("DELETE FROM study_materials WHERE id = ?", [
    id,
  ]);
  if (result.affectedRows === 0) {
    throw new AppError("Study material not found.", 404);
  }
  res.json({ success: true, message: "Study material deleted successfully." });
});

// ---------- INQUIRIES (CONTACT & FRANCHISE) ----------

const listContactMessages = asyncHandler(async (req, res) => {
  const { status = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);
  const whereSql = status ? "WHERE status = ?" : "";
  const params = status ? [status] : [];

  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM contact_messages ${whereSql}`,
    params
  );
  const rows = await db.query(
    `SELECT * FROM contact_messages ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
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

const updateContactMessage = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "contact message ID");
  const { status, adminNote } = req.body || {};

  const updates = [];
  const params = [];
  if (status !== undefined) {
    if (!["new", "in_progress", "resolved"].includes(status)) {
      throw new AppError("Invalid status.", 400);
    }
    updates.push("status = ?");
    params.push(status);
  }
  if (adminNote !== undefined) {
    updates.push("admin_note = ?");
    params.push(String(adminNote));
  }
  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }

  params.push(id);
  const result = await db.query(
    `UPDATE contact_messages SET ${updates.join(", ")} WHERE id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("Contact message not found.", 404);
  }

  const rows = await db.query(
    "SELECT * FROM contact_messages WHERE id = ? LIMIT 1",
    [id]
  );
  res.json({
    success: true,
    message: "Contact message updated.",
    data: rows[0],
  });
});

const deleteContactMessage = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "contact message ID");
  const result = await db.query("DELETE FROM contact_messages WHERE id = ?", [
    id,
  ]);
  if (result.affectedRows === 0) {
    throw new AppError("Contact message not found.", 404);
  }
  res.json({ success: true, message: "Contact message deleted." });
});

const listFranchiseInquiries = asyncHandler(async (req, res) => {
  const { status = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);
  const whereSql = status ? "WHERE status = ?" : "";
  const params = status ? [status] : [];

  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM franchise_inquiries ${whereSql}`,
    params
  );
  const rows = await db.query(
    `SELECT * FROM franchise_inquiries ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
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

const updateFranchiseInquiry = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "franchise inquiry ID");
  const { status, adminNote } = req.body || {};

  const updates = [];
  const params = [];
  if (status !== undefined) {
    if (!["new", "contacted", "approved", "rejected"].includes(status)) {
      throw new AppError("Invalid status.", 400);
    }
    updates.push("status = ?");
    params.push(status);
  }
  if (adminNote !== undefined) {
    updates.push("admin_note = ?");
    params.push(String(adminNote));
  }
  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }

  params.push(id);
  const result = await db.query(
    `UPDATE franchise_inquiries SET ${updates.join(", ")} WHERE id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("Franchise inquiry not found.", 404);
  }

  const rows = await db.query(
    "SELECT * FROM franchise_inquiries WHERE id = ? LIMIT 1",
    [id]
  );
  res.json({
    success: true,
    message: "Franchise inquiry updated.",
    data: rows[0],
  });
});

const deleteFranchiseInquiry = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "franchise inquiry ID");
  const result = await db.query(
    "DELETE FROM franchise_inquiries WHERE id = ?",
    [id]
  );
  if (result.affectedRows === 0) {
    throw new AppError("Franchise inquiry not found.", 404);
  }
  res.json({ success: true, message: "Franchise inquiry deleted." });
});

// ---------- INSTITUTIONS (SAAS TENANTS) ----------

const listInstitutions = asyncHandler(async (req, res) => {
  const { search = "", status = "", plan = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = [];
  const params = [];
  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(i.name LIKE ? OR i.email LIKE ? OR i.code LIKE ? OR i.city LIKE ?)");
    params.push(term, term, term, term);
  }
  if (status) {
    where.push("i.status = ?");
    params.push(status);
  }
  if (plan) {
    where.push("i.plan = ?");
    params.push(plan);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM institutions i ${whereSql}`,
    params
  );
  const rows = await db.query(
    `SELECT i.*,
            (SELECT COUNT(*) FROM users u WHERE u.institution_id = i.id AND u.role = 'student') AS students_count,
            (SELECT COUNT(*) FROM video_classes vc WHERE vc.institution_id = i.id) AS classes_count
     FROM institutions i
     ${whereSql}
     ORDER BY i.created_at DESC
     LIMIT ? OFFSET ?`,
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

const createInstitution = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone = "",
    city = "",
    website = "",
    plan = "free",
    status = "active",
    isVerified = false,
    maxStudents = 100,
  } = req.body || {};

  if (!name || !email) {
    throw new AppError("Institution name and email are required.", 400);
  }

  const slug = `${slugify(name)}-${Date.now().toString(36)}`;
  const code = `${slugify(name).replace(/-/g, "").toUpperCase().slice(0, 5) || "INST"}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  const result = await db.query(
    `INSERT INTO institutions
      (name, slug, code, email, phone, city, website, plan, status, is_verified, max_students)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      String(name).trim(),
      slug,
      code,
      String(email).trim().toLowerCase(),
      String(phone).trim(),
      String(city).trim(),
      String(website).trim(),
      plan,
      status,
      isVerified ? 1 : 0,
      Number(maxStudents) || 100,
    ]
  );

  const rows = await db.query("SELECT * FROM institutions WHERE id = ? LIMIT 1", [
    result.insertId,
  ]);
  res.status(201).json({
    success: true,
    message: "Institution created successfully.",
    data: rows[0],
  });
});

const updateInstitution = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "institution ID");
  const { plan, status, isVerified, maxStudents, name, city } = req.body || {};

  const updates = [];
  const params = [];
  if (plan !== undefined) {
    if (!["free", "pro", "enterprise"].includes(plan)) {
      throw new AppError("Invalid plan.", 400);
    }
    updates.push("plan = ?");
    params.push(plan);
  }
  if (status !== undefined) {
    if (!["active", "pending", "suspended"].includes(status)) {
      throw new AppError("Invalid status.", 400);
    }
    updates.push("status = ?");
    params.push(status);
  }
  if (isVerified !== undefined) {
    updates.push("is_verified = ?");
    params.push(isVerified ? 1 : 0);
  }
  if (maxStudents !== undefined) {
    updates.push("max_students = ?");
    params.push(Number(maxStudents) || 100);
  }
  if (name !== undefined) {
    updates.push("name = ?");
    params.push(String(name).trim());
  }
  if (city !== undefined) {
    updates.push("city = ?");
    params.push(String(city).trim());
  }

  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }

  params.push(id);
  const result = await db.query(
    `UPDATE institutions SET ${updates.join(", ")} WHERE id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("Institution not found.", 404);
  }

  const rows = await db.query("SELECT * FROM institutions WHERE id = ? LIMIT 1", [
    id,
  ]);
  res.json({
    success: true,
    message: "Institution updated.",
    data: rows[0],
  });
});

const deleteInstitution = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "institution ID");
  const result = await db.query("DELETE FROM institutions WHERE id = ?", [id]);
  if (result.affectedRows === 0) {
    throw new AppError("Institution not found.", 404);
  }
  res.json({ success: true, message: "Institution deleted." });
});

// ---------- VIDEO CLASSES & LECTURES ----------

const listAllVideoClasses = asyncHandler(async (req, res) => {
  const { search = "", category = "", status = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = [];
  const params = [];
  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(vc.title LIKE ? OR vc.subject LIKE ? OR vc.instructor LIKE ?)");
    params.push(term, term, term);
  }
  if (category) {
    where.push("vc.category = ?");
    params.push(category);
  }
  if (status) {
    where.push("vc.status = ?");
    params.push(status);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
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
     ORDER BY vc.id DESC LIMIT ? OFFSET ?`,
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

const createVideoClass = asyncHandler(async (req, res) => {
  const {
    institutionId = null,
    title,
    subject = "General Studies",
    category = "Government",
    instructor = "Career Hub Faculty",
    description,
    level = "Beginner",
    thumbnailUrl = "",
    durationLabel = "15 Hours",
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
      institutionId || null,
      String(title).trim(),
      slug,
      String(subject).trim(),
      String(category).trim(),
      String(instructor).trim(),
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
    message: "Video class created.",
    data: formatVideoClass(rows[0]),
  });
});

const updateVideoClass = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "video class ID");
  const body = req.body || {};
  const fieldMap = {
    title: "title",
    subject: "subject",
    category: "category",
    instructor: "instructor",
    description: "description",
    level: "level",
    thumbnailUrl: "thumbnail_url",
    durationLabel: "duration_label",
    price: "price",
    status: "status",
  };
  const updates = [];
  const params = [];
  for (const [k, col] of Object.entries(fieldMap)) {
    if (body[k] !== undefined) {
      updates.push(`${col} = ?`);
      params.push(body[k]);
    }
  }
  if (body.isFree !== undefined) {
    updates.push("is_free = ?");
    params.push(body.isFree ? 1 : 0);
  }
  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }
  params.push(id);
  const result = await db.query(
    `UPDATE video_classes SET ${updates.join(", ")} WHERE id = ?`,
    params
  );
  if (result.affectedRows === 0) {
    throw new AppError("Video class not found.", 404);
  }
  const rows = await db.query(
    `SELECT vc.*, i.name AS institution_name,
            (SELECT COUNT(*) FROM video_lectures vl WHERE vl.video_class_id = vc.id) AS lectures_count
     FROM video_classes vc LEFT JOIN institutions i ON i.id = vc.institution_id
     WHERE vc.id = ? LIMIT 1`,
    [id]
  );
  res.json({
    success: true,
    message: "Video class updated.",
    data: formatVideoClass(rows[0]),
  });
});

const deleteVideoClass = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "video class ID");
  const result = await db.query("DELETE FROM video_classes WHERE id = ?", [id]);
  if (result.affectedRows === 0) {
    throw new AppError("Video class not found.", 404);
  }
  res.json({ success: true, message: "Video class deleted." });
});

const listClassLectures = asyncHandler(async (req, res) => {
  const classId = parsePositiveId(req.params.id, "video class ID");
  const rows = await db.query(
    "SELECT * FROM video_lectures WHERE video_class_id = ? ORDER BY sort_order ASC, id ASC",
    [classId]
  );
  res.json({ success: true, data: rows.map(formatLecture) });
});

const addClassLecture = asyncHandler(async (req, res) => {
  const classId = parsePositiveId(req.params.id, "video class ID");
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
    message: "Lecture added.",
    data: formatLecture(rows[0]),
  });
});

const deleteClassLecture = asyncHandler(async (req, res) => {
  const lectureId = parsePositiveId(req.params.lectureId, "lecture ID");
  const result = await db.query("DELETE FROM video_lectures WHERE id = ?", [
    lectureId,
  ]);
  if (result.affectedRows === 0) {
    throw new AppError("Lecture not found.", 404);
  }
  res.json({ success: true, message: "Lecture deleted." });
});

// ---------- LIVE SESSIONS ----------

const listAllLiveSessions = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const countRows = await db.query(
    "SELECT COUNT(*) AS total FROM live_sessions"
  );
  const rows = await db.query(
    `SELECT ls.*, i.name AS institution_name,
            (SELECT COUNT(*) FROM live_session_registrations lsr WHERE lsr.live_session_id = ls.id) AS participants_count
     FROM live_sessions ls
     LEFT JOIN institutions i ON i.id = ls.institution_id
     ORDER BY ls.scheduled_at DESC LIMIT ? OFFSET ?`,
    [limit, offset]
  );
  res.json({
    success: true,
    data: rows.map(formatLiveSession),
    pagination: {
      page,
      limit,
      total: countRows[0].total,
      totalPages: Math.ceil(countRows[0].total / limit),
    },
  });
});

const createLiveSession = asyncHandler(async (req, res) => {
  const {
    institutionId = null,
    videoClassId = null,
    title,
    subject = "Live Session",
    category = "Government",
    hostName = "Career Hub Mentor",
    description = "",
    scheduledAt,
    durationMinutes = 60,
    meetingUrl = "",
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
      institutionId || null,
      videoClassId || null,
      String(title).trim(),
      String(subject).trim(),
      String(category).trim(),
      String(hostName).trim(),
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
    message: "Live session created.",
    data: formatLiveSession(rows[0]),
  });
});

const updateLiveSession = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "live session ID");
  const { status, title, meetingUrl, scheduledAt } = req.body || {};

  const updates = [];
  const params = [];
  if (status !== undefined) {
    if (!["scheduled", "live", "ended", "cancelled"].includes(status)) {
      throw new AppError("Invalid status.", 400);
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
  if (scheduledAt !== undefined) {
    updates.push("scheduled_at = ?");
    params.push(String(scheduledAt).replace("T", " ").slice(0, 19));
  }

  if (updates.length === 0) {
    throw new AppError("No fields provided to update.", 400);
  }

  params.push(id);
  const result = await db.query(
    `UPDATE live_sessions SET ${updates.join(", ")} WHERE id = ?`,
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
    [id]
  );
  res.json({
    success: true,
    message: "Live session updated.",
    data: formatLiveSession(rows[0]),
  });
});

const deleteLiveSession = asyncHandler(async (req, res) => {
  const id = parsePositiveId(req.params.id, "live session ID");
  const result = await db.query("DELETE FROM live_sessions WHERE id = ?", [id]);
  if (result.affectedRows === 0) {
    throw new AppError("Live session not found.", 404);
  }
  res.json({ success: true, message: "Live session deleted." });
});

module.exports = {
  getDashboardStats,
  listUsers,
  updateUser,
  deleteUser,
  listAllCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  listAllExams,
  createExam,
  updateExam,
  deleteExam,
  listAllMockTests,
  createMockTest,
  updateMockTest,
  deleteMockTest,
  listMockTestQuestions,
  addMockTestQuestion,
  updateQuestion,
  deleteQuestion,
  listAllCurrentAffairs,
  createCurrentAffair,
  updateCurrentAffair,
  deleteCurrentAffair,
  listAllStudyMaterials,
  createStudyMaterial,
  updateStudyMaterial,
  deleteStudyMaterial,
  listContactMessages,
  updateContactMessage,
  deleteContactMessage,
  listFranchiseInquiries,
  updateFranchiseInquiry,
  deleteFranchiseInquiry,
  listInstitutions,
  createInstitution,
  updateInstitution,
  deleteInstitution,
  listAllVideoClasses,
  createVideoClass,
  updateVideoClass,
  deleteVideoClass,
  listClassLectures,
  addClassLecture,
  deleteClassLecture,
  listAllLiveSessions,
  createLiveSession,
  updateLiveSession,
  deleteLiveSession,
};
