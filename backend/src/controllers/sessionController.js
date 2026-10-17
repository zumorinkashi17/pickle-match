const {
  createSession,
  getSessionById,
  getSessions,
  updateSession,
  cancelSession,
  completeSession,
  getUserSessions,
} = require("../services/sessionService");
const { notifySessionCreated, notifySessionUpdated } = require("../services/notificationService");
const { AppError } = require("../middleware/errorMiddleware");

const create = async (req, res, next) => {
  try {
    if (req.user.role === "admin") {
      throw new AppError("Admins cannot create or organize sessions", 403);
    }
    const session = await createSession(req.user.id, req.body);
    await notifySessionCreated(session.id);
    res.status(201).json({
      success: true,
      message: "Session created successfully",
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const session = await getSessionById(req.params.id, req.user?.id);
    res.json({
      success: true,
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

const list = async (req, res, next) => {
  try {
    const result = await getSessions(req.query, req.user?.id);
    res.json({
      success: true,
      data: result.sessions,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const session = await updateSession(req.params.id, req.user.id, req.body);
    const changes = req.body;
    await notifySessionUpdated(req.params.id, changes);
    res.json({
      success: true,
      message: "Session updated successfully",
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

const cancel = async (req, res, next) => {
  try {
    const { cancellation_reason } = req.body;
    const result = await cancelSession(req.params.id, req.user.id, cancellation_reason);
    res.json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

const complete = async (req, res, next) => {
  try {
    const result = await completeSession(req.params.id, req.user.id);
    res.json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

const getMySessions = async (req, res, next) => {
  try {
    const { role } = req.query;
    const sessions = await getUserSessions(req.user.id, role);
    res.json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    next(error);
  }
};

const uploadPaymentQr = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No image file provided",
      });
    }
    res.status(201).json({
      success: true,
      message: "Payment QR uploaded",
      data: { url: `/uploads/${req.file.filename}` },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  create,
  getById,
  list,
  update,
  cancel,
  complete,
  getMySessions,
  uploadPaymentQr,
};