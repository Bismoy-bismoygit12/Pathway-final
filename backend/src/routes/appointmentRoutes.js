import express from "express";
import {
    createAppointment,
    getMyAppointments,
    updateAppointmentStatus
} from "../controllers/appointmentController.js";
import { saveAppointmentReview } from "../controllers/reviewController.js";
import { authorize, protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    createAppointmentSchema,
    appointmentStatusSchema,
    appointmentReviewSchema
} from "../validation/schemas.js";

const router = express.Router();

router.use(protect, requireVerifiedEmail);

router.post("/", authorize("patient"), validate(createAppointmentSchema), createAppointment);
router.get("/my", authorize("patient", "doctor"), getMyAppointments);
router.patch("/:id/status", authorize("patient", "doctor"), validate(appointmentStatusSchema), updateAppointmentStatus);
router.post("/:id/review", authorize("patient"), validate(appointmentReviewSchema), saveAppointmentReview);

export default router;
