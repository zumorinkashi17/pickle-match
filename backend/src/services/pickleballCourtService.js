const { PickleballCourt } = require("../models");
const { Op } = require("sequelize");
const { AppError } = require("../middleware/errorMiddleware");

const EARTH_RADIUS_MILES = 3959;

const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_MILES * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const createCourt = async (courtData) => {
  const court = await PickleballCourt.create({
    ...courtData,
    status: "pending",
  });
  return court;
};

const getCourtById = async (id) => {
  const court = await PickleballCourt.findByPk(id);
  if (!court) throw new AppError("Court not found", 404);
  return court;
};

const getCourts = async (filters = {}) => {
  const {
    page = 1,
    limit = 20,
    search,
    status,
    min_lat,
    max_lat,
    min_lng,
    max_lng,
    center_lat,
    center_lng,
    radius_miles,
    sort_by = "created_at",
    sort_order = "DESC",
  } = filters;

  const offset = (page - 1) * limit;
  const where = {};
  if (status && status !== "all") where.status = status;

  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { address: { [Op.iLike]: `%${search}%` } },
    ];
  }

  if (min_lat || max_lat) {
    where.latitude = {};
    if (min_lat) where.latitude[Op.gte] = min_lat;
    if (max_lat) where.latitude[Op.lte] = max_lat;
  }
  if (min_lng || max_lng) {
    where.longitude = {};
    if (min_lng) where.longitude[Op.gte] = min_lng;
    if (max_lng) where.longitude[Op.lte] = max_lng;
  }

  const order = [[sort_by, sort_order.toUpperCase()]];

  const { count, rows } = await PickleballCourt.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order,
  });

  let courts = rows;

  if (center_lat && center_lng && radius_miles) {
    courts = rows.filter(court => {
      const dist = haversineDistance(center_lat, center_lng, court.latitude, court.longitude);
      return dist <= radius_miles;
    });
  }

  return {
    courts,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

const updateCourt = async (id, updateData, isAdmin = false) => {
  const court = await PickleballCourt.findByPk(id);
  if (!court) throw new AppError("Court not found", 404);

  const allowedUpdates = ["name", "address", "latitude", "longitude"];

  for (const key of allowedUpdates) {
    if (updateData[key] !== undefined) court[key] = updateData[key];
  }

  if (isAdmin && updateData.status) court.status = updateData.status;

  await court.save();
  return getCourtById(id);
};

const deleteCourt = async (id) => {
  const court = await PickleballCourt.findByPk(id);
  if (!court) throw new AppError("Court not found", 404);

  await court.destroy();
  return { message: "Court deleted successfully" };
};

const getCourtStats = async () => {
  const [total, active, pending, closed] = await Promise.all([
    PickleballCourt.count(),
    PickleballCourt.count({ where: { status: "active" } }),
    PickleballCourt.count({ where: { status: "pending" } }),
    PickleballCourt.count({ where: { status: "closed" } }),
  ]);

  return { total, active, pending, closed };
};

module.exports = {
  createCourt,
  getCourtById,
  getCourts,
  updateCourt,
  deleteCourt,
  getCourtStats,
};
