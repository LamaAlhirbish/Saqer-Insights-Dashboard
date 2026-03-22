import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";

const router: IRouter = Router();

async function queryTeams(userId?: number): Promise<{ id: number; name: string }[]> {
  if (userId !== undefined) {
    const res = await pool.query(
      `SELECT t.id, t.name
       FROM teams t
       JOIN user_team_access uta ON uta.team_id = t.id AND uta.user_id = $1
       ORDER BY t.name`,
      [userId]
    );
    return res.rows;
  }
  const res = await pool.query(`SELECT id, name FROM teams ORDER BY name`);
  return res.rows;
}

async function querySections(userId?: number): Promise<{ id: number; name: string }[]> {
  if (userId !== undefined) {
    const res = await pool.query(
      `SELECT DISTINCT s.id, s.name
       FROM sections s
       JOIN user_team_access uta ON uta.section_id = s.id AND uta.user_id = $1
       ORDER BY s.name`,
      [userId]
    );
    return res.rows;
  }
  const res = await pool.query(`SELECT id, name FROM sections ORDER BY name`);
  return res.rows;
}

router.get("/filter-options", async (req, res) => {
  try {
    const user = req.user;
    const restrictedUserId = user && !user.isAdmin ? user.id : undefined;

    const [categoriesRes, prioritiesRes, statusesRes, slaRes] = await Promise.all([
      pool.query(`SELECT id, name FROM categories ORDER BY name`),
      pool.query(`SELECT id, name, color FROM priorities ORDER BY level ASC`),
      pool.query(`SELECT id, name FROM email_statuses ORDER BY id`),
      pool.query(`SELECT id, name, color FROM sla_levels ORDER BY id`),
    ]);

    const [teams, sections] = await Promise.all([
      queryTeams(restrictedUserId),
      querySections(restrictedUserId),
    ]);

    res.json({
      categories: categoriesRes.rows,
      priorities: prioritiesRes.rows,
      statuses: statusesRes.rows,
      slaLevels: slaRes.rows,
      teams,
      sections,
    });
  } catch (err) {
    console.error("Error fetching filter options:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
