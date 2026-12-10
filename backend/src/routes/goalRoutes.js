import express from "express";
import {
    getDailyGoals,
    completeGoal,
    getGoalTemplates
} from "../controllers/goalController.js";
import { protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    completeGoalSchema
} from "../validation/schemas.js";

const router = express.Router();

router.get("/templates", getGoalTemplates);
router.use(protect, requireVerifiedEmail);
router.get("/", getDailyGoals);
router.post("/complete", validate(completeGoalSchema), completeGoal);

export default router;
