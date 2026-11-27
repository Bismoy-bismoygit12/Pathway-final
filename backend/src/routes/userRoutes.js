import express from "express";
import { changePassword, updateProfile } from "../controllers/userController.js";
import { protect, requireVerifiedEmail } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, requireVerifiedEmail);
router.patch("/profile", updateProfile);
router.patch("/password", changePassword);

export default router;
