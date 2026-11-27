import express from "express";
import {
    getAuthorizedPatientDetail,
    getDoctorAssignedAppointments,
    getMyDoctorProfile,
    streamSharedPatientReport,
    updateDoctorAppointmentStatus,
    updateMyAvailability,
    updateMyDoctorProfile,
    uploadMyDoctorDocument
} from "../controllers/doctorController.js";
import {
    authorize,
    protect,
    requireApprovedDoctor,
    requireVerifiedEmail
} from "../middleware/authMiddleware.js";
import { uploadDocumentMiddleware } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect, authorize("doctor"), requireVerifiedEmail);

// Accessible to verified doctors regardless of approval status (view status / edit profile / upload credentials)
router.get("/me/profile", getMyDoctorProfile);
router.patch("/me/profile", updateMyDoctorProfile);
router.post("/me/documents", uploadDocumentMiddleware.single("file"), uploadMyDoctorDocument);

// Clinical portal actions strictly require Super Admin approval
router.put("/me/availability", requireApprovedDoctor, updateMyAvailability);
router.get("/me/appointments", requireApprovedDoctor, getDoctorAssignedAppointments);
router.patch("/me/appointments/:id/status", requireApprovedDoctor, updateDoctorAppointmentStatus);
router.get("/me/patients/:patientId", requireApprovedDoctor, getAuthorizedPatientDetail);
router.get("/me/reports/:reportId/file", requireApprovedDoctor, streamSharedPatientReport);

export default router;
