const express = require("express");
const {
  getDashboard,
  listUsers,
  getUser,
  updateRole,
  updateStatus,
  listSessions,
  getSession,
  listReports,
  getParticipation,
} = require("../controllers/adminController");
const {
  userQueryValidation,
  userIdValidation,
  updateUserRoleValidation,
  updateUserStatusValidation,
} = require("../validator/userValidator");
const { authenticate } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.get("/dashboard", authenticate, authorize("admin"), getDashboard);
router.get("/users", authenticate, authorize("admin"), userQueryValidation, validate, listUsers);
router.get("/users/:id", authenticate, authorize("admin"), userIdValidation, validate, getUser);
router.patch("/users/:id/role", authenticate, authorize("admin"), updateUserRoleValidation, validate, updateRole);
router.patch("/users/:id/status", authenticate, authorize("admin"), updateUserStatusValidation, validate, updateStatus);
router.get("/sessions", authenticate, authorize("admin"), listSessions);
router.get("/sessions/:id", authenticate, authorize("admin"), getSession);
router.get("/reports", authenticate, authorize("admin"), listReports);
router.get("/reports/participation", authenticate, authorize("admin"), getParticipation);

module.exports = router;