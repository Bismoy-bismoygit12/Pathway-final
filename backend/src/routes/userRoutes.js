import express from "express";
import {
    addTrustedContact,
    changePassword,
    deleteTrustedContact,
    getDeviceKey,
    listTrustedContacts,
    updateProfile
} from "../controllers/userController.js";
import { protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    updateProfileSchema,
    changePasswordSchema,
    trustedContactSchema
} from "../validation/schemas.js";

const router = express.Router();

router.use(protect, requireVerifiedEmail);
router.patch("/profile", validate(updateProfileSchema), updateProfile);
router.patch("/password", validate(changePasswordSchema), changePassword);
router.get("/device-key", getDeviceKey);
router.get("/trusted-contacts", listTrustedContacts);
router.post("/trusted-contacts", validate(trustedContactSchema), addTrustedContact);
router.delete("/trusted-contacts/:id", deleteTrustedContact);

export default router;
