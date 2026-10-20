const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const PickleballCourt = sequelize.define(
  "PickleballCourt",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 8),
      allowNull: false,
    },
    longitude: {
      type: DataTypes.DECIMAL(11, 8),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("active", "pending", "closed", "removed"),
      allowNull: false,
      defaultValue: "active",
    },
  },
  {
    tableName: "pickleball_courts",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    indexes: [
      { fields: ["latitude", "longitude"] },
    ],
  }
);

module.exports = PickleballCourt;