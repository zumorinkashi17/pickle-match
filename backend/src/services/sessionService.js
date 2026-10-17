const { Session, SessionParticipant, User, Notification, PickleballCourt } = require("../models");
const { notifySessionCompleted } = require("./notificationService");
const { Op } = require("sequelize");
const { AppError } = require("../middleware/errorMiddleware");

const courtInclude = { model: PickleballCourt, as: "court" };

const mapVenue = (court) =>
  court
    ? {
        id: court.id,
        venue_name: court.name,
        address: court.address,
        city_or_area: court.city || court.address || "",
      }
    : null;

const createSession = async (organizerId, sessionData) => {
  const { organizer_playing = true, ...data } = sessionData;

  const session = await Session.create({
    ...data,
    organizer_id: organizerId,
    status: "published",
  });

  if (organizer_playing) {
    await SessionParticipant.create({
      session_id: session.id,
      user_id: organizerId,
      status: "approved",
      reviewed_by: organizerId,
    });
  }

  const sessionWithDetails = await getSessionById(session.id);
  return sessionWithDetails;
};

const getSessionById = async (sessionId, userId = null) => {
  const session = await Session.findByPk(sessionId, {
    include: [
      {
        model: User,
        as: "organizer",
        attributes: ["id", "display_name", "profile_image", "skill_level"],
      },
      courtInclude,
      {
        model: SessionParticipant,
        as: "participants",
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "display_name", "profile_image", "skill_level"],
          },
        ],
      },
    ],
  });

  if (!session) {
    throw new AppError("Session not found", 404);
  }

  const confirmedParticipants = session.participants.filter(
    (p) => p.status === "approved"
  );
  const openSlots = session.max_players - confirmedParticipants.length;

  let userParticipation = null;
  if (userId) {
    userParticipation = session.participants.find((p) => p.user_id === userId);
  }

  const sessionJson = session.toJSON();
  const isOrganizer = userId && session.organizer_id === userId;

  if (!isOrganizer) {
    sessionJson.participants = (sessionJson.participants || []).map(
      ({ payment_proof_image, ...participant }) => participant
    );
  }

  return {
    ...sessionJson,
    venue: mapVenue(session.court),
    confirmed_count: confirmedParticipants.length,
    open_slots: openSlots,
    user_participation: userParticipation
      ? {
          id: userParticipation.id,
          status: userParticipation.status,
          requested_at: userParticipation.requested_at,
          payment_proof_image: userParticipation.payment_proof_image,
        }
      : null,
  };
};

const getSessions = async (filters = {}, userId = null) => {
  const {
    page = 1,
    limit = 10,
    skill_level,
    playing_format,
    status,
    date_from,
    date_to,
    has_open_slots,
    sort_by = "session_date",
    sort_order = "asc",
  } = filters;

  const offset = (page - 1) * limit;
  const where = {};

  if (skill_level) where.skill_level = skill_level;
  if (playing_format) where.playing_format = playing_format;
  if (status) {
    where.status = status;
  } else {
    where.status = { [Op.ne]: "completed" };
  }
  if (date_from) where.session_date = { ...where.session_date, [Op.gte]: date_from };
  if (date_to) where.session_date = { ...where.session_date, [Op.lte]: date_to };

  const include = [
    {
      model: User,
      as: "organizer",
      attributes: ["id", "display_name", "profile_image", "skill_level"],
    },
    courtInclude,
    {
      model: SessionParticipant,
      as: "participants",
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "display_name", "profile_image", "skill_level"],
        },
      ],
    },
  ];

  const { count, rows } = await Session.findAndCountAll({
    where,
    include,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [[sort_by, sort_order.toUpperCase()]],
    distinct: true,
  });

  const sessionsWithDetails = rows.map((session) => {
    const confirmedParticipants = session.participants.filter(
      (p) => p.status === "approved"
    );
    const openSlots = session.max_players - confirmedParticipants.length;

    let userParticipation = null;
    if (userId) {
      userParticipation = session.participants.find((p) => p.user_id === userId);
    }

    return {
      ...session.toJSON(),
      venue: mapVenue(session.court),
      confirmed_count: confirmedParticipants.length,
      open_slots: openSlots,
      user_participation: userParticipation
        ? {
            id: userParticipation.id,
            status: userParticipation.status,
            requested_at: userParticipation.requested_at,
            payment_proof_image: userParticipation.payment_proof_image,
          }
        : null,
    };
  });

  let filteredSessions = sessionsWithDetails;
  if (has_open_slots === "true") {
    filteredSessions = sessionsWithDetails.filter(
      (s) => s.status === "published" && s.open_slots > 0
    );
  }

  return {
    sessions: filteredSessions,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

const updateSession = async (sessionId, organizerId, updateData) => {
  const session = await Session.findByPk(sessionId, {
    include: [
      {
        model: SessionParticipant,
        as: "participants",
        where: { status: "approved" },
        required: false,
      },
    ],
  });

  if (!session) {
    throw new AppError("Session not found", 404);
  }

  if (session.organizer_id !== organizerId) {
    throw new AppError("You are not authorized to update this session", 403);
  }

  const confirmedCount = session.participants.length;
  if (updateData.max_players && updateData.max_players < confirmedCount) {
    throw new AppError(
      `Cannot reduce max players below confirmed participants (${confirmedCount})`,
      400
    );
  }

  const allowedUpdates = [
    "session_title",
    "description",
    "session_date",
    "start_time",
    "end_time",
    "playing_format",
    "skill_level",
    "max_players",
    "estimated_cost_per_player",
    "court_id",
    "payment_qr_image",
  ];

  for (const key of allowedUpdates) {
    if (updateData[key] !== undefined) {
      session[key] = updateData[key];
    }
  }

  await session.save();
  return getSessionById(sessionId, organizerId);
};

const cancelSession = async (sessionId, organizerId, cancellationReason) => {
  const session = await Session.findByPk(sessionId, {
    include: [
      {
        model: SessionParticipant,
        as: "participants",
        where: { status: "approved" },
        required: false,
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id"],
          },
        ],
      },
    ],
  });

  if (!session) {
    throw new AppError("Session not found", 404);
  }

  if (session.organizer_id !== organizerId) {
    throw new AppError("You are not authorized to cancel this session", 403);
  }

  if (session.status === "cancelled") {
    throw new AppError("Session is already cancelled", 400);
  }

  if (session.status === "completed") {
    throw new AppError("Cannot cancel a completed session", 400);
  }

  session.status = "cancelled";
  session.cancellation_reason = cancellationReason;
  await session.save();

  for (const participant of session.participants) {
    if (participant.user_id !== organizerId) {
      await Notification.create({
        user_id: participant.user_id,
        title: "Session Cancelled",
        message: `The session "${session.session_title}" scheduled for ${session.session_date} has been cancelled. Reason: ${cancellationReason || "No reason provided"}`,
        related_session_id: sessionId,
      });
    }
  }

  return { message: "Session cancelled successfully" };
};

const completeSession = async (sessionId, organizerId) => {
  const session = await Session.findByPk(sessionId);

  if (!session) {
    throw new AppError("Session not found", 404);
  }

  if (session.organizer_id !== organizerId) {
    throw new AppError("You are not authorized to complete this session", 403);
  }

  if (session.status === "completed") {
    throw new AppError("Session is already completed", 400);
  }

  if (session.status === "cancelled") {
    throw new AppError("Cannot complete a cancelled session", 400);
  }

  session.status = "completed";
  await session.save();

  await notifySessionCompleted(sessionId);

  return { message: "Session marked as completed" };
};

const getUserSessions = async (userId, role = "all") => {
  const where = {};

  if (role === "organizer") {
    where.organizer_id = userId;
  } else if (role === "participant") {
    const participations = await SessionParticipant.findAll({
      where: { user_id: userId, status: "approved" },
      attributes: ["session_id"],
    });
    where.id = { [Op.in]: participations.map((p) => p.session_id) };
  }

  const sessions = await Session.findAll({
    where,
    include: [
      courtInclude,
      {
        model: SessionParticipant,
        as: "participants",
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "display_name", "profile_image", "skill_level"],
          },
        ],
      },
    ],
    order: [["session_date", "asc"], ["start_time", "asc"]],
  });

  return sessions.map((session) => {
    const confirmedParticipants = session.participants.filter(
      (p) => p.status === "approved"
    );
    return {
      ...session.toJSON(),
      venue: mapVenue(session.court),
      confirmed_count: confirmedParticipants.length,
      open_slots: session.max_players - confirmedParticipants.length,
    };
  });
};

module.exports = {
  createSession,
  getSessionById,
  getSessions,
  updateSession,
  cancelSession,
  completeSession,
  getUserSessions,
};