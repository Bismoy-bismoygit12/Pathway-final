import express from "express";
import rateLimit from "express-rate-limit";
import {
    forgotPassword,
    getCurrentUser,
    getVerificationConfig,
    loginAdmin,
    loginUser,
    logout,
    registerDoctor,
    registerPatient,
    resendVerification,
    resetPassword,
    verifyAdminCode,
    verifyEmail,
    verifyEmailCode
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadDocumentMiddleware } from "../middleware/uploadMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    registerPatientSchema,
    registerDoctorSchema,
    loginSchema,
    emailOnlySchema,
    resetPasswordSchema,
    verifyAdminCodeSchema,
    verifyEmailCodeSchema
} from "../validation/schemas.js";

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
    message: { success: false, message: "Please wait before requesting another verification code." }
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
router.post("/register/patient", authLimiter, validate(registerPatientSchema), registerPatient);
router.post("/register/doctor", authLimiter, maybeMultipartDoctorUpload, validate(registerDoctorSchema), registerDoctor);
router.post("/login", authLimiter, validate(loginSchema), loginUser);
router.post("/admin/login", authLimiter, validate(loginSchema), loginAdmin);
router.get("/verify-email", verifyEmail);
router.post("/verify-email", verifyEmail);
router.post("/verify-email-code", authLimiter, validate(verifyEmailCodeSchema), verifyEmailCode);
router.post("/admin/verify-code", authLimiter, validate(verifyAdminCodeSchema), verifyAdminCode);
router.post("/resend-verification", resendLimiter, validate(emailOnlySchema), resendVerification);
router.post("/forgot-password", resendLimiter, validate(emailOnlySchema), forgotPassword);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), resetPassword);

router.post("/logout", express.text({ limit: "4kb" }), logout);
router.get("/me", protect, getCurrentUser);

export default router;
