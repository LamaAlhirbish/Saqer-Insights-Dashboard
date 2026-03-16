import { createViews } from "@workspace/db/views";
import { pool } from "@workspace/db";

export async function ensureViews() {
  try {
    await createViews();
    console.log("Database views ensured.");
  } catch (err) {
    console.error("Warning: Failed to ensure database views:", err);
  }

  try {
    await pool.query(`
      ALTER TABLE email_records ADD COLUMN IF NOT EXISTS sla_notified_at TIMESTAMPTZ DEFAULT NULL
    `);
  } catch (err) {
    console.error("Warning: Failed to add sla_notified_at column:", err);
  }

  try {
    await pool.query(`SELECT setval('users_id_seq', COALESCE((SELECT MAX(id) FROM users), 1))`);
  } catch (err) {
    console.error("Warning: Failed to sync users_id_seq:", err);
  }

  try {
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE`);
  } catch (err) {
    console.error("Warning: Failed to add is_admin column:", err);
  }
}
