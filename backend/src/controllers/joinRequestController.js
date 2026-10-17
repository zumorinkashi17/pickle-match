const {
  requestToJoin,
  getJoinRequests,
  approveRequest,
  rejectRequest,
  attachPaymentProof,
  cancelRequest,
  getUserParticipationRequests,
  getUserUpcomingSessions,
  getUserPastSessions,
} = require("../services/joinRequestService");
const { AppError } = require("../middleware/errorMiddleware");

const createJoinRequest = async (req, res, next) => {
  try {
    if (req.user.role === "admin") {
      throw new AppError("Admins cannot join sessions", 403);
    }
    const participation = await requestToJoin(req.params.sessionId, req.user.id);
    res.status(201).json({
      success: true,
      message: "Join request submitted successfully",
      data: participation,
    });
  } catch (error) {
    next(error);
  }
};

const listJoinRequests = async (req, res, next) => {
  try {
    const requests = await getJoinRequests(req.params.sessionId, req.user.id);
    res.json({
      success: true,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

const approve = async (req, res, next) => {
  try {
    const request = await approveRequest(req.params.id, req.user.id);
    res.json({
      success: true,
      message: "Join request approved",
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

const reject = async (req, res, next) => {
  try {
    const request = await rejectRequest(req.params.id, req.user.id);
    res.json({
      success: true,
      message: "Join request rejected",
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

const uploadProof = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No image file provided",
      });
    }
    const proofUrl = `/uploads/${req.file.filename}`;
    const request = await attachPaymentProof(req.params.id, req.user.id, proofUrl);
    res.status(201).json({
      success: true,
      message: "Proof of payment uploaded",
      data: {
        id: request.id,
        payment_proof_image: request.payment_proof_image,
      },
    });
  } catch (error) {
    next(error);
  }
};

const cancel = async (req, res, next) => {
  try {
    const request = await cancelRequest(req.params.id, req.user.id);
    res.json({
      success: true,
      message: "Join request cancelled",
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

const getMyRequests = async (req, res, next) => {
  try {
    const requests = await getUserParticipationRequests(req.user.id);
    res.json({
      success: true,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

const getUpcoming = async (req, res, next) => {
  try {
    const sessions = await getUserUpcomingSessions(req.user.id);
    res.json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    next(error);
  }
};

const getPast = async (req, res, next) => {
  try {
    const sessions = await getUserPastSessions(req.user.id);
    res.json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createJoinRequest,
  listJoinRequests,
  approve,
  reject,
  uploadProof,
  cancel,
  getMyRequests,
  getUpcoming,
  getPast,
};