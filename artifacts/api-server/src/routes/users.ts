import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { pool } from "@workspace/db";
import { authMiddleware, type AuthUser } from "../middleware/auth";

const router: IRouter = Router();

function requireUserManager(req: any, res: any, next: any) {
  const user: AuthUser | undefined = req.user;
  if (!user || (!user.isAdmin && !user.canManageUsers)) {
    res.status(403).json({ error: "Insufficient permissions" });
    return;
  }
  next();
}

router.use(authMiddleware, requireUserManager);

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        u.id,
        u.username,
        u.email,
        u.full_name AS "fullName",
        u.role,
        u.is_admin AS "isAdmin",
        u.can_manage_users AS "canManageUsers",
        u.is_active AS "isActive",
        u.created_at AS "createdAt",
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT('teamId', t.id, 'teamName', t.name)
            ORDER BY t.name
          ) FILTER (WHERE t.id IS NOT NULL),
          '[]'
        ) AS teams
      FROM users u
      LEFT JOIN user_team_access uta ON uta.user_id = u.id
      LEFT JOIN teams t ON t.id = uta.team_id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("Error listing users:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { username, email, password, fullName, role, isAdmin, canManageUsers, teamIds } = req.body;

    if (!email || !password || !fullName) {
      res.status(400).json({ error: "Email, password, and full name are required" });
      return;
    }

    const existingEmail = await pool.query(`SELECT id FROM users WHERE email = $1`, [email.toLowerCase()]);
    if (existingEmail.rows.length > 0) {
      res.status(409).json({ error: "A user with this email already exists" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const generatedUsername = username?.trim() || email.split("@")[0];

    const userResult = await pool.query(`
      INSERT INTO users (username, email, password_hash, full_name, role, is_admin, can_manage_users, is_active)
      VALUES ($1, $2, $3, $4, $5, $6, $7, true)
      RETURNING id, email, full_name AS "fullName", role, is_admin AS "isAdmin", can_manage_users AS "canManageUsers", is_active AS "isActive", created_at AS "createdAt"
    `, [
      generatedUsername,
      email.toLowerCase(),
      passwordHash,
      fullName.trim(),
      role || "user",
      isAdmin === true,
      canManageUsers === true,
    ]);

    const newUser = userResult.rows[0];

    if (Array.isArray(teamIds) && teamIds.length > 0) {
      for (const teamId of teamIds) {
        const teamRes = await pool.query(`SELECT section_id FROM teams WHERE id = $1`, [teamId]);
        if (teamRes.rows.length > 0) {
          const sectionId = teamRes.rows[0].section_id;
          await pool.query(`
            INSERT INTO user_team_access (user_id, team_id, section_id)
            VALUES ($1, $2, $3)
            ON CONFLICT DO NOTHING
          `, [newUser.id, teamId, sectionId]);
        }
      }
    }

    const teamsResult = await pool.query(`
      SELECT t.id AS "teamId", t.name AS "teamName"
      FROM user_team_access uta
      JOIN teams t ON t.id = uta.team_id
      WHERE uta.user_id = $1
    `, [newUser.id]);

    res.status(201).json({ ...newUser, teams: teamsResult.rows });
  } catch (err) {
    console.error("Error creating user:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    if (isNaN(userId)) {
      res.status(400).json({ error: "Invalid user ID" });
      return;
    }

    const { fullName, role, isAdmin, canManageUsers, isActive, password, teamIds } = req.body;

    const existing = await pool.query(`SELECT id FROM users WHERE id = $1`, [userId]);
    if (existing.rows.length === 0) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const setParts: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (fullName !== undefined) { setParts.push(`full_name = $${idx++}`); values.push(fullName.trim()); }
    if (role !== undefined) { setParts.push(`role = $${idx++}`); values.push(role); }
    if (isAdmin !== undefined) { setParts.push(`is_admin = $${idx++}`); values.push(isAdmin === true); }
    if (canManageUsers !== undefined) { setParts.push(`can_manage_users = $${idx++}`); values.push(canManageUsers === true); }
    if (isActive !== undefined) { setParts.push(`is_active = $${idx++}`); values.push(isActive === true); }
    if (password) {
      const hash = await bcrypt.hash(password, 12);
      setParts.push(`password_hash = $${idx++}`);
      values.push(hash);
    }
    setParts.push(`updated_at = now()`);

    values.push(userId);
    const userResult = await pool.query(`
      UPDATE users SET ${setParts.join(", ")}
      WHERE id = $${idx}
      RETURNING id, email, full_name AS "fullName", role, is_admin AS "isAdmin", can_manage_users AS "canManageUsers", is_active AS "isActive"
    `, values);

    if (Array.isArray(teamIds)) {
      await pool.query(`DELETE FROM user_team_access WHERE user_id = $1`, [userId]);
      for (const teamId of teamIds) {
        const teamRes = await pool.query(`SELECT section_id FROM teams WHERE id = $1`, [teamId]);
        if (teamRes.rows.length > 0) {
          await pool.query(`
            INSERT INTO user_team_access (user_id, team_id, section_id)
            VALUES ($1, $2, $3)
            ON CONFLICT DO NOTHING
          `, [userId, teamId, teamRes.rows[0].section_id]);
        }
      }
    }

    const teamsResult = await pool.query(`
      SELECT t.id AS "teamId", t.name AS "teamName"
      FROM user_team_access uta
      JOIN teams t ON t.id = uta.team_id
      WHERE uta.user_id = $1
    `, [userId]);

    res.json({ ...userResult.rows[0], teams: teamsResult.rows });
  } catch (err) {
    console.error("Error updating user:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const requestingUser: AuthUser = req.user!;

    if (userId === requestingUser.id) {
      res.status(400).json({ error: "You cannot deactivate your own account" });
      return;
    }

    await pool.query(`UPDATE users SET is_active = false, updated_at = now() WHERE id = $1`, [userId]);
    res.json({ success: true });
  } catch (err) {
    console.error("Error deactivating user:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
