import express from "express";
import {
    createReport,
    deleteReport,
    getMyReports,
    streamMyReportFile,
    toggleShareReportWithDoctor
} from "../controllers/reportController.js";
import { authorize, protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";
import { uploadDocumentMiddleware } from "../middleware/uploadMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    createReportSchema,
    shareReportSchema
} from "../validation/schemas.js";

const router = express.Router();

router.use(protect, authorize("patient"), requireVerifiedEmail);

router.get("/", getMyReports);
router.post(
    "/",
    (req, res, next) => {
        uploadDocumentMiddleware.single("file")(req, res, (err) => {
            if (err) {
                return res.status(400).json({ success: false, message: err.message });
            }
            next();
        });
    },
    validate(createReportSchema),
    createReport
);
router.get("/:id/file", streamMyReportFile);
router.patch("/:id/share", validate(shareReportSchema), toggleShareReportWithDoctor);
router.delete("/:id", deleteReport);

export default router;
