import express from "express";
import {
    createAppointment,
    getMyAppointments,
    updateAppointmentStatus
} from "../controllers/appointmentController.js";
import { authorize, protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    createAppointmentSchema,
    appointmentStatusSchema
} from "../validation/schemas.js";

const router = express.Router();

router.use(protect, requireVerifiedEmail);

router.post("/", authorize("patient"), validate(createAppointmentSchema), createAppointment);
router.get("/my", authorize("patient", "doctor"), getMyAppointments);
router.patch("/:id/status", authorize("patient", "doctor"), validate(appointmentStatusSchema), updateAppointmentStatus);

export default router;
