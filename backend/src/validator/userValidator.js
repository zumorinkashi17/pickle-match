const { param, query, body } = require("express-validator");

const userIdValidation = [
  param("id").isUUID().withMessage("Invalid user ID"),
];

const userQueryValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("Limit must be between 1 and 50"),
  query("role")
    .optional()
    .isIn(["player", "organizer", "admin"])
    .withMessage("Invalid role"),
  query("is_active")
    .optional()
    .isBoolean()
    .withMessage("is_active must be a boolean"),
  query("search")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Search term must be less than 100 characters"),
];

const updateUserRoleValidation = [
  param("id").isUUID().withMessage("Invalid user ID"),
  body("role")
    .notEmpty()
    .withMessage("Role is required")
    .isIn(["player", "organizer", "admin"])
    .withMessage("Invalid role"),
];

const updateUserStatusValidation = [
  param("id").isUUID().withMessage("Invalid user ID"),
  body("is_active")
    .notEmpty()
    .withMessage("is_active is required")
    .isBoolean()
    .withMessage("is_active must be a boolean"),
];

module.exports = {
  userIdValidation,
  userQueryValidation,
  updateUserRoleValidation,
  updateUserStatusValidation,
};