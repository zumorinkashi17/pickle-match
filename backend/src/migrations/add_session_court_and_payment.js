const sequelize = require("../config/database");

async function up() {
  try {
    console.log("Adding court, payment and session detail fields to sessions table...");

    await sequelize.query(`
      ALTER TABLE sessions
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS playing_format VARCHAR(20),
        ADD COLUMN IF NOT EXISTS skill_level VARCHAR(20),
        ADD COLUMN IF NOT EXISTS estimated_cost_per_player NUMERIC(10, 2),
        ADD COLUMN IF NOT EXISTS cancellation_reason TEXT,
        ADD COLUMN IF NOT EXISTS court_id UUID REFERENCES pickleball_courts(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS payment_qr_image VARCHAR(500);
    `);

    console.log(
      "Session fields added (description, playing_format, skill_level, estimated_cost_per_player, cancellation_reason, court_id, payment_qr_image)."
    );
  } catch (error) {
    console.error("Migration failed:", error);
    throw error;
  }
}

async function down() {
  try {
    console.log("Removing court, payment and session detail fields from sessions table...");

    await sequelize.query(`
      ALTER TABLE sessions
        DROP COLUMN IF EXISTS description,
        DROP COLUMN IF EXISTS playing_format,
        DROP COLUMN IF EXISTS skill_level,
        DROP COLUMN IF EXISTS estimated_cost_per_player,
        DROP COLUMN IF EXISTS cancellation_reason,
        DROP COLUMN IF EXISTS court_id,
        DROP COLUMN IF EXISTS payment_qr_image;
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
  console.log("Usage: node add_session_court_and_payment.js [up|down]");
  process.exit(1);
}
