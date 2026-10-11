const express = require("express");
const { getProfile, getActivity } = require("../controllers/userController");
const { userIdValidation } = require("../validator/userValidator");
const { authenticate, optionalAuth } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.get("/:id", optionalAuth, userIdValidation, validate, getProfile);
router.get("/:id/activity", optionalAuth, userIdValidation, validate, getActivity);

module.exports = router;