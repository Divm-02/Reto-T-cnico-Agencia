import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import {
  listAgencies, getAgency, getMyAgency, createAgency, updateAgency, deleteAgency,
  createAgencySchema, updateAgencySchema,
} from "../controllers/agency.controller";

const router = Router();

router.get("/", listAgencies);
router.get("/me", authenticate, authorize("AGENCY"), getMyAgency); // antes de "/:id"
router.get("/:id", getAgency);
router.post("/", authenticate, authorize("ADMIN"), validate(createAgencySchema), createAgency);
router.patch("/:id", authenticate, authorize("ADMIN", "AGENCY"), validate(updateAgencySchema), updateAgency);
router.delete("/:id", authenticate, authorize("ADMIN"), deleteAgency);

export default router;