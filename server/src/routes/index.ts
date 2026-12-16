import { Router } from "express";
import { prisma } from "../lib/prisma";
import authRoutes from "./auth.routes";
import userRoutes from "./user.routes";
import agencyRoutes from "./agency.routes";
import vehicleRoutes from "./vehicle.routes";
import appointmentRoutes from "./appointment.routes";
import advisorRoutes from "./advisor.routes";

const router = Router();

router.get("/health", (_req, res) => res.json({ ok: true }));
router.get("/services", async (_req, res) => res.json(await prisma.service.findMany({ orderBy: { id: "asc" } })));
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/agencies", agencyRoutes);
router.use("/vehicles", vehicleRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/advisor/appointments", advisorRoutes);

export default router;