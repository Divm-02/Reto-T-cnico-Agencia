import { Router } from "express";
import { z } from "zod";
import { validate } from "../middlewares/validate";
import { login } from "../controllers/auth.controller";

const router = Router();

router.post(
  "/login",
  validate(z.object({ email: z.string().email(), password: z.string().min(1) })),
  login
);

export default router;