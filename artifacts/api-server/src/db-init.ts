import { createViews } from "@workspace/db/views";

export async function ensureViews() {
  try {
    await createViews();
    console.log("Database views ensured.");
  } catch (err) {
    console.error("Warning: Failed to ensure database views:", err);
  }
}
