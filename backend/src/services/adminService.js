const { User, Session, SessionParticipant, Venue, Report, Review } = require("../models");
const { Op } = require("sequelize");
const { AppError } = require("../middleware/errorMiddleware");

const getDashboardStats = async () => {
  const [
    totalUsers,
    activeUsers,
    totalSessions,
    upcomingSessions,
    completedSessions,
    cancelledSessions,
    totalParticipationRequests,
    openSessions,
    pendingReports,
    totalVenues,
    activeVenues,
  ] = await Promise.all([
    User.count(),
    User.count({ where: { is_active: true } }),
    Session.count(),
    Session.count({
      where: {
        session_date: { [Op.gte]: new Date().toISOString().split("T")[0] },
        status: { [Op.in]: ["published", "full"] },
      },
    }),
    Session.count({ where: { status: "completed" } }),
    Session.count({ where: { status: "cancelled" } }),
    SessionParticipant.count(),
    Session.count({ where: { status: "published" } }),
    Report.count({ where: { status: "pending" } }),
    Venue.count(),
    Venue.count({ where: { is_active: true } }),
  ]);

  const sessionsByStatus = await Session.findAll({
    attributes: [
      "status",
      [require("sequelize").fn("COUNT", require("sequelize").col("id")), "count"],
    ],
    group: ["status"],
  });

  const usersByRole = await User.findAll({
    attributes: [
      "role",
      [require("sequelize").fn("COUNT", require("sequelize").col("id")), "count"],
    ],
    group: ["role"],
  });

  const recentSessions = await Session.findAll({
    limit: 10,
    order: [["created_at", "DESC"]],
    include: [
      {
        model: User,
        as: "organizer",
        attributes: ["id", "display_name"],
      },
      {
        model: Venue,
        as: "venue",
        attributes: ["venue_name", "city_or_area"],
      },
    ],
  });

  const recentUsers = await User.findAll({
    limit: 10,
    order: [["created_at", "DESC"]],
    attributes: ["id", "display_name", "email", "role", "is_active", "created_at"],
  });

  return {
    overview: {
      total_users: totalUsers,
      active_users: activeUsers,
      total_sessions: totalSessions,
      upcoming_sessions: upcomingSessions,
      completed_sessions: completedSessions,
      cancelled_sessions: cancelledSessions,
      total_participation_requests: totalParticipationRequests,
      open_sessions: openSessions,
      pending_reports: pendingReports,
      total_venues: totalVenues,
      active_venues: activeVenues,
    },
    sessions_by_status: sessionsByStatus.map((s) => ({
      status: s.status,
      count: parseInt(s.dataValues.count),
    })),
    users_by_role: usersByRole.map((u) => ({
      role: u.role,
      count: parseInt(u.dataValues.count),
    })),
    recent_sessions: recentSessions,
    recent_users: recentUsers,
  };
};

const getUsers = async (filters = {}) => {
  const { page = 1, limit = 20, role, is_active, search } = filters;
  const offset = (page - 1) * limit;

  const where = {};
  if (role) where.role = role;
  if (is_active !== undefined) where.is_active = is_active === "true";
  if (search) {
    where[Op.or] = [
      { display_name: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const { count, rows } = await User.findAndCountAll({
    where,
    attributes: { exclude: ["password_hash"] },
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["created_at", "DESC"]],
  });

  return {
    users: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

const getUserById = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: { exclude: ["password_hash"] },
    include: [
      {
        model: Session,
        as: "organizedSessions",
        attributes: ["id", "session_title", "session_date", "status"],
        limit: 5,
        order: [["created_at", "DESC"]],
      },
      {
        model: SessionParticipant,
        as: "sessionParticipations",
        where: { status: "approved" },
        required: false,
        include: [
          {
            model: Session,
            as: "session",
            attributes: ["id", "session_title", "session_date", "status"],
          },
        ],
        limit: 5,
      },
    ],
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

const updateUserRole = async (userId, role) => {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  user.role = role;
  await user.save();

  return user;
};

const updateUserStatus = async (userId, isActive) => {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  user.is_active = isActive;
  await user.save();

  return user;
};

const getSessions = async (filters = {}) => {
  const { page = 1, limit = 20, status, organizer_id } = filters;
  const offset = (page - 1) * limit;

  const where = {};
  if (status) where.status = status;
  if (organizer_id) where.organizer_id = organizer_id;

  const { count, rows } = await Session.findAndCountAll({
    where,
    include: [
      {
        model: User,
        as: "organizer",
        attributes: ["id", "display_name", "email"],
      },
      {
        model: Venue,
        as: "venue",
        attributes: ["id", "venue_name", "city_or_area"],
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["created_at", "DESC"]],
  });

  return {
    sessions: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

const getReports = async (filters = {}) => {
  const { page = 1, limit = 20, status } = filters;
  const offset = (page - 1) * limit;

  const where = {};
  if (status) where.status = status;

  const { count, rows } = await Report.findAndCountAll({
    where,
    include: [
      {
        model: User,
        as: "reporter",
        attributes: ["id", "display_name", "email"],
      },
      {
        model: User,
        as: "reportedUser",
        attributes: ["id", "display_name", "email", "is_active"],
      },
      {
        model: Session,
        as: "session",
        attributes: ["id", "session_title", "session_date"],
        required: false,
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["created_at", "DESC"]],
  });

  return {
    reports: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

const getParticipationReport = async (filters = {}) => {
  const { date_from, date_to, status } = filters;

  const where = {};
  if (date_from || date_to) {
    where.session_date = {};
    if (date_from) where.session_date[Op.gte] = date_from;
    if (date_to) where.session_date[Op.lte] = date_to;
  }
  if (status) where.status = status;

  const sessions = await Session.findAll({
    where,
    attributes: [
      "id",
      "session_title",
      "session_date",
      "start_time",
      "max_players",
      "status",
      "organizer_id",
    ],
    include: [
      {
        model: User,
        as: "organizer",
        attributes: ["id", "display_name"],
      },
      {
        model: SessionParticipant,
        as: "participants",
        attributes: ["id", "status", "user_id"],
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "display_name"],
          },
        ],
      },
    ],
    order: [["session_date", "DESC"]],
  });

  return sessions.map((session) => {
    const confirmed = session.participants.filter((p) => p.status === "approved").length;
    const pending = session.participants.filter((p) => p.status === "pending").length;
    const rejected = session.participants.filter((p) => p.status === "rejected").length;

    return {
      ...session.toJSON(),
      confirmed_count: confirmed,
      pending_count: pending,
      rejected_count: rejected,
      open_slots: session.max_players - confirmed,
    };
  });
};

module.exports = {
  getDashboardStats,
  getUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
  getSessions,
  getReports,
  getParticipationReport,
};