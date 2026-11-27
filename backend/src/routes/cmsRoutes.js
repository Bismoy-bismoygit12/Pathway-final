import express from "express";
import { getPublicCms, getPublicCmsSection } from "../controllers/cmsController.js";
import { optionalAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/public", optionalAuth, getPublicCms);
router.get("/public/:sectionKey", optionalAuth, getPublicCmsSection);

export default router;
