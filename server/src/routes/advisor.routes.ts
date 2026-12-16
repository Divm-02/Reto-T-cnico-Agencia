import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { list, history, confirm, cancel, reschedule, rescheduleSchema, cancelSchema } from "../controllers/advisor.controller";

const router = Router();
router.use(authenticate, authorize("ADVISOR"));

router.get("/", list);
router.get("/:id/history", history);
router.post("/:id/confirm", confirm);
router.post("/:id/reschedule", validate(rescheduleSchema), reschedule);
router.post("/:id/cancel", validate(cancelSchema), cancel);

export default router;