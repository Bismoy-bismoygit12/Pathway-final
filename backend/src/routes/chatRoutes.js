import express from "express";
import rateLimit from "express-rate-limit";
import { sendChatMessage } from "../controllers/chatController.js";
import { optionalAuth } from "../middleware/authMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    chatMessageSchema
} from "../validation/schemas.js";

const router = express.Router();

const chatLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many messages sent too quickly. Please pause for a moment and try again."
    }
});

router.post("/message", chatLimiter, optionalAuth, validate(chatMessageSchema), sendChatMessage);

export default router;
