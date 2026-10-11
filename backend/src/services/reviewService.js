const { Review, Session, SessionParticipant, User } = require("../models");
const { Op } = require("sequelize");
const { AppError } = require("../middleware/errorMiddleware");

const createReview = async (sessionId, reviewerId, reviewData) => {
  const session = await Session.findByPk(sessionId);
  if (!session) {
    throw new AppError("Session not found", 404);
  }

  if (session.status !== "completed") {
    throw new AppError("Can only review completed sessions", 400);
  }

  const reviewerParticipation = await SessionParticipant.findOne({
    where: { session_id: sessionId, user_id: reviewerId, status: "approved" },
  });

  if (!reviewerParticipation) {
    throw new AppError("You must have participated in this session to leave a review", 403);
  }

  const reviewedUser = await User.findByPk(reviewData.reviewed_user_id);
  if (!reviewedUser) {
    throw new AppError("Reviewed user not found", 404);
  }

  if (reviewedUser.id === reviewerId) {
    throw new AppError("You cannot review yourself", 400);
  }

  const reviewedParticipation = await SessionParticipant.findOne({
    where: { session_id: sessionId, user_id: reviewData.reviewed_user_id, status: "approved" },
  });

  if (!reviewedParticipation) {
    throw new AppError("The reviewed user did not participate in this session", 400);
  }

  const existingReview = await Review.findOne({
    where: {
      session_id: sessionId,
      reviewer_id: reviewerId,
      reviewed_user_id: reviewData.reviewed_user_id,
    },
  });

  if (existingReview) {
    throw new AppError("You have already reviewed this user for this session", 409);
  }

  const review = await Review.create({
    session_id: sessionId,
    reviewer_id: reviewerId,
    reviewed_user_id: reviewData.reviewed_user_id,
    rating: reviewData.rating,
    comment: reviewData.comment,
  });

  return review;
};

const getSessionReviews = async (sessionId, filters = {}) => {
  const { page = 1, limit = 20 } = filters;
  const offset = (page - 1) * limit;

  const session = await Session.findByPk(sessionId);
  if (!session) {
    throw new AppError("Session not found", 404);
  }

  const { count, rows } = await Review.findAndCountAll({
    where: { session_id: sessionId },
    include: [
      {
        model: User,
        as: "reviewer",
        attributes: ["id", "display_name", "profile_image"],
      },
      {
        model: User,
        as: "reviewedUser",
        attributes: ["id", "display_name", "profile_image"],
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["created_at", "DESC"]],
  });

  return {
    reviews: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

const getUserReviews = async (userId, filters = {}) => {
  const { page = 1, limit = 20 } = filters;
  const offset = (page - 1) * limit;

  const { count, rows } = await Review.findAndCountAll({
    where: { reviewed_user_id: userId },
    include: [
      {
        model: User,
        as: "reviewer",
        attributes: ["id", "display_name", "profile_image"],
      },
      {
        model: Session,
        as: "session",
        attributes: ["id", "session_title", "session_date"],
        include: [
          {
            model: Venue,
            as: "venue",
            attributes: ["venue_name", "city_or_area"],
          },
        ],
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["created_at", "DESC"]],
  });

  const avgRating = await Review.findOne({
    where: { reviewed_user_id: userId },
    attributes: [
      [require("sequelize").fn("AVG", require("sequelize").col("rating")), "average_rating"],
      [require("sequelize").fn("COUNT", require("sequelize").col("id")), "total_reviews"],
    ],
    raw: true,
  });

  return {
    reviews: rows,
    average_rating: avgRating ? parseFloat(avgRating.average_rating).toFixed(1) : null,
    total_reviews: avgRating ? parseInt(avgRating.total_reviews) : 0,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

const getReviewStats = async (userId) => {
  const reviews = await Review.findAll({
    where: { reviewed_user_id: userId },
    attributes: ["rating"],
  });

  if (reviews.length === 0) {
    return {
      average_rating: null,
      total_reviews: 0,
      rating_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    };
  }

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;

  reviews.forEach((r) => {
    distribution[r.rating]++;
    sum += r.rating;
  });

  return {
    average_rating: (sum / reviews.length).toFixed(1),
    total_reviews: reviews.length,
    rating_distribution: distribution,
  };
};

module.exports = {
  createReview,
  getSessionReviews,
  getUserReviews,
  getReviewStats,
};