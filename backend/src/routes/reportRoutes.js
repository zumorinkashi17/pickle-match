const express = require("express");
const {
  create,
  list,
  getById,
  update,
  getMyReports,
} = require("../controllers/reportController");
const {
  createReportValidation,
  reportQueryValidation,
  reportIdValidation,
  updateReportValidation,
} = require("../validator/reportValidator");
const { authenticate } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.post("/", authenticate, createReportValidation, validate, create);
router.get("/my-reports", authenticate, reportQueryValidation, validate, getMyReports);

router.get("/", authenticate, authorize("admin"), reportQueryValidation, validate, list);
router.get("/:id", authenticate, authorize("admin"), reportIdValidation, validate, getById);
router.patch("/:id", authenticate, authorize("admin"), updateReportValidation, validate, update);

module.exports = router;