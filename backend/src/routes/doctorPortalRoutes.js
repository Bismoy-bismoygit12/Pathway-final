import express from "express";
import {
    getAuthorizedPatientDetail,
    getDoctorAssignedAppointments,
    getMyDoctorProfile,
    streamSharedPatientReport,
    updateDoctorAppointmentStatus,
    updateMyAvailability,
    updateMyDoctorProfile,
    uploadMyDoctorDocument,
    uploadMyDoctorPhoto
} from "../controllers/doctorController.js";
import { getPatientTrainingForDoctor } from "../controllers/trainingController.js";
import {
    authorize,
    protect,
    requireApprovedDoctor,
    requireVerifiedEmail
} from "../middleware/authMiddleware.js";
import { uploadDocumentMiddleware, uploadImageMiddleware } from "../middleware/uploadMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    updateDoctorProfileSchema,
    availabilitySchema,
    doctorAppointmentStatusSchema
} from "../validation/schemas.js";

const router = express.Router();

// Answers 400 with the reason when the photo is too large or not an image.
const receivePhoto = (req, res, next) =>
    uploadImageMiddleware.single("photo")(req, res, (err) =>
        err ? res.status(400).json({ success: false, message: err.message }) : next()
    );

router.use(protect, authorize("doctor"), requireVerifiedEmail);

// Accessible to verified doctors regardless of approval status (view status / edit profile / upload credentials)
router.get("/me/profile", getMyDoctorProfile);
router.patch("/me/profile", validate(updateDoctorProfileSchema), updateMyDoctorProfile);
router.post("/me/photo", receivePhoto, uploadMyDoctorPhoto);
router.post("/me/documents", uploadDocumentMiddleware.single("file"), uploadMyDoctorDocument);

// Clinical portal actions strictly require Super Admin approval
router.put("/me/availability", requireApprovedDoctor, validate(availabilitySchema), updateMyAvailability);
router.get("/me/appointments", requireApprovedDoctor, getDoctorAssignedAppointments);
router.patch("/me/appointments/:id/status", requireApprovedDoctor, validate(doctorAppointmentStatusSchema), updateDoctorAppointmentStatus);
router.get("/me/patients/:patientId", requireApprovedDoctor, getAuthorizedPatientDetail);
router.get("/me/patients/:patientId/training", requireApprovedDoctor, getPatientTrainingForDoctor);
router.get("/me/reports/:reportId/file", requireApprovedDoctor, streamSharedPatientReport);

export default router;
