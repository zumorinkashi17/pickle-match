const { User, Session, SessionParticipant, Venue } = require("../models");
const { Op } = require("sequelize");

const getPublicStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalSessions,
      upcomingSessions,
      completedSessions,
      totalVenues,
      activeVenues,
    ] = await Promise.all([
      User.count({ where: { is_active: true, role: "player" } }),
      Session.count(),
      Session.count({
        where: {
          session_date: { [Op.gte]: new Date().toISOString().split("T")[0] },
          status: { [Op.in]: ["published", "full"] },
        },
      }),
      Session.count({ where: { status: "completed" } }),
      Venue.count(),
      Venue.count({ where: { is_active: true } }),
    ]);

    const sessionsThisWeek = await Session.count({
      where: {
        session_date: {
          [Op.between]: [
            new Date().toISOString().split("T")[0],
            new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          ],
        },
        status: { [Op.in]: ["published", "full"] },
      },
    });

    const recentSessions = await Session.findAll({
      where: { status: { [Op.in]: ["published", "full"] } },
      limit: 4,
      order: [["session_date", "ASC"], ["start_time", "ASC"]],
      include: [
        {
          model: User,
          as: "organizer",
          attributes: ["id", "display_name"],
        },
        {
          model: Venue,
          as: "venue",
          attributes: ["id", "venue_name", "city_or_area"],
        },
      ],
    });

    const recentVenues = await Venue.findAll({
      where: { is_active: true },
      limit: 4,
      order: [["created_at", "DESC"]],
      attributes: ["id", "venue_name", "city_or_area", "address", "description"],
    });

    res.json({
      success: true,
      data: {
        overview: {
          total_players: totalUsers,
          total_sessions: totalSessions,
          upcoming_sessions: upcomingSessions,
          completed_sessions: completedSessions,
          total_venues: totalVenues,
          active_venues: activeVenues,
          sessions_this_week: sessionsThisWeek,
        },
        featured_sessions: recentSessions,
        featured_venues: recentVenues,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicStats,
};