import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import {
  listCars, getCar, createCar, updateCar, deleteCar,
  createCarSchema, updateCarSchema,
} from "../controllers/car.controller";

const router = Router();

router.get("/", listCars);
router.get("/:id", getCar);
router.post("/", authenticate, authorize("ADMIN", "AGENCY"), validate(createCarSchema), createCar);
router.patch("/:id", authenticate, authorize("ADMIN", "AGENCY"), validate(updateCarSchema), updateCar);
router.delete("/:id", authenticate, authorize("ADMIN", "AGENCY"), deleteCar);

export default router;