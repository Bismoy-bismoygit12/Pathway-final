import express from "express";
import {
    addTrustedContact,
    changePassword,
    deleteMyAccount,
    exportMyData,
    deleteTrustedContact,
    getDeviceKey,
    listTrustedContacts,
    setTrustedContactAlert,
    updateProfile
} from "../controllers/userController.js";
import { protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";
import { validate } from "../validation/validate.js";
import {
    updateProfileSchema,
    changePasswordSchema,
    trustedContactSchema,
    trustedContactAlertSchema,
    deleteAccountSchema
} from "../validation/schemas.js";

const router = express.Router();

router.use(protect, requireVerifiedEmail);
router.patch("/profile", validate(updateProfileSchema), updateProfile);
router.patch("/password", validate(changePasswordSchema), changePassword);
router.get("/device-key", getDeviceKey);
router.get("/trusted-contacts", listTrustedContacts);
router.post("/trusted-contacts", validate(trustedContactSchema), addTrustedContact);
router.patch("/trusted-contacts/:id", validate(trustedContactAlertSchema), setTrustedContactAlert);
router.delete("/trusted-contacts/:id", deleteTrustedContact);
router.get("/me/export", exportMyData);
router.post("/me/delete", validate(deleteAccountSchema), deleteMyAccount);

export default router;
