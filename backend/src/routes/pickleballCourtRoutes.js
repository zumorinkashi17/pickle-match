const express = require("express");
const { create, getById, list, update, remove, stats } = require("../controllers/pickleballCourtController");
const { createCourtValidation, updateCourtValidation, courtQueryValidation, courtIdValidation } = require("../validator/pickleballCourtValidator");
const { authenticate, optionalAuth } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.get("/stats", authenticate, authorize("admin"), stats);
router.get("/", optionalAuth, courtQueryValidation, validate, list);
router.get("/:id", optionalAuth, courtIdValidation, validate, getById);
router.post("/", authenticate, createCourtValidation, validate, create);
router.put("/:id", authenticate, updateCourtValidation, validate, update);
router.delete("/:id", authenticate, courtIdValidation, validate, remove);

module.exports = router;