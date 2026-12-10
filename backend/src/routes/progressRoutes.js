import express from "express";
import { createCheckin, getMyProgress } from "../controllers/progressController.js";
import { authorize, protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    checkinSchema
} from "../validation/schemas.js";

const router = express.Router();

router.use(protect, authorize("patient"), requireVerifiedEmail);

router.get("/", getMyProgress);
router.post("/checkins", validate(checkinSchema), createCheckin);

export default router;
