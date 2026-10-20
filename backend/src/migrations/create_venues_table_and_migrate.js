const sequelize = require("../config/database");
const { DataTypes } = require("sequelize");

async function up() {
  const queryInterface = sequelize.getQueryInterface();

  // Drop table if it exists to ensure clean schema
  await queryInterface.dropTable("venues", { ifExists: true }).catch(() => {});

  // Create venues table
  await queryInterface.createTable("venues", {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    state: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    zip_code: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    country: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "USA",
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 8),
      allowNull: false,
    },
    longitude: {
      type: DataTypes.DECIMAL(11, 8),
      allowNull: false,
    },
    court_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: { min: 1 },
    },
    surface_type: {
      type: DataTypes.ENUM("asphalt", "concrete", "acrylic", "modular", "clay", "grass", "indoor_wood", "other"),
      allowNull: true,
    },
    lighting: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    indoor: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    free_to_play: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    membership_required: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    reservation_required: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    hours_open: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    amenities: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    contact_phone: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    contact_email: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    website: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    submitted_by: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "users", key: "id" },
    },
    is_verified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    status: {
      type: DataTypes.ENUM("active", "pending", "closed", "removed"),
      allowNull: false,
      defaultValue: "pending",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "updated_at",
    },
  });

  // Add indexes
  await queryInterface.addIndex("venues", { fields: ["latitude", "longitude"] });
  await queryInterface.addIndex("venues", { fields: ["city", "state"] });
  await queryInterface.addIndex("venues", { fields: ["status"] });
  await queryInterface.addIndex("venues", { fields: ["submitted_by"] });

  // Transfer data from pickleball_courts to venues
  const courts = await sequelize.query(
    `SELECT * FROM pickleball_courts`,
    { type: sequelize.QueryTypes.SELECT }
  );

  if (courts.length > 0) {
    const venueRecords = courts.map(court => ({
      id: court.id,
      name: court.name,
      description: court.description,
      address: court.address,
      city: court.city,
      state: court.state,
      zip_code: court.zip_code,
      country: court.country,
      latitude: court.latitude,
      longitude: court.longitude,
      court_count: court.court_count,
      surface_type: court.surface_type,
      lighting: court.lighting,
      indoor: court.indoor,
      free_to_play: court.free_to_play,
      membership_required: court.membership_required,
      reservation_required: court.reservation_required,
      hours_open: court.hours_open,
      amenities: court.amenities,
      contact_phone: court.contact_phone,
      contact_email: court.contact_email,
      website: court.website,
      submitted_by: court.submitted_by,
      is_verified: court.is_verified,
      status: court.status,
      created_at: court.created_at,
      updated_at: court.updated_at,
    }));

    await queryInterface.bulkInsert("venues", venueRecords, {
      ignoreDuplicates: true,
      validate: false,
    });

    console.log(`Migrated ${courts.length} courts to venues table`);
  } else {
    console.log("No courts found to migrate");
  }
}

async function down() {
  const queryInterface = sequelize.getQueryInterface();
  await queryInterface.dropTable("venues");
}

module.exports = { up, down };