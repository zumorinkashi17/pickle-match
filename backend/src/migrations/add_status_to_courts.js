const sequelize = require("../config/database");
const { DataTypes } = require("sequelize");

async function up() {
  const queryInterface = sequelize.getQueryInterface();

  // Add status column back
  await queryInterface.addColumn("pickleball_courts", "status", {
    type: DataTypes.ENUM("active", "inactive", "pending", "removed"),
    allowNull: false,
    defaultValue: "active",
  });

  console.log("Added status column to pickleball_courts");
}

async function down() {
  const queryInterface = sequelize.getQueryInterface();
  await queryInterface.removeColumn("pickleball_courts", "status");
  console.log("Removed status column from pickleball_courts");
}

module.exports = { up, down };