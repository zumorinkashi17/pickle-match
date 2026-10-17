const express = require("express");
const {
  createJoinRequest,
  listJoinRequests,
  approve,
  reject,
  uploadProof,
  cancel,
  getMyRequests,
  getUpcoming,
  getPast,
} = require("../controllers/joinRequestController");
const {
  joinRequestValidation,
  approveRejectValidation,
  cancelRequestValidation,
} = require("../validator/joinRequestValidator");
const { authenticate } = require("../middleware/authMiddleware");
const { authorizeOrganizerOrAdmin } = require("../middleware/roleMiddleware");
const { uploadPaymentProof } = require("../middleware/uploadMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.post("/sessions/:sessionId/join-requests", authenticate, joinRequestValidation, validate, createJoinRequest);
router.get("/sessions/:sessionId/join-requests", authenticate, authorizeOrganizerOrAdmin, joinRequestValidation, validate, listJoinRequests);
router.patch("/join-requests/:id/approve", authenticate, authorizeOrganizerOrAdmin, approveRejectValidation, validate, approve);
router.patch("/join-requests/:id/reject", authenticate, authorizeOrganizerOrAdmin, approveRejectValidation, validate, reject);
router.post("/join-requests/:id/proof", authenticate, uploadPaymentProof, uploadProof);
router.patch("/join-requests/:id/cancel", authenticate, cancelRequestValidation, validate, cancel);

router.get("/my-requests", authenticate, getMyRequests);
router.get("/my-sessions/upcoming", authenticate, getUpcoming);
router.get("/my-sessions/past", authenticate, getPast);

module.exports = router;