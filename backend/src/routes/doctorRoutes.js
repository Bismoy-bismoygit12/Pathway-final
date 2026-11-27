import express from "express";
import {
    getDoctorById,
    getDoctors,
    getDoctorSlots,
    getSpecialties
} from "../controllers/doctorController.js";

const router = express.Router();

router.get("/specialties", getSpecialties);
router.get("/", getDoctors);
router.get("/:id", getDoctorById);
router.get("/:id/slots", getDoctorSlots);

export default router;
