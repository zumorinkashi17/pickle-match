const {
  getDashboardStats,
  getUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
  getSessions,
  getSessionById,
  getReports,
  getParticipationReport,
} = require("../services/adminService");
const { AppError } = require("../middleware/errorMiddleware");

const getDashboard = async (req, res, next) => {
  try {
    const stats = await getDashboardStats();
    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

const listUsers = async (req, res, next) => {
  try {
    const result = await getUsers(req.query);
    res.json({
      success: true,
      data: result.users,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getUser = async (req, res, next) => {
  try {
    const user = await getUserById(req.params.id);
    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

const updateRole = async (req, res, next) => {
  try {
    const user = await updateUserRole(req.params.id, req.body.role);
    res.json({
      success: true,
      message: "User role updated successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id && req.body.is_active === false) {
      throw new AppError("You cannot deactivate your own account", 400);
    }

    const user = await updateUserStatus(req.params.id, req.body.is_active);
    res.json({
      success: true,
      message: "User status updated successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

const getSession = async (req, res, next) => {
  try {
    const session = await getSessionById(req.params.id);
    res.json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
};

const listSessions = async (req, res, next) => {
  try {
    const result = await getSessions(req.query);
    res.json({
      success: true,
      data: result.sessions,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const listReports = async (req, res, next) => {
  try {
    const result = await getReports(req.query);
    res.json({
      success: true,
      data: result.reports,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getParticipation = async (req, res, next) => {
  try {
    const report = await getParticipationReport(req.query);
    res.json({
      success: true,
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard,
  listUsers,
  getUser,
  updateRole,
  updateStatus,
  listSessions,
  getSession,
  listReports,
  getParticipation,
};