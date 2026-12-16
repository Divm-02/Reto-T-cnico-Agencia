import { Router } from "express";
import { z } from "zod";
import { validate } from "../middlewares/validate";
import { login, register } from "../controllers/auth.controller";

const router = Router();

router.post(
  "/login",
  validate(z.object({ email: z.email(), password: z.string().min(1) })),
  login
);

router.post(
  "/register",
  validate(z.object({
    name: z.string().min(2),
    email: z.email(),
    password: z.string().min(8),
    phone: z.string().optional(),
  })),
  register
);

export default router;