const { PickleballCourt, User } = require("../models");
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

const createCourt = async (courtData, userId = null) => {
  const court = await PickleballCourt.create({
    ...courtData,
    submitted_by: userId,
    status: userId ? "pending" : "pending",
  });
  return court;
};

const getCourtById = async (id) => {
  const court = await PickleballCourt.findByPk(id, {
    include: [
      { model: User, as: "submitter", attributes: ["id", "display_name"] },
    ],
  });
  if (!court) throw new AppError("Court not found", 404);
  return court;
};

const getCourts = async (filters = {}) => {
  const {
    page = 1,
    limit = 20,
    search,
    city,
    state,
    zip_code,
    country,
    status = "active",
    min_lat,
    max_lat,
    min_lng,
    max_lng,
    center_lat,
    center_lng,
    radius_miles,
    surface_type,
    lighting,
    indoor,
    free_to_play,
    sort_by = "created_at",
    sort_order = "DESC",
  } = filters;

  const offset = (page - 1) * limit;
  const where = { status };

  if (country && country !== "all") where.country = country;
  if (city) where.city = { [Op.iLike]: `%${city}%` };
  if (state) where.state = state;
  if (zip_code) where.zip_code = zip_code;
  if (surface_type) where.surface_type = surface_type;
  if (lighting !== undefined) where.lighting = lighting === "true";
  if (indoor !== undefined) where.indoor = indoor === "true";
  if (free_to_play !== undefined) where.free_to_play = free_to_play === "true";

  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { address: { [Op.iLike]: `%${search}%` } },
      { city: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } },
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
    include: [{ model: User, as: "submitter", attributes: ["id", "display_name"] }],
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

const updateCourt = async (id, updateData, userId, isAdmin = false) => {
  const court = await PickleballCourt.findByPk(id);
  if (!court) throw new AppError("Court not found", 404);

  if (!isAdmin && court.submitted_by !== userId) {
    throw new AppError("Not authorized to update this court", 403);
  }

  const allowedUpdates = [
    "name", "description", "address", "city", "state", "zip_code", "country",
    "court_count", "surface_type", "lighting", "indoor", "free_to_play",
    "membership_required", "reservation_required", "hours_open", "amenities",
    "contact_phone", "contact_email", "website",
  ];

  for (const key of allowedUpdates) {
    if (updateData[key] !== undefined) court[key] = updateData[key];
  }

  if (isAdmin && updateData.status) court.status = updateData.status;
  if (isAdmin && updateData.is_verified !== undefined) court.is_verified = updateData.is_verified;

  await court.save();
  return getCourtById(id);
};

const deleteCourt = async (id, userId, isAdmin = false) => {
  const court = await PickleballCourt.findByPk(id);
  if (!court) throw new AppError("Court not found", 404);

  if (!isAdmin && court.submitted_by !== userId) {
    throw new AppError("Not authorized to delete this court", 403);
  }

  await court.destroy();
  return { message: "Court deleted successfully" };
};

const getCourtStats = async () => {
  const [total, active, pending, byState, bySurface] = await Promise.all([
    PickleballCourt.count(),
    PickleballCourt.count({ where: { status: "active" } }),
    PickleballCourt.count({ where: { status: "pending" } }),
    PickleballCourt.findAll({
      attributes: ["state", [require("sequelize").fn("COUNT", require("sequelize").col("id")), "count"]],
      where: { status: "active", country: "USA" },
      group: ["state"],
      order: [[require("sequelize").fn("COUNT", require("sequelize").col("id")), "DESC"]],
      limit: 20,
    }),
    PickleballCourt.findAll({
      attributes: ["surface_type", [require("sequelize").fn("COUNT", require("sequelize").col("id")), "count"]],
      where: { status: "active", surface_type: { [Op.ne]: null } },
      group: ["surface_type"],
    }),
  ]);

  return { total, active, pending, byState, bySurface };
};

module.exports = {
  createCourt,
  getCourtById,
  getCourts,
  updateCourt,
  deleteCourt,
  getCourtStats,
};