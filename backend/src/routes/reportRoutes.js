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
    createReport
);
router.get("/:id/file", streamMyReportFile);
router.patch("/:id/share", toggleShareReportWithDoctor);
router.delete("/:id", deleteReport);

export default router;
