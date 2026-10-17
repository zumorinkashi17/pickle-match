const { body, param, query } = require("express-validator");

const createReportValidation = [
  body("reported_user_id")
    .notEmpty()
    .withMessage("Reported user ID is required")
    .isUUID()
    .withMessage("Invalid user ID"),
  body("session_id")
    .optional()
    .isUUID()
    .withMessage("Invalid session ID"),
  body("reason")
    .notEmpty()
    .withMessage("Reason is required")
    .isIn([
      "inappropriate_behavior",
      "fake_profile",
      "misleading_session",
      "spam",
      "harassment",
      "venue_mismatch",
      "unsafe_conditions",
      "organizer_no_show",
      "payment_issue",
      "other",
    ])
    .withMessage("Invalid reason"),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Description must be less than 2000 characters"),
];

const reportQueryValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("Limit must be between 1 and 50"),
  query("status")
    .optional()
    .isIn(["pending", "investigating", "resolved", "dismissed"])
    .withMessage("Invalid status"),
];

const reportIdValidation = [
  param("id").isUUID().withMessage("Invalid report ID"),
];

const updateReportValidation = [
  param("id").isUUID().withMessage("Invalid report ID"),
  body("status")
    .notEmpty()
    .withMessage("Status is required")
    .isIn(["pending", "investigating", "resolved", "dismissed"])
    .withMessage("Invalid status"),
  body("resolution_notes")
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Resolution notes must be less than 2000 characters"),
];

module.exports = {
  createReportValidation,
  reportQueryValidation,
  reportIdValidation,
  updateReportValidation,
};