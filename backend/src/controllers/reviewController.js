const {
  createReview,
  getSessionReviews,
  getUserReviews,
  getReviewStats,
} = require("../services/reviewService");

const create = async (req, res, next) => {
  try {
    const review = await createReview(req.params.sessionId, req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

const getBySession = async (req, res, next) => {
  try {
    const result = await getSessionReviews(req.params.sessionId, req.query);
    res.json({
      success: true,
      data: result.reviews,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getByUser = async (req, res, next) => {
  try {
    const result = await getUserReviews(req.params.id, req.query);
    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getStats = async (req, res, next) => {
  try {
    const stats = await getReviewStats(req.params.id);
    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  create,
  getBySession,
  getByUser,
  getStats,
};