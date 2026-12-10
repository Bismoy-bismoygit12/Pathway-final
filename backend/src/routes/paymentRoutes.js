import express from "express";
import {
    bkashCallback,
    createBkashCheckout,
    getMyPayments,
    getPaymentOptions,
    recordPayment
} from "../controllers/paymentController.js";
import { protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    recordPaymentSchema,
    bkashCheckoutSchema
} from "../validation/schemas.js";

const router = express.Router();

// Public: payment methods & plan prices (no secrets), and the bKash browser redirect.
router.get("/config", getPaymentOptions);
router.get("/bkash/callback", bkashCallback);

router.use(protect, requireVerifiedEmail);
router.get("/my", getMyPayments);
router.post("/", validate(recordPaymentSchema), recordPayment);
router.post("/bkash/create", validate(bkashCheckoutSchema), createBkashCheckout);

export default router;
