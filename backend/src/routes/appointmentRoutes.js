import express from "express";
import {
    createAppointment,
    getMyAppointments,
    updateAppointmentStatus
} from "../controllers/appointmentController.js";
import { authorize, protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, requireVerifiedEmail);

router.post("/", authorize("patient"), createAppointment);
router.get("/my", authorize("patient", "doctor"), getMyAppointments);
router.patch("/:id/status", authorize("patient", "doctor"), updateAppointmentStatus);

export default router;
