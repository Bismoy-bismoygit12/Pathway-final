import express from "express";
import {
    bkashCallback,
    createBkashCheckout,
    getMyPayments,
    getPaymentOptions,
    recordPayment
} from "../controllers/paymentController.js";
import { protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: payment methods & plan prices (no secrets), and the bKash browser redirect.
router.get("/config", getPaymentOptions);
router.get("/bkash/callback", bkashCallback);

router.use(protect, requireVerifiedEmail);
router.get("/my", getMyPayments);
router.post("/", recordPayment);
router.post("/bkash/create", createBkashCheckout);

export default router;
