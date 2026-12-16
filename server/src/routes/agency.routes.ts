import { Router } from "express";
import { listAgencies, getAgency, getAvailability } from "../controllers/agency.controller";

const router = Router();

router.get("/", listAgencies);
router.get("/:id", getAgency);
router.get("/:id/availability", getAvailability);

export default router;