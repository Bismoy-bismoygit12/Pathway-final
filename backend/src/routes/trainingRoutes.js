import express from "express";
import rateLimit from "express-rate-limit";
import {
    askTrainer,
    getAccessList,
    getDay,
    getDiscovery,
    getTrainingState,
    giveConsent,
    issueCertificate,
    pauseTraining,
    resumeTraining,
    savePlan,
    setAccess,
    submitDiscovery,
    submitQuiz,
    submitTask,
    verifyCertificate
} from "../controllers/trainingController.js";
import { authorize, protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    trainingAccessSchema,
    trainingAskSchema,
    trainingCertificateSchema,
    trainingConsentSchema,
    trainingDiscoverySchema,
    trainingPlanSchema,
    trainingQuizSchema,
    trainingTaskSchema
} from "../validation/trainingSchemas.js";

const router = express.Router();

const limiter = (max, message) =>
    rateLimit({
        windowMs: 60 * 1000,
        max,
        standardHeaders: true,
        legacyHeaders: false,
        skip: () => process.env.NODE_ENV === "test",
        message: { success: false, message }
    });

// Anyone holding a certificate code can check that it is real. No login, and no personal data beyond the name on it.
router.get("/certificates/:code", limiter(30, "Too many checks. Please wait a moment."), verifyCertificate);

router.use(protect, authorize("patient"), requireVerifiedEmail);

const aiLimiter = limiter(15, "You are going fast. Please pause for a moment and try again.");

router.get("/", getTrainingState);
router.get("/discovery", getDiscovery);
router.post("/consent", validate(trainingConsentSchema), giveConsent);
router.post("/discovery", aiLimiter, validate(trainingDiscoverySchema), submitDiscovery);
router.post("/plan", validate(trainingPlanSchema), savePlan);
router.post("/pause", pauseTraining);
router.post("/resume", resumeTraining);
router.get("/days/:day", getDay);
router.post("/days/:day/ask", aiLimiter, validate(trainingAskSchema), askTrainer);
router.post("/days/:day/task", aiLimiter, validate(trainingTaskSchema), submitTask);
router.post("/days/:day/quiz", validate(trainingQuizSchema), submitQuiz);
router.post("/certificate", aiLimiter, validate(trainingCertificateSchema), issueCertificate);
router.get("/access", getAccessList);
router.put("/access/:doctorId", validate(trainingAccessSchema), setAccess);

export default router;
