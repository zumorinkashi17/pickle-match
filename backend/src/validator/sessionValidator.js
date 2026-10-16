const { body, query, param } = require("express-validator");

const createSessionValidation = [
  body("session_title")
    .trim()
    .notEmpty()
    .withMessage("Session title is required")
    .isLength({ min: 3, max: 255 })
    .withMessage("Session title must be between 3 and 255 characters"),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Description must be less than 2000 characters"),
  body("session_date")
    .notEmpty()
    .withMessage("Session date is required")
    .isISO8601()
    .withMessage("Invalid date format. Use YYYY-MM-DD")
    .custom((value) => {
      const sessionDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (sessionDate < today) {
        throw new Error("Session date cannot be in the past");
      }
      return true;
    }),
  body("start_time")
    .notEmpty()
    .withMessage("Start time is required")
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("Invalid time format. Use HH:MM (24-hour)"),
  body("end_time")
    .notEmpty()
    .withMessage("End time is required")
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("Invalid time format. Use HH:MM (24-hour)")
    .custom((value, { req }) => {
      if (value <= req.body.start_time) {
        throw new Error("End time must be after start time");
      }
      return true;
    }),
  body("playing_format")
    .notEmpty()
    .withMessage("Playing format is required")
    .isIn(["singles", "doubles"])
    .withMessage("Playing format must be singles or doubles"),
  body("skill_level")
    .notEmpty()
    .withMessage("Skill level is required")
    .isIn(["beginner", "intermediate", "advanced", "expert", "all"])
    .withMessage("Invalid skill level"),
  body("max_players")
    .notEmpty()
    .withMessage("Maximum players is required")
    .isInt({ min: 2, max: 50 })
    .withMessage("Maximum players must be between 2 and 50"),
  body("estimated_cost_per_player")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Estimated cost must be a positive number"),
  body("court_id")
    .notEmpty()
    .withMessage("Court is required")
    .isUUID()
    .withMessage("Invalid court ID"),
  body("payment_qr_image")
    .optional({ values: "falsy" })
    .isString()
    .withMessage("Invalid payment QR image")
    .isLength({ max: 500 })
    .withMessage("Payment QR image path is too long"),
  body("organizer_playing")
    .optional()
    .isBoolean()
    .withMessage("organizer_playing must be a boolean"),
];

const updateSessionValidation = [
  param("id").isUUID().withMessage("Invalid session ID"),
  body("session_title")
    .optional()
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage("Session title must be between 3 and 255 characters"),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Description must be less than 2000 characters"),
  body("session_date")
    .optional()
    .isISO8601()
    .withMessage("Invalid date format. Use YYYY-MM-DD")
    .custom((value) => {
      const sessionDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (sessionDate < today) {
        throw new Error("Session date cannot be in the past");
      }
      return true;
    }),
  body("start_time")
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("Invalid time format. Use HH:MM (24-hour)"),
  body("end_time")
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("Invalid time format. Use HH:MM (24-hour)"),
  body("playing_format")
    .optional()
    .isIn(["singles", "doubles"])
    .withMessage("Playing format must be singles or doubles"),
  body("skill_level")
    .optional()
    .isIn(["beginner", "intermediate", "advanced", "expert", "all"])
    .withMessage("Invalid skill level"),
  body("max_players")
    .optional()
    .isInt({ min: 2, max: 50 })
    .withMessage("Maximum players must be between 2 and 50"),
  body("estimated_cost_per_player")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Estimated cost must be a positive number"),
  body("court_id")
    .optional()
    .isUUID()
    .withMessage("Invalid court ID"),
  body("payment_qr_image")
    .optional({ values: "falsy" })
    .isString()
    .withMessage("Invalid payment QR image")
    .isLength({ max: 500 })
    .withMessage("Payment QR image path is too long"),
];

const sessionQueryValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("Limit must be between 1 and 50"),
  query("skill_level")
    .optional()
    .isIn(["beginner", "intermediate", "advanced", "expert", "all"])
    .withMessage("Invalid skill level"),
  query("playing_format")
    .optional()
    .isIn(["singles", "doubles"])
    .withMessage("Playing format must be singles or doubles"),
  query("status")
    .optional()
    .isIn(["draft", "published", "full", "completed", "cancelled"])
    .withMessage("Invalid status"),
  query("date_from")
    .optional()
    .isISO8601()
    .withMessage("Invalid date format. Use YYYY-MM-DD"),
  query("date_to")
    .optional()
    .isISO8601()
    .withMessage("Invalid date format. Use YYYY-MM-DD"),
  query("has_open_slots")
    .optional()
    .isBoolean()
    .withMessage("has_open_slots must be a boolean"),
  query("sort_by")
    .optional()
    .isIn(["session_date", "start_time", "created_at", "max_players"])
    .withMessage("Invalid sort field"),
  query("sort_order")
    .optional()
    .isIn(["asc", "desc"])
    .withMessage("Sort order must be asc or desc"),
];

const sessionIdValidation = [
  param("id").isUUID().withMessage("Invalid session ID"),
];

module.exports = {
  createSessionValidation,
  updateSessionValidation,
  sessionQueryValidation,
  sessionIdValidation,
};