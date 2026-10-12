const {
  createCourt,
  getCourtById,
  getCourts,
  updateCourt,
  deleteCourt,
  getCourtStats,
} = require("../services/pickleballCourtService");
const { AppError } = require("../middleware/errorMiddleware");

const create = async (req, res, next) => {
  try {
    const court = await createCourt(req.body, req.user?.id);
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
      city: req.query.city,
      state: req.query.state,
      zip_code: req.query.zip_code,
      country: req.query.country,
      status: req.query.status || "active",
      min_lat: req.query.min_lat,
      max_lat: req.query.max_lat,
      min_lng: req.query.min_lng,
      max_lng: req.query.max_lng,
      center_lat: req.query.center_lat,
      center_lng: req.query.center_lng,
      radius_miles: req.query.radius_miles,
      surface_type: req.query.surface_type,
      lighting: req.query.lighting,
      indoor: req.query.indoor,
      free_to_play: req.query.free_to_play,
      sort_by: req.query.sort_by,
      sort_order: req.query.sort_order,
    };
    const result = await getCourts(filters);
    res.json({ success: true, ...result });
  } catch (error) { next(error); }
};

const update = async (req, res, next) => {
  try {
    const court = await updateCourt(req.params.id, req.body, req.user.id, req.user.role === "admin");
    res.json({ success: true, message: "Court updated", data: court });
  } catch (error) { next(error); }
};

const remove = async (req, res, next) => {
  try {
    const result = await deleteCourt(req.params.id, req.user.id, req.user.role === "admin");
    res.json({ success: true, ...result });
  } catch (error) { next(error); }
};

const stats = async (req, res, next) => {
  try {
    const stats = await getCourtStats();
    res.json({ success: true, data: stats });
  } catch (error) { next(error); }
};

module.exports = { create, getById, list, update, remove, stats };