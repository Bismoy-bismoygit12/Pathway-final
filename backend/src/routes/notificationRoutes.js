import express from "express";
import {
    getMyNotifications,
    markNotificationRead,
    markAllNotificationsRead
} from "../controllers/notificationController.js";
import { protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, requireVerifiedEmail);
router.get("/", getMyNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.patch("/:id/read", markNotificationRead);

export default router;
