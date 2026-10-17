const sequelize = require("../config/database");

async function up() {
  try {
    console.log("Adding related_session_id to notifications table...");

    await sequelize.query(`
      ALTER TABLE notifications
        ADD COLUMN IF NOT EXISTS related_session_id UUID REFERENCES sessions(id) ON DELETE SET NULL;
    `);

    console.log("related_session_id added to notifications.");
  } catch (error) {
    console.error("Migration failed:", error);
    throw error;
  }
}

async function down() {
  try {
    console.log("Removing related_session_id from notifications table...");

    await sequelize.query(`
      ALTER TABLE notifications
        DROP COLUMN IF EXISTS related_session_id;
    `);

    console.log("Rollback completed successfully!");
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
  console.log("Usage: node add_related_session_id_to_notifications.js [up|down]");
  process.exit(1);
}
