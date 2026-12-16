import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { create, listMine, createAppointmentSchema } from "../controllers/appointment.controller";

const router = Router();

router.post("/", authenticate, authorize("CLIENT"), validate(createAppointmentSchema), create);
router.get("/mine", authenticate, authorize("CLIENT"), listMine);

export default router;