const express = require("express");
const {
  create,
  list,
  getById,
  update,
  remove,
  getStats,
} = require("../controllers/venueController");
const {
  createVenueValidation,
  updateVenueValidation,
  venueQueryValidation,
  venueIdValidation,
} = require("../validator/venueValidator");
const { authenticate } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.get("/", venueQueryValidation, validate, list);
router.get("/stats", authenticate, authorize("admin"), getStats);
router.get("/:id", venueIdValidation, validate, getById);
router.post("/", authenticate, authorize("admin"), createVenueValidation, validate, create);
router.put("/:id", authenticate, authorize("admin"), updateVenueValidation, validate, update);
router.delete("/:id", authenticate, authorize("admin"), venueIdValidation, validate, remove);

module.exports = router;