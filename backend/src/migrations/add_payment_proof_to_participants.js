const sequelize = require("../config/database");

async function up() {
  try {
    console.log("Adding payment_proof_image to session_participants table...");

    await sequelize.query(`
      ALTER TABLE session_participants
        ADD COLUMN IF NOT EXISTS payment_proof_image VARCHAR(500);
    `);

    console.log("Payment proof field added to session_participants.");
  } catch (error) {
    console.error("Migration failed:", error);
    throw error;
  }
}

async function down() {
  try {
    console.log("Removing payment_proof_image from session_participants table...");

    await sequelize.query(`
      ALTER TABLE session_participants
        DROP COLUMN IF EXISTS payment_proof_image;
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
  console.log("Usage: node add_payment_proof_to_participants.js [up|down]");
  process.exit(1);
}
