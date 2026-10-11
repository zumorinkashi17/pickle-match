const express = require("express");
const {
  create,
  getById,
  list,
  update,
  cancel,
  complete,
  getMySessions,
} = require("../controllers/sessionController");
const {
  createSessionValidation,
  updateSessionValidation,
  sessionQueryValidation,
  sessionIdValidation,
} = require("../validator/sessionValidator");
const { authenticate, optionalAuth } = require("../middleware/authMiddleware");
const { authorizeOrganizerOrAdmin } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.get("/", optionalAuth, sessionQueryValidation, validate, list);
router.get("/my-sessions", authenticate, getMySessions);
router.get("/:id", optionalAuth, sessionIdValidation, validate, getById);
router.post("/", authenticate, createSessionValidation, validate, create);
router.put("/:id", authenticate, authorizeOrganizerOrAdmin, updateSessionValidation, validate, update);
router.patch("/:id/cancel", authenticate, authorizeOrganizerOrAdmin, sessionIdValidation, validate, cancel);
router.patch("/:id/complete", authenticate, authorizeOrganizerOrAdmin, sessionIdValidation, validate, complete);

module.exports = router;