import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";

const router: IRouter = Router();

router.get("/teams", async (req, res) => {
  try {
    const user = req.user;
    const isAdmin = !user || user.isAdmin;

    let query: string;
    let params: unknown[] = [];

    if (!isAdmin && user) {
      query = `
        SELECT t.id, t.name, t.mailbox_email AS "mailboxEmail", s.name AS "sectionName", t.section_id AS "sectionId"
        FROM teams t
        JOIN sections s ON t.section_id = s.id
        JOIN user_team_access uta ON uta.team_id = t.id AND uta.user_id = $1
        ORDER BY t.name
      `;
      params = [user.id];
    } else {
      query = `
        SELECT t.id, t.name, t.mailbox_email AS "mailboxEmail", s.name AS "sectionName", t.section_id AS "sectionId"
        FROM teams t
        JOIN sections s ON t.section_id = s.id
        ORDER BY t.name
      `;
    }

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching teams:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/sections", async (req, res) => {
  try {
    const user = req.user;
    const isAdmin = !user || user.isAdmin;

    let query: string;
    let params: unknown[] = [];

    if (!isAdmin && user) {
      query = `
        SELECT DISTINCT s.id, s.name
        FROM sections s
        JOIN user_team_access uta ON uta.section_id = s.id AND uta.user_id = $1
        ORDER BY s.name
      `;
      params = [user.id];
    } else {
      query = `SELECT id, name FROM sections ORDER BY name`;
    }

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching sections:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/filter-options", async (req, res) => {
  try {
    const user = req.user;
    const isAdmin = !user || user.isAdmin;

    const baseQueries = [
      pool.query(`SELECT id, name FROM categories ORDER BY name`),
      pool.query(
        `SELECT id, name, color FROM priorities ORDER BY level DESC`
      ),
      pool.query(`SELECT id, name FROM email_statuses ORDER BY id`),
      pool.query(`SELECT id, name, color FROM sla_levels ORDER BY id`),
    ];

    const [categoriesRes, prioritiesRes, statusesRes, slaRes] =
      await Promise.all(baseQueries);

    let teamsRes;
    if (!isAdmin && user) {
      teamsRes = await pool.query(
        `
        SELECT t.id, t.name
        FROM teams t
        JOIN user_team_access uta ON uta.team_id = t.id AND uta.user_id = $1
        ORDER BY t.name
        `,
        [user.id]
      );
    } else {
      teamsRes = await pool.query(`SELECT id, name FROM teams ORDER BY name`);
    }

    let sectionsRes;
    if (!isAdmin && user) {
      sectionsRes = await pool.query(
        `SELECT DISTINCT s.id, s.name
         FROM sections s
         JOIN user_team_access uta ON uta.section_id = s.id AND uta.user_id = $1
         ORDER BY s.name`,
        [user.id]
      );
    } else {
      sectionsRes = await pool.query(`SELECT id, name FROM sections ORDER BY name`);
    }

    const response: Record<string, unknown> = {
      categories: categoriesRes.rows,
      priorities: prioritiesRes.rows,
      statuses: statusesRes.rows,
      slaLevels: slaRes.rows,
      teams: teamsRes.rows,
      sections: sectionsRes.rows,
    };

    res.json(response);
  } catch (err) {
    console.error("Error fetching filter options:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
