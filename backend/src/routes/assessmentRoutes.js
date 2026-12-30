import express from "express";
import { deleteMyAssessments, getMyAssessments, saveAssessment } from "../controllers/assessmentController.js";
import { authorize, protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";
import { validate } from "../validation/validate.js";
import { saveAssessmentSchema } from "../validation/schemas.js";

const router = express.Router();

router.use(protect, authorize("patient"), requireVerifiedEmail);

router.get("/", getMyAssessments);
router.post("/", validate(saveAssessmentSchema), saveAssessment);
router.delete("/", deleteMyAssessments);

export default router;
