import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import {
  listUsers, getUser, createUser, updateUser, deleteUser,
  createUserSchema, updateUserSchema,
} from "../controllers/user.controller";

const router = Router();

// Todo este módulo es solo para admins
router.use(authenticate, authorize("ADMIN"));

router.get("/", listUsers);
router.get("/:id", getUser);
router.post("/", validate(createUserSchema), createUser);
router.patch("/:id", validate(updateUserSchema), updateUser);
router.delete("/:id", deleteUser);

export default router;