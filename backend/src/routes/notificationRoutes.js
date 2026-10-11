const express = require("express");
const {
  list,
  read,
  readAll,
  getCount,
} = require("../controllers/notificationController");
const {
  notificationQueryValidation,
  notificationIdValidation,
} = require("../validator/notificationValidator");
const { authenticate } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.get("/", authenticate, notificationQueryValidation, validate, list);
router.get("/unread-count", authenticate, getCount);
router.patch("/:id/read", authenticate, notificationIdValidation, validate, read);
router.patch("/read-all", authenticate, readAll);

module.exports = router;