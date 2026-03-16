import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dashboardRouter from "./dashboard";
import lookupsRouter from "./lookups";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/dashboard", dashboardRouter);
router.use(lookupsRouter);
router.use(authRouter);

export default router;
