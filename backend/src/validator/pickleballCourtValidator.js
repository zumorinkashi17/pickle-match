const { body, query, param } = require("express-validator");

const createCourtValidation = [
  body("name").trim().notEmpty().withMessage("Court name is required").isLength({ max: 255 }),
  body("address").trim().notEmpty().withMessage("Address is required").isLength({ max: 500 }),
  body("latitude").notEmpty().withMessage("Latitude is required").isFloat({ min: -90, max: 90 }).withMessage("Invalid latitude"),
  body("longitude").notEmpty().withMessage("Longitude is required").isFloat({ min: -180, max: 180 }).withMessage("Invalid longitude"),
];

const updateCourtValidation = [
  param("id").isUUID().withMessage("Invalid court ID"),
  body("name").optional().trim().isLength({ min: 1, max: 255 }),
  body("address").optional().trim().isLength({ max: 500 }),
  body("latitude").optional().isFloat({ min: -90, max: 90 }),
  body("longitude").optional().isFloat({ min: -180, max: 180 }),
  body("status").optional().isIn(["active", "pending", "closed", "removed"]),
];

const courtQueryValidation = [
  query("page").optional().isInt({ min: 1 }),
  query("limit").optional().isInt({ min: 1, max: 200 }),
  query("search").optional().trim().isLength({ max: 100 }),
  query("status").optional().isIn(["active", "pending", "closed", "removed", "all"]),
  query("min_lat").optional().isFloat({ min: -90, max: 90 }),
  query("max_lat").optional().isFloat({ min: -90, max: 90 }),
  query("min_lng").optional().isFloat({ min: -180, max: 180 }),
  query("max_lng").optional().isFloat({ min: -180, max: 180 }),
  query("center_lat").optional().isFloat({ min: -90, max: 90 }),
  query("center_lng").optional().isFloat({ min: -180, max: 180 }),
  query("radius_miles").optional().isFloat({ min: 0.1, max: 500 }),
  query("sort_by").optional().isIn(["name", "created_at", "updated_at"]),
  query("sort_order").optional().isIn(["ASC", "DESC"]),
];

const courtIdValidation = [param("id").isUUID().withMessage("Invalid court ID")];

module.exports = { createCourtValidation, updateCourtValidation, courtQueryValidation, courtIdValidation };
