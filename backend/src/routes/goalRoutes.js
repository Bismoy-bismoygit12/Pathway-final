import express from "express";
import {
    getDailyGoals,
    completeGoal,
    getGoalTemplates
} from "../controllers/goalController.js";
import { protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/templates", getGoalTemplates);
router.use(protect, requireVerifiedEmail);
router.get("/", getDailyGoals);
router.post("/complete", completeGoal);

export default router;
