import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { createVehicle, listMyVehicles, createVehicleSchema } from "../controllers/vehicle.controller";

const router = Router();
router.use(authenticate, authorize("CLIENT"));

router.get("/", listMyVehicles);
router.post("/", validate(createVehicleSchema), createVehicle);

export default router;