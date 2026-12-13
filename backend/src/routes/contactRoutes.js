import express from "express";
import rateLimit from "express-rate-limit";
import { submitContactMessage } from "../controllers/contactController.js";
import { validate } from "../validation/validate.js";
import { contactMessageSchema } from "../validation/schemas.js";

const router = express.Router();

// A real visitor sends a handful of messages at most; this stops spam floods.
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many messages sent. Please try again in a few minutes." }
});

router.post("/", contactLimiter, validate(contactMessageSchema), submitContactMessage);

export default router;
