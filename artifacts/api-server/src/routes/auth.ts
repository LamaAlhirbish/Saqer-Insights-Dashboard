import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/auth/me", (_req, res) => {
  res.status(401).json({ error: "Not authenticated" });
});

router.post("/auth/forgot-password", (req, res) => {
  res.json({ message: "If the email exists, a reset link has been sent." });
});

router.post("/auth/reset-password", (req, res) => {
  res.json({ message: "Password has been reset successfully." });
});

export default router;
