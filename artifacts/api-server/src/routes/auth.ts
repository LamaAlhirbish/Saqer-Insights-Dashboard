import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { db } from "@workspace/db";
import { users, passwordResetTokens, userTeamAccess, teams } from "@workspace/db/schema";
import { eq, and, gt } from "drizzle-orm";
import { signToken, verifyToken, type AuthUser } from "../middleware/auth";

const router: IRouter = Router();

async function getUserWithTeams(userId: number): Promise<AuthUser | null> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) return null;

  const teamAccess = await db
    .select({
      teamId: userTeamAccess.teamId,
      teamName: teams.name,
      sectionId: userTeamAccess.sectionId,
    })
    .from(userTeamAccess)
    .innerJoin(teams, eq(userTeamAccess.teamId, teams.id))
    .where(eq(userTeamAccess.userId, userId));

  const uniqueSectionIds = [...new Set(teamAccess.map((t) => t.sectionId))];

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName || user.username,
    role: user.role,
    isAdmin: user.isAdmin,
    canManageUsers: user.canManageUsers ?? false,
    authorizedTeamIds: teamAccess.map((t) => t.teamId),
    authorizedTeamNames: teamAccess.map((t) => t.teamName),
    authorizedSectionIds: uniqueSectionIds,
  };
}

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    let [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));

    if (!user) {
      const passwordHash = await bcrypt.hash(password, 12);
      const username = email.split("@")[0];

      const [newUser] = await db.insert(users).values({
        username,
        email: email.toLowerCase(),
        passwordHash,
        fullName: username,
        role: "user",
        isActive: true,
        isAdmin: false,
      }).returning();

      user = newUser;
    } else {
      if (!user.isActive) {
        res.status(401).json({ error: "Invalid email or password" });
        return;
      }

      const validPassword = await bcrypt.compare(password, user.passwordHash);
      if (!validPassword) {
        res.status(401).json({ error: "Invalid email or password" });
        return;
      }
    }

    const authUser = await getUserWithTeams(user.id);
    if (!authUser) {
      res.status(500).json({ error: "Failed to load user data" });
      return;
    }

    const token = signToken(authUser);

    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
      path: "/",
    });

    res.json({
      user: authUser,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie("auth_token", { path: "/" });
  res.json({ success: true });
});

router.get("/me", (req, res) => {
  const token = req.cookies?.auth_token;
  if (!token) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const user = verifyToken(token);
  if (!user) {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  res.json({ user });
});

function createMailTransport() {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ error: "Email is required" });
      return;
    }

    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));

    res.json({ message: "If an account with that email exists, a password reset link has been sent." });

    if (!user) return;

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await db.insert(passwordResetTokens).values({
      userId: user.id,
      token: tokenHash,
      expiresAt,
    });

    const baseUrl = process.env.APP_URL || `https://${process.env.REPLIT_DEV_DOMAIN || "localhost:3000"}`;
    const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

    const transporter = createMailTransport();
    if (transporter) {
      const fromEmail = process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@saqer.ai";
      await transporter.sendMail({
        from: `"Saqer AI" <${fromEmail}>`,
        to: user.email,
        subject: "Password Reset - Saqer AI Dashboard",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;">
            <div style="text-align: center; margin-bottom: 24px;">
              <h1 style="color: #1a1a2e; font-size: 24px; margin: 0;">Saqer AI</h1>
              <p style="color: #666; font-size: 14px; margin-top: 4px;">Password Reset Request</p>
            </div>
            <div style="background: #f8f9fa; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
              <p style="color: #333; margin: 0 0 16px;">Hi ${user.fullName || user.username},</p>
              <p style="color: #333; margin: 0 0 16px;">We received a request to reset your password. Click the button below to set a new password:</p>
              <div style="text-align: center; margin: 24px 0;">
                <a href="${resetUrl}" style="background: #6366f1; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">Reset Password</a>
              </div>
              <p style="color: #666; font-size: 13px; margin: 0;">This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>
            </div>
          </div>
        `,
      });
    } else {
      console.log(`[DEV] Password reset link for ${user.email}: ${resetUrl}`);
    }
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      res.status(400).json({ error: "Token and password are required" });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters" });
      return;
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const [resetToken] = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.token, tokenHash),
          gt(passwordResetTokens.expiresAt, new Date())
        )
      );

    if (!resetToken || resetToken.usedAt) {
      res.status(400).json({ error: "Invalid or expired reset token" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, resetToken.userId));

    await db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, resetToken.id));

    res.json({ message: "Password has been reset successfully" });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
