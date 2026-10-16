const sequelize = require("../config/database");

async function up() {
  try {
    console.log("Adding password reset fields to users table...");
    
    // Check if columns already exist
    const [results] = await sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND column_name IN ('reset_password_token', 'reset_password_expires')
    `);
    
    const existingColumns = results.map(r => r.column_name);
    
    if (!existingColumns.includes('reset_password_token')) {
      await sequelize.query(`
        ALTER TABLE users 
        ADD COLUMN reset_password_token UUID
      `);
      console.log("Added reset_password_token column");
    } else {
      console.log("reset_password_token column already exists");
    }
    
    if (!existingColumns.includes('reset_password_expires')) {
      await sequelize.query(`
        ALTER TABLE users 
        ADD COLUMN reset_password_expires TIMESTAMP WITH TIME ZONE
      `);
      console.log("Added reset_password_expires column");
    } else {
      console.log("reset_password_expires column already exists");
    }
    
    console.log("Migration completed successfully!");
  } catch (error) {
    console.error("Migration failed:", error);
    throw error;
  }
}

async function down() {
  try {
    console.log("Removing password reset fields from users table...");
    await sequelize.query(`
      ALTER TABLE users 
      DROP COLUMN IF EXISTS reset_password_token,
      DROP COLUMN IF EXISTS reset_password_expires
    `);
    console.log("Rollback completed successfully!");
  } catch (error) {
    console.error("Rollback failed:", error);
    throw error;
  }
}

const command = process.argv[2];
if (command === 'up') {
  up().then(() => process.exit(0)).catch(() => process.exit(1));
} else if (command === 'down') {
  down().then(() => process.exit(0)).catch(() => process.exit(1));
} else {
  console.log("Usage: node add_password_reset_fields.js [up|down]");
  process.exit(1);
}