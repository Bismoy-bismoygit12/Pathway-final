import express from "express";
import {
    getDoctorById,
    getDoctors,
    getDoctorSlots,
    getSpecialties
} from "../controllers/doctorController.js";

import { getDoctorReviews } from "../controllers/reviewController.js";

const router = express.Router();

router.get("/specialties", getSpecialties);
router.get("/", getDoctors);
router.get("/:id", getDoctorById);
router.get("/:id/slots", getDoctorSlots);
router.get("/:id/reviews", getDoctorReviews);

export default router;
