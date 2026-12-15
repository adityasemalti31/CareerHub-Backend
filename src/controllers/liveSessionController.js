const db = require("../config/db");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { parsePagination } = require("../utils/helpers");

function formatLiveSession(row) {
  return {
    id: row.id,
    institutionId: row.institution_id,
    institutionName: row.institution_name || "CareerHub Academy",
    videoClassId: row.video_class_id,
    title: row.title,
    subject: row.subject,
    category: row.category,
    hostName: row.host_name,
    description: row.description || "",
    scheduledAt: row.scheduled_at,
    durationMinutes: row.duration_minutes,
    meetingUrl: row.meeting_url,
    meetingRoomCode: row.meeting_room_code,
    status: row.status,
    maxParticipants: row.max_participants,
    participantsCount: Number(row.participants_count || 0),
    createdAt: row.created_at,
  };
}

const listLiveSessions = asyncHandler(async (req, res) => {
  const { category = "", status = "", institutionId = "" } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  const where = ["ls.status != 'cancelled'"];
  const params = [];

  if (category && category !== "All") {
    where.push("ls.category = ?");
    params.push(category);
  }
  if (status) {
    where.push("ls.status = ?");
    params.push(status);
  }
  if (institutionId) {
    where.push("ls.institution_id = ?");
    params.push(Number(institutionId));
  }

  const whereSql = `WHERE ${where.join(" AND ")}`;
  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM live_sessions ls ${whereSql}`,
    params
  );

  const rows = await db.query(
    `SELECT ls.*, i.name AS institution_name,
            (SELECT COUNT(*) FROM live_session_registrations lsr WHERE lsr.live_session_id = ls.id) AS participants_count
     FROM live_sessions ls
     LEFT JOIN institutions i ON i.id = ls.institution_id
     ${whereSql}
     ORDER BY FIELD(ls.status, 'live', 'scheduled', 'ended'), ls.scheduled_at ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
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

const getLiveSessionById = asyncHandler(async (req, res) => {
  const sessionId = Number(req.params.id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    throw new AppError("Invalid live session ID.", 400);
  }

  const rows = await db.query(
    `SELECT ls.*, i.name AS institution_name,
            (SELECT COUNT(*) FROM live_session_registrations lsr WHERE lsr.live_session_id = ls.id) AS participants_count
     FROM live_sessions ls
     LEFT JOIN institutions i ON i.id = ls.institution_id
     WHERE ls.id = ? LIMIT 1`,
    [sessionId]
  );

  if (rows.length === 0) {
    throw new AppError("Live session not found.", 404);
  }

  res.json({
    success: true,
    data: formatLiveSession(rows[0]),
  });
});

const joinLiveSession = asyncHandler(async (req, res) => {
  const sessionId = Number(req.params.id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    throw new AppError("Invalid live session ID.", 400);
  }

  const rows = await db.query(
    "SELECT * FROM live_sessions WHERE id = ? LIMIT 1",
    [sessionId]
  );
  if (rows.length === 0) {
    throw new AppError("Live session not found.", 404);
  }
  const session = rows[0];
  if (session.status === "cancelled" || session.status === "ended") {
    throw new AppError(`This live session has ${session.status}.`, 400);
  }

  await db.query(
    `INSERT INTO live_session_registrations (live_session_id, user_id, joined_at)
     VALUES (?, ?, NOW())
     ON DUPLICATE KEY UPDATE joined_at = NOW()`,
    [sessionId, req.user.id]
  );

  res.json({
    success: true,
    message: "Joined live session successfully.",
    data: {
      sessionId,
      status: session.status,
      meetingUrl: session.meeting_url,
      meetingRoomCode: session.meeting_room_code,
    },
  });
});

module.exports = {
  formatLiveSession,
  listLiveSessions,
  getLiveSessionById,
  joinLiveSession,
};
