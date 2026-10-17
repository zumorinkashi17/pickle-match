const { User, Session, SessionParticipant, Review } = require("../models");
const { Op } = require("sequelize");
const { AppError } = require("../middleware/errorMiddleware");

const getPublicProfile = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: [
      "id",
      "display_name",
      "profile_image",
      "general_location",
      "skill_level",
      "bio",
      "created_at",
    ],
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  const reviewStats = await Review.findOne({
    where: { reviewed_user_id: userId },
    attributes: [
      [require("sequelize").fn("AVG", require("sequelize").col("rating")), "average_rating"],
      [require("sequelize").fn("COUNT", require("sequelize").col("id")), "total_reviews"],
    ],
    raw: true,
  });

  const organizedSessionsCount = await Session.count({
    where: { organizer_id: userId },
  });

  const recentReviews = await Review.findAll({
    where: { reviewed_user_id: userId },
    attributes: ["id", "rating", "comment", "created_at"],
    include: [
      {
        model: User,
        as: "reviewer",
        attributes: ["id", "display_name", "profile_image"],
      },
    ],
    order: [["created_at", "DESC"]],
    limit: 20,
  });

  return {
    ...user.toJSON(),
    average_rating:
      reviewStats && reviewStats.average_rating != null
        ? parseFloat(reviewStats.average_rating).toFixed(1)
        : null,
    total_reviews: reviewStats ? parseInt(reviewStats.total_reviews) : 0,
    organized_sessions_count: organizedSessionsCount,
    recent_reviews: recentReviews,
  };
};

const getUserActivity = async (userId) => {
  const upcomingSessions = await SessionParticipant.findAll({
    where: { user_id: userId, status: "approved" },
    include: [
      {
        model: Session,
        as: "session",
        where: {
          [Op.or]: [
            { session_date: { [Op.gt]: new Date().toISOString().split("T")[0] } },
            {
              [Op.and]: [
                { session_date: new Date().toISOString().split("T")[0] },
                { end_time: { [Op.gte]: new Date().toTimeString().slice(0, 5) } },
              ],
            },
          ],
          status: { [Op.in]: ["published", "full"] },
        },
      },
    ],
    order: [[{ model: Session, as: "session" }, "session_date", "ASC"]],
    limit: 5,
  });

  const pastSessions = await SessionParticipant.findAll({
    where: { user_id: userId, status: "approved" },
    include: [
      {
        model: Session,
        as: "session",
        where: {
          [Op.or]: [
            { session_date: { [Op.lt]: new Date().toISOString().split("T")[0] } },
            {
              [Op.and]: [
                { session_date: new Date().toISOString().split("T")[0] },
                { end_time: { [Op.lt]: new Date().toTimeString().slice(0, 5) } },
              ],
            },
            { status: "completed" },
            { status: "cancelled" },
          ],
        },
      },
    ],
    order: [[{ model: Session, as: "session" }, "session_date", "DESC"]],
    limit: 10,
  });

  return {
    upcoming: upcomingSessions.map((p) => ({
      ...p.session.toJSON(),
      participation_status: p.status,
    })),
    past: pastSessions.map((p) => ({
      ...p.session.toJSON(),
      participation_status: p.status,
    })),
  };
};

module.exports = {
  getPublicProfile,
  getUserActivity,
};