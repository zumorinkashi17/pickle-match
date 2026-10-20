const {
  createCourt,
  getCourtById,
  getCourts,
  updateCourt,
  deleteCourt,
  getCourtStats,
} = require("../services/pickleballCourtService");

const create = async (req, res, next) => {
  try {
    const court = await createCourt(req.body);
    res.status(201).json({ success: true, message: "Court submitted for review", data: court });
  } catch (error) { next(error); }
};

const getById = async (req, res, next) => {
  try {
    const court = await getCourtById(req.params.id);
    res.json({ success: true, data: court });
  } catch (error) { next(error); }
};

const list = async (req, res, next) => {
  try {
    const filters = {
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search,
      status: req.query.status,
      min_lat: req.query.min_lat,
      max_lat: req.query.max_lat,
      min_lng: req.query.min_lng,
      max_lng: req.query.max_lng,
      center_lat: req.query.center_lat,
      center_lng: req.query.center_lng,
      radius_miles: req.query.radius_miles,
      sort_by: req.query.sort_by,
      sort_order: req.query.sort_order,
    };
    const result = await getCourts(filters);
    res.json({ success: true, ...result });
  } catch (error) { next(error); }
};

const update = async (req, res, next) => {
  try {
    const court = await updateCourt(req.params.id, req.body, req.user.role === "admin");
    res.json({ success: true, message: "Court updated", data: court });
  } catch (error) { next(error); }
};

const remove = async (req, res, next) => {
  try {
    const result = await deleteCourt(req.params.id);
    res.json({ success: true, ...result });
  } catch (error) { next(error); }
};

const stats = async (req, res, next) => {
  try {
    const courtStats = await getCourtStats();
    res.json({ success: true, data: courtStats });
  } catch (error) { next(error); }
};

module.exports = { create, getById, list, update, remove, stats };
