const sequelize = require("../config/database");
const { DataTypes } = require("sequelize");

async function up() {
  const queryInterface = sequelize.getQueryInterface();

  // 1. Drop venues table
  await queryInterface.dropTable("venues", { ifExists: true }).catch(() => {});

  // 2. Remove useless columns from pickleball_courts
  // Keep only: id, name, address, latitude, longitude, created_at, updated_at
  const columnsToRemove = [
    "description",
    "city",
    "state",
    "zip_code",
    "country",
    "court_count",
    "surface_type",
    "lighting",
    "indoor",
    "free_to_play",
    "membership_required",
    "reservation_required",
    "hours_open",
    "amenities",
    "contact_phone",
    "contact_email",
    "website",
    "submitted_by",
    "is_verified",
    "status",
  ];

  for (const column of columnsToRemove) {
    try {
      await queryInterface.removeColumn("pickleball_courts", column);
      console.log(`Removed column: ${column}`);
    } catch (error) {
      console.log(`Column ${column} may not exist, skipping...`);
    }
  }

  // Remove indexes that reference removed columns
  try {
    await queryInterface.removeIndex("pickleball_courts", "pickleball_courts_city_state");
    console.log("Removed index: pickleball_courts_city_state");
  } catch (e) {
    console.log("Index pickleball_courts_city_state may not exist, skipping...");
  }

  try {
    await queryInterface.removeIndex("pickleball_courts", "pickleball_courts_status");
    console.log("Removed index: pickleball_courts_status");
  } catch (e) {
    console.log("Index pickleball_courts_status may not exist, skipping...");
  }

  // Keep only latitude/longitude index
  console.log("Cleanup completed");
}

async function down() {
  // This is a destructive migration, no rollback for column removals
  console.log("Down migration not supported for this destructive migration");
}

module.exports = { up, down };