const { User, Session, SessionParticipant, PickleballCourt } = require("../models");
const { Op } = require("sequelize");

const FEATURED_COURT_LIMIT = 8;

const getPublicStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalSessions,
      upcomingSessions,
      completedSessions,
      totalCourts,
      activeCourts,
    ] = await Promise.all([
      User.count({ where: { is_active: true, role: "player" } }),
      Session.count(),
      Session.count({
        where: {
          session_date: { [Op.gte]: new Date().toISOString().split("T")[0] },
          status: "published",
        },
      }),
      Session.count({ where: { status: "completed" } }),
      PickleballCourt.count(),
      PickleballCourt.count({ where: { status: "active" } }),
    ]);

    const sessionsThisWeek = await Session.count({
      where: {
        session_date: {
          [Op.between]: [
            new Date().toISOString().split("T")[0],
            new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          ],
        },
        status: "published",
      },
    });

    const recentSessions = await Session.findAll({
      where: { status: "published" },
      limit: 4,
      order: [["session_date", "ASC"], ["start_time", "ASC"]],
      include: [
        {
          model: User,
          as: "organizer",
          attributes: ["id", "display_name"],
        },
      ],
    });

    const featuredCourts = await PickleballCourt.findAll({
      where: { status: "active" },
      limit: FEATURED_COURT_LIMIT,
      order: [["created_at", "DESC"]],
      attributes: ["id", "name", "address", "city", "state", "latitude", "longitude", "surface_type", "indoor", "lighting"],
    });

    res.json({
      success: true,
      data: {
        overview: {
          total_players: totalUsers,
          total_sessions: totalSessions,
          upcoming_sessions: upcomingSessions,
          completed_sessions: completedSessions,
          sessions_this_week: sessionsThisWeek,
          total_venues: totalCourts,
          active_venues: activeCourts,
        },
        featured_sessions: recentSessions,
        featured_courts: featuredCourts,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicStats,
};