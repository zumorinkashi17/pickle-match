const { Venue, Session } = require("../models");
const { Op } = require("sequelize");
const { AppError } = require("../middleware/errorMiddleware");

const createVenue = async (venueData) => {
  const existingVenue = await Venue.findOne({
    where: {
      venue_name: venueData.venue_name,
      city_or_area: venueData.city_or_area,
    },
  });

  if (existingVenue) {
    throw new AppError("A venue with this name already exists in this area", 409);
  }

  const venue = await Venue.create(venueData);
  return venue;
};

const getVenues = async (filters = {}) => {
  const { page = 1, limit = 20, city_or_area, is_active, search } = filters;
  const offset = (page - 1) * limit;

  const where = {};
  if (city_or_area) where.city_or_area = { [Op.iLike]: `%${city_or_area}%` };
  if (is_active !== undefined) where.is_active = is_active === "true";
  if (search) {
    where[Op.or] = [
      { venue_name: { [Op.iLike]: `%${search}%` } },
      { address: { [Op.iLike]: `%${search}%` } },
      { city_or_area: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const { count, rows } = await Venue.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["venue_name", "ASC"]],
  });

  return {
    venues: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

const getVenueById = async (venueId) => {
  const venue = await Venue.findByPk(venueId, {
    include: [
      {
        model: Session,
        as: "sessions",
        where: { status: { [Op.in]: ["published", "full"] } },
        required: false,
        attributes: ["id", "session_title", "session_date", "start_time", "max_players"],
        order: [["session_date", "ASC"]],
        limit: 10,
      },
    ],
  });

  if (!venue) {
    throw new AppError("Venue not found", 404);
  }

  return venue;
};

const updateVenue = async (venueId, updateData) => {
  const venue = await Venue.findByPk(venueId);
  if (!venue) {
    throw new AppError("Venue not found", 404);
  }

  const allowedFields = [
    "venue_name",
    "address",
    "city_or_area",
    "description",
    "contact_information",
    "website_url",
    "is_active",
  ];

  for (const field of allowedFields) {
    if (updateData[field] !== undefined) {
      venue[field] = updateData[field];
    }
  }

  await venue.save();
  return venue;
};

const deleteVenue = async (venueId) => {
  const venue = await Venue.findByPk(venueId);
  if (!venue) {
    throw new AppError("Venue not found", 404);
  }

  const sessionCount = await Session.count({ where: { venue_id: venueId } });
  if (sessionCount > 0) {
    throw new AppError("Cannot delete venue with existing sessions. Deactivate instead.", 400);
  }

  await venue.destroy();
  return { message: "Venue deleted successfully" };
};

const getVenueStats = async () => {
  const total = await Venue.count();
  const active = await Venue.count({ where: { is_active: true } });
  const inactive = total - active;

  const byCity = await Venue.findAll({
    attributes: [
      "city_or_area",
      [require("sequelize").fn("COUNT", require("sequelize").col("id")), "count"],
    ],
    group: ["city_or_area"],
    order: [[require("sequelize").fn("COUNT", require("sequelize").col("id")), "DESC"]],
    limit: 10,
  });

  return {
    total,
    active,
    inactive,
    by_city: byCity,
  };
};

module.exports = {
  createVenue,
  getVenues,
  getVenueById,
  updateVenue,
  deleteVenue,
  getVenueStats,
};