const sequelize = require("../config/database");

async function up() {
  try {
    console.log("Adding 'cancelled' value to enum_session_participants_status...");

    await sequelize.query(`
      ALTER TYPE enum_session_participants_status ADD VALUE IF NOT EXISTS 'cancelled';
    `);

    console.log("'cancelled' value added to session participant status enum.");
  } catch (error) {
    console.error("Migration failed:", error);
    throw error;
  }
}

async function down() {
  try {
    console.log(
      "PostgreSQL does not support removing a value from an enum type. No rollback action taken."
    );
  } catch (error) {
    console.error("Rollback failed:", error);
    throw error;
  }
}

const command = process.argv[2];
if (command === "up") {
  up().then(() => process.exit(0)).catch(() => process.exit(1));
} else if (command === "down") {
  down().then(() => process.exit(0)).catch(() => process.exit(1));
} else {
  console.log("Usage: node add_cancelled_participant_status.js [up|down]");
  process.exit(1);
}
