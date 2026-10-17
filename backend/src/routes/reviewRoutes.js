const express = require("express");
const {
  create,
  getBySession,
  getByUser,
  getStats,
} = require("../controllers/reviewController");
const {
  createReviewValidation,
  reviewQueryValidation,
  userReviewQueryValidation,
} = require("../validator/reviewValidator");
const { authenticate } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.post("/sessions/:sessionId/reviews", authenticate, createReviewValidation, validate, create);
router.get("/sessions/:sessionId/reviews", reviewQueryValidation, validate, getBySession);
router.get("/users/:id/reviews", userReviewQueryValidation, validate, getByUser);
router.get("/users/:id/review-stats", getStats);

module.exports = router;