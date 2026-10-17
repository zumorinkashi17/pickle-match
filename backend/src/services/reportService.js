const { Report, User, Session, SessionParticipant } = require("../models");
const { Op } = require("sequelize");
const { AppError } = require("../middleware/errorMiddleware");
const { notifyAdmins } = require("./notificationService");

const createReport = async (reporterId, reportData) => {
  const reportedUser = await User.findByPk(reportData.reported_user_id);
  if (!reportedUser) {
    throw new AppError("Reported user not found", 404);
  }

  if (reportedUser.id === reporterId) {
    throw new AppError("You cannot report yourself", 400);
  }

  if (reportData.session_id) {
    const session = await Session.findByPk(reportData.session_id);
    if (!session) {
      throw new AppError("Session not found", 404);
    }

    const isReportingOrganizer = session.organizer_id === reportData.reported_user_id;

    if (!isReportingOrganizer) {
      const reporterParticipation = await SessionParticipant.findOne({
        where: { session_id: reportData.session_id, user_id: reporterId },
      });

      if (!reporterParticipation) {
        throw new AppError("You must be a participant in the session to report it", 403);
      }
    }
  }

  const existingReport = await Report.findOne({
    where: {
      reporter_id: reporterId,
      reported_user_id: reportData.reported_user_id,
      session_id: reportData.session_id || null,
      status: { [Op.in]: ["pending", "investigating"] },
    },
  });

  if (existingReport) {
    throw new AppError("You already have a pending report for this user/session", 409);
  }

  const report = await Report.create({
    reporter_id: reporterId,
    reported_user_id: reportData.reported_user_id,
    session_id: reportData.session_id || null,
    reason: reportData.reason,
    description: reportData.description,
    status: "pending",
  });

  try {
    const reporter = await User.findByPk(reporterId, {
      attributes: ["id", "display_name"],
    });

    await notifyAdmins(
      "User Reported",
      `${reporter?.display_name || "A player"} reported ${reportedUser.display_name} - ${report.reason}`,
      reportData.session_id || null
    );
  } catch (notificationError) {
    console.error("Failed to notify admins of report:", notificationError);
  }

  return report;
};

const getReports = async (filters = {}) => {
  const { page = 1, limit = 20, status } = filters;
  const offset = (page - 1) * limit;

  const where = {};
  if (status) where.status = status;

  const { count, rows } = await Report.findAndCountAll({
    where,
    include: [
      {
        model: User,
        as: "reporter",
        attributes: ["id", "display_name", "email", "profile_image"],
      },
      {
        model: User,
        as: "reportedUser",
        attributes: ["id", "display_name", "email", "profile_image", "is_active"],
      },
      {
        model: Session,
        as: "session",
        attributes: ["id", "session_title", "session_date", "organizer_id"],
        required: false,
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["created_at", "DESC"]],
  });

  return {
    reports: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

const getReportById = async (reportId) => {
  const report = await Report.findByPk(reportId, {
    include: [
      {
        model: User,
        as: "reporter",
        attributes: ["id", "display_name", "email", "profile_image"],
      },
      {
        model: User,
        as: "reportedUser",
        attributes: ["id", "display_name", "email", "profile_image", "is_active"],
      },
      {
        model: Session,
        as: "session",
        attributes: ["id", "session_title", "session_date", "organizer_id"],
        required: false,
      },
    ],
  });

  if (!report) {
    throw new AppError("Report not found", 404);
  }

  return report;
};

const updateReport = async (reportId, adminId, updateData) => {
  const report = await Report.findByPk(reportId);
  if (!report) {
    throw new AppError("Report not found", 404);
  }

  if (updateData.status) {
    report.status = updateData.status;
    report.reviewed_by = adminId;
    report.reviewed_at = new Date();
  }

  if (updateData.resolution_notes !== undefined) {
    report.resolution_notes = updateData.resolution_notes;
  }

  await report.save();
  return getReportById(reportId);
};

const getUserReports = async (userId) => {
  const reports = await Report.findAll({
    where: { reporter_id: userId },
    include: [
      {
        model: User,
        as: "reportedUser",
        attributes: ["id", "display_name", "profile_image"],
      },
      {
        model: Session,
        as: "session",
        attributes: ["id", "session_title", "session_date"],
        required: false,
      },
    ],
    order: [["created_at", "DESC"]],
  });

  return reports;
};

module.exports = {
  createReport,
  getReports,
  getReportById,
  updateReport,
  getUserReports,
};