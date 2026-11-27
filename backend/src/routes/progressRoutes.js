import express from "express";
import { createCheckin, getMyProgress } from "../controllers/progressController.js";
import { authorize, protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("patient"), requireVerifiedEmail);

router.get("/", getMyProgress);
router.post("/checkins", createCheckin);

export default router;
