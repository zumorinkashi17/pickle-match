const { param, query } = require("express-validator");

const notificationQueryValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("Limit must be between 1 and 50"),
  query("is_read")
    .optional()
    .isBoolean()
    .withMessage("is_read must be a boolean"),
];

const notificationIdValidation = [
  param("id").isUUID().withMessage("Invalid notification ID"),
];

module.exports = {
  notificationQueryValidation,
  notificationIdValidation,
};