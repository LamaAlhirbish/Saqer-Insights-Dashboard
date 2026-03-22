import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dashboardRouter from "./dashboard";
import lookupsRouter from "./lookups";
import authRouter from "./auth";
import usersRouter from "./users";
import { authMiddleware } from "../middleware/auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/dashboard", authMiddleware, dashboardRouter);
router.use(authMiddleware, lookupsRouter);
router.use("/users", usersRouter);

export default router;
