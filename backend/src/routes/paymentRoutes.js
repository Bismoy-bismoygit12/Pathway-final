import express from "express";
import { getMyPayments, recordPayment } from "../controllers/paymentController.js";
import { protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, requireVerifiedEmail);
router.get("/my", getMyPayments);
router.post("/", recordPayment);

export default router;
