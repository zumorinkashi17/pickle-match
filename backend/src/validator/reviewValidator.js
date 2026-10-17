const { body, param, query } = require("express-validator");

const createReviewValidation = [
  param("sessionId").isUUID().withMessage("Invalid session ID"),
  body("reviewed_user_id")
    .notEmpty()
    .withMessage("Reviewed user ID is required")
    .isUUID()
    .withMessage("Invalid user ID"),
  body("rating")
    .notEmpty()
    .withMessage("Rating is required")
    .isInt({ min: 1, max: 5 })
    .withMessage("Rating must be between 1 and 5"),
  body("comment")
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Comment must be less than 2000 characters"),
];

const reviewQueryValidation = [
  param("sessionId").isUUID().withMessage("Invalid session ID"),
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("Limit must be between 1 and 50"),
];

const userReviewQueryValidation = [
  param("id").isUUID().withMessage("Invalid user ID"),
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("Limit must be between 1 and 50"),
];

module.exports = {
  createReviewValidation,
  reviewQueryValidation,
  userReviewQueryValidation,
};