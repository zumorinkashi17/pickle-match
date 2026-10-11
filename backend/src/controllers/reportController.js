const {
  createReport,
  getReports,
  getReportById,
  updateReport,
  getUserReports,
} = require("../services/reportService");

const create = async (req, res, next) => {
  try {
    const report = await createReport(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: "Report submitted successfully",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

const list = async (req, res, next) => {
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

const getById = async (req, res, next) => {
  try {
    const report = await getReportById(req.params.id);
    res.json({
      success: true,
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const report = await updateReport(req.params.id, req.user.id, req.body);
    res.json({
      success: true,
      message: "Report updated successfully",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

const getMyReports = async (req, res, next) => {
  try {
    const reports = await getUserReports(req.user.id);
    res.json({
      success: true,
      data: reports,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  create,
  list,
  getById,
  update,
  getMyReports,
};