import express from "express";
import { changePassword, updateProfile } from "../controllers/userController.js";
import { protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    updateProfileSchema,
    changePasswordSchema
} from "../validation/schemas.js";

const router = express.Router();

router.use(protect, requireVerifiedEmail);
router.patch("/profile", validate(updateProfileSchema), updateProfile);
router.patch("/password", validate(changePasswordSchema), changePassword);

export default router;
