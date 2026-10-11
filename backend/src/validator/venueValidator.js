const { body, query, param } = require("express-validator");

const createVenueValidation = [
  body("venue_name")
    .trim()
    .notEmpty()
    .withMessage("Venue name is required")
    .isLength({ min: 2, max: 255 })
    .withMessage("Venue name must be between 2 and 255 characters"),
  body("address")
    .trim()
    .notEmpty()
    .withMessage("Address is required")
    .isLength({ max: 500 })
    .withMessage("Address must be less than 500 characters"),
  body("city_or_area")
    .trim()
    .notEmpty()
    .withMessage("City or area is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("City/area must be between 2 and 100 characters"),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Description must be less than 2000 characters"),
  body("contact_information")
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage("Contact information must be less than 255 characters"),
  body("website_url")
    .optional()
    .trim()
    .isURL()
    .withMessage("Invalid URL format"),
];

const updateVenueValidation = [
  param("id").isUUID().withMessage("Invalid venue ID"),
  body("venue_name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage("Venue name must be between 2 and 255 characters"),
  body("address")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Address must be less than 500 characters"),
  body("city_or_area")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("City/area must be between 2 and 100 characters"),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Description must be less than 2000 characters"),
  body("contact_information")
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage("Contact information must be less than 255 characters"),
  body("website_url")
    .optional()
    .trim()
    .isURL()
    .withMessage("Invalid URL format"),
];

const venueQueryValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("Limit must be between 1 and 50"),
  query("city_or_area")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("City/area must be less than 100 characters"),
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

const venueIdValidation = [
  param("id").isUUID().withMessage("Invalid venue ID"),
];

module.exports = {
  createVenueValidation,
  updateVenueValidation,
  venueQueryValidation,
  venueIdValidation,
};