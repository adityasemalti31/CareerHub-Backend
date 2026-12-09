const db = require("../config/db");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination, parseJsonArray, parseJsonSafe } = require("../utils/helpers");

function formatMockTest(row) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    examId: row.exam_id,
    exam: row.exam_category,
    subject: row.subject,
    questions: row.questions_count,
    duration: row.duration_minutes,
    marks: row.total_marks,
    difficulty: row.difficulty,
    attemptsCount: row.attempts_count,
    tag: row.tag,
    color: row.color,
    isFree: Boolean(row.is_free),
    price: Number(row.price),
    status: row.status,
    createdAt: row.created_at,
  };
}

function formatQuestion(row, includeAnswer = false) {
  const formatted = {
    id: row.id,
    mockTestId: row.mock_test_id,
    questionText: row.question_text,
    options: parseJsonArray(row.options),
    marks: Number(row.marks),
    negativeMarks: Number(row.negative_marks),
    sortOrder: row.sort_order,
  };

  if (includeAnswer) {
    formatted.correctOptionIndex = row.correct_option_index;
    formatted.explanation = row.explanation;
  }

  return formatted;
}

const listMockTests = asyncHandler(async (req, res) => {
  const { category = "", search = "", difficulty = "", sort = "popular" } =
    req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = ["status = 'published'"];
  const params = [];

  if (category && category !== "All Tests") {
    where.push("exam_category = ?");
    params.push(category);
  }

  if (search.trim()) {
    const term = `%${search.trim()}%`;
    where.push("(title LIKE ? OR subject LIKE ? OR exam_category LIKE ?)");
    params.push(term, term, term);
  }

  if (difficulty && difficulty !== "All Levels") {
    where.push("difficulty = ?");
    params.push(difficulty);
  }

  const whereSql = `WHERE ${where.join(" AND ")}`;

  let orderSql = "ORDER BY attempts_count DESC, id ASC";
  if (sort === "a-z" || sort === "A-Z") {
    orderSql = "ORDER BY title ASC";
  } else if (sort === "duration" || sort === "Duration") {
    orderSql = "ORDER BY duration_minutes ASC";
  }

  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM mock_tests ${whereSql}`,
    params
  );
  const total = countRows[0].total;

  const rows = await db.query(
    `SELECT * FROM mock_tests ${whereSql} ${orderSql} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: rows.map(formatMockTest),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

const getMockTestById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isNumeric = /^\d+$/.test(id);

  const rows = await db.query(
    `SELECT * FROM mock_tests WHERE ${isNumeric ? "id = ?" : "slug = ?"} AND status = 'published' LIMIT 1`,
    [isNumeric ? Number(id) : id]
  );

  if (rows.length === 0) {
    throw new AppError("Mock test not found.", 404);
  }

  const test = rows[0];
  const questions = await db.query(
    "SELECT id, mock_test_id, question_text, options, marks, negative_marks, sort_order FROM mock_test_questions WHERE mock_test_id = ? ORDER BY sort_order ASC, id ASC",
    [test.id]
  );

  res.json({
    success: true,
    data: {
      ...formatMockTest(test),
      questionsList: questions.map((q) => formatQuestion(q, false)),
    },
  });
});

const submitMockTest = asyncHandler(async (req, res) => {
  const testId = Number(req.params.id);
  if (!Number.isInteger(testId) || testId <= 0) {
    throw new AppError("Invalid mock test ID.", 400);
  }

  const { answers = {}, timeTakenSeconds = 0 } = req.body || {};

  const testRows = await db.query(
    "SELECT * FROM mock_tests WHERE id = ? AND status = 'published' LIMIT 1",
    [testId]
  );
  if (testRows.length === 0) {
    throw new AppError("Mock test not found.", 404);
  }

  const test = testRows[0];
  const questions = await db.query(
    "SELECT * FROM mock_test_questions WHERE mock_test_id = ? ORDER BY sort_order ASC, id ASC",
    [testId]
  );

  if (questions.length === 0) {
    throw new AppError("No questions configured for this mock test yet.", 400);
  }

  let score = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  const breakdown = questions.map((q) => {
    const submittedRaw =
      answers[q.id] !== undefined ? answers[q.id] : answers[String(q.id)];
    const selectedIndex =
      submittedRaw === undefined || submittedRaw === null || submittedRaw === ""
        ? null
        : Number(submittedRaw);

    const marks = Number(q.marks);
    const negativeMarks = Number(q.negative_marks);
    let isCorrect = false;

    if (selectedIndex === null || Number.isNaN(selectedIndex)) {
      unansweredCount += 1;
    } else if (selectedIndex === q.correct_option_index) {
      isCorrect = true;
      correctCount += 1;
      score += marks;
    } else {
      wrongCount += 1;
      score -= negativeMarks;
    }

    return {
      questionId: q.id,
      selectedIndex,
      correctOptionIndex: q.correct_option_index,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const roundedScore = Number(score.toFixed(2));

  const attemptId = await db.withTransaction(async (conn) => {
    const [insertRes] = await conn.query(
      `INSERT INTO mock_test_attempts
        (mock_test_id, user_id, score, total_marks, correct_count, wrong_count, unanswered_count, time_taken_seconds, answers)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        testId,
        req.user.id,
        roundedScore,
        test.total_marks,
        correctCount,
        wrongCount,
        unansweredCount,
        Math.max(0, Number.parseInt(timeTakenSeconds, 10) || 0),
        JSON.stringify(answers),
      ]
    );
    await conn.query(
      "UPDATE mock_tests SET attempts_count = attempts_count + 1 WHERE id = ?",
      [testId]
    );
    return insertRes.insertId;
  });

  res.status(201).json({
    success: true,
    message: "Mock test submitted successfully.",
    data: {
      attemptId,
      mockTestId: testId,
      score: roundedScore,
      totalMarks: test.total_marks,
      correctCount,
      wrongCount,
      unansweredCount,
      breakdown,
    },
  });
});

const getMyAttempts = asyncHandler(async (req, res) => {
  const rows = await db.query(
    `SELECT a.*, m.title AS mock_test_title, m.exam_category, m.subject
     FROM mock_test_attempts a
     INNER JOIN mock_tests m ON m.id = a.mock_test_id
     WHERE a.user_id = ?
     ORDER BY a.submitted_at DESC`,
    [req.user.id]
  );

  res.json({
    success: true,
    data: rows.map((row) => ({
      id: row.id,
      mockTestId: row.mock_test_id,
      mockTestTitle: row.mock_test_title,
      examCategory: row.exam_category,
      subject: row.subject,
      score: Number(row.score),
      totalMarks: row.total_marks,
      correctCount: row.correct_count,
      wrongCount: row.wrong_count,
      unansweredCount: row.unanswered_count,
      timeTakenSeconds: row.time_taken_seconds,
      answers: parseJsonSafe(row.answers, {}),
      submittedAt: row.submitted_at,
    })),
  });
});

module.exports = {
  formatMockTest,
  formatQuestion,
  listMockTests,
  getMockTestById,
  submitMockTest,
  getMyAttempts,
};
