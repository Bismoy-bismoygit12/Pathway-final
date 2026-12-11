import express from "express";
import rateLimit from "express-rate-limit";
import { createVideoToken } from "../controllers/videoController.js";
import { authorize, protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";

const router = express.Router();

const tokenLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many attempts. Please wait a moment and try again." }
});

router.use(protect, requireVerifiedEmail);

router.post("/token", tokenLimiter, authorize("patient", "doctor"), createVideoToken);

export default router;
