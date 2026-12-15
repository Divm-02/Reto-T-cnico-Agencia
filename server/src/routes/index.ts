import { Router } from "express";
import authRoutes from "./auth.routes";
import userRoutes from "./user.routes";
import agencyRoutes from "./agency.routes";
import carRoutes from "./car.routes";

const router = Router();

router.get("/health", (_req, res) => res.json({ ok: true }));
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/agencies", agencyRoutes);
router.use("/cars", carRoutes);

export default router;