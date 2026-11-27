import express from "express";
import rateLimit from "express-rate-limit";
import {
    forgotPassword,
    getCurrentUser,
    getVerificationConfig,
    loginAdmin,
    loginUser,
    registerDoctor,
    registerPatient,
    resendVerification,
    resetPassword,
    verifyEmail
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadDocumentMiddleware } from "../middleware/uploadMiddleware.js";

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many authentication attempts. Please try again later." }
});

const resendLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Please wait before requesting another verification email." }
});

const doctorUploadFields = uploadDocumentMiddleware.fields([
    { name: "profile_photo", maxCount: 1 },
    { name: "registration_certificate", maxCount: 2 },
    { name: "degree_certificate", maxCount: 2 },
    { name: "other_documents", maxCount: 3 }
]);

// Conditional multer middleware so JSON doctor registration also works cleanly
function maybeMultipartDoctorUpload(req, res, next) {
    if (req.is("multipart/form-data")) {
        return doctorUploadFields(req, res, (err) => {
            if (err) {
                return res.status(400).json({ success: false, message: err.message });
            }
            next();
        });
    }
    return next();
}

router.get("/verification-config", getVerificationConfig);
router.post("/register/patient", authLimiter, registerPatient);
router.post("/register/doctor", authLimiter, maybeMultipartDoctorUpload, registerDoctor);
router.post("/login", authLimiter, loginUser);
router.post("/admin/login", authLimiter, loginAdmin);
router.get("/verify-email", verifyEmail);
router.post("/verify-email", verifyEmail);
router.post("/resend-verification", resendLimiter, resendVerification);
router.post("/forgot-password", resendLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);

router.get("/me", protect, getCurrentUser);

export default router;
