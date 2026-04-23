import pool from "../config/db.js";

const fixDb = async () => {
  try {
    // 1. enable uuid extension
    await pool.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

    // 2. set default UUID
    await pool.query(`
      ALTER TABLE profiles
      ALTER COLUMN id SET DEFAULT gen_random_uuid();
    `);

    console.log("✅ DB fixed successfully");
    process.exit(0);

  } catch (err) {
    console.error("❌ DB fix failed:", err);
    process.exit(1);
  }
};

fixDb();