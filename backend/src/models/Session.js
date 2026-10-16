const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Session = sequelize.define(
  "Session",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    organizer_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "users",
        key: "id",
      },
    },
    session_title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    session_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    start_time: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    end_time: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    playing_format: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    skill_level: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    max_players: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 2,
        max: 50,
      },
    },
    estimated_cost_per_player: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    court_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "pickleball_courts",
        key: "id",
      },
    },
    payment_qr_image: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    cancellation_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("draft", "published", "full", "completed", "cancelled"),
      allowNull: false,
      defaultValue: "draft",
    },
  },
  {
    tableName: "sessions",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

module.exports = Session;