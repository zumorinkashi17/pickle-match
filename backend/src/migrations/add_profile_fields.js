const sequelize = require("../config/database");

async function up() {
  try {
    console.log("Adding profile fields to users table...");

    await sequelize.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS general_location VARCHAR(100),
        ADD COLUMN IF NOT EXISTS bio TEXT,
        ADD COLUMN IF NOT EXISTS preferred_playing_times VARCHAR(20)[];
    `);

    console.log("Profile fields added (general_location, bio, preferred_playing_times).");
  } catch (error) {
    console.error("Migration failed:", error);
    throw error;
  }
}

async function down() {
  try {
    console.log("Removing profile fields from users table...");

    await sequelize.query(`
      ALTER TABLE users
        DROP COLUMN IF EXISTS general_location,
        DROP COLUMN IF EXISTS bio,
        DROP COLUMN IF EXISTS preferred_playing_times;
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
  console.log("Usage: node add_profile_fields.js [up|down]");
  process.exit(1);
}
