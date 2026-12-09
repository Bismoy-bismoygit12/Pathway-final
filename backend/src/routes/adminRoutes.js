import express from "express";
import {
    createAdmin,
    createDoctorByAdmin,
    deleteAdmin,
    deleteOrArchiveDoctor,
    getActivityLogs,
    getAdminAppointments,
    getAdminDoctorDetail,
    getAdminDoctors,
    getAdmins,
    getAnalyticsGrowth,
    getDashboardSummary,
    getEmailGatewayConfig,
    getPlatformSettings,
    getUserDetail,
    getUsers,
    reviewDoctor,
    streamDoctorDocument,
    testEmailGatewayConfig,
    updateAdminAppointmentStatus,
    updateAdminStatus,
    updateDoctorAvailability,
    updateDoctorByAdmin,
    updateEmailGatewayConfig,
    updatePlatformSettings,
    updateUserStatus
} from "../controllers/adminController.js";
import {
    getAllCmsSectionsAdmin,
    getCmsSectionAdmin,
    publishCmsSection,
    rollbackCmsSection,
    saveCmsDraft
} from "../controllers/cmsController.js";
import {
    deleteMediaAsset,
    listMediaAssets,
    replaceMediaAsset,
    uploadMediaAsset
} from "../controllers/mediaController.js";
import {
    getPaymentGatewayConfig,
    getSmsGatewayConfig,
    getStorageConfig,
    listPaymentsAdmin,
    reviewPaymentAdmin,
    testBkashGateway,
    testSmsGateway,
    updatePaymentGatewayConfig,
    updateSmsGatewayConfig,
    getAiChatConfig,
    updateAiChatConfig,
    testAiChat,
    updateStorageConfig
} from "../controllers/gatewayAdminController.js";
import { authorize, protect, requireAdminPermission } from "../middleware/authMiddleware.js";
import { uploadImageMiddleware } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect, authorize("admin"));

// Dashboard & Analytics
router.get("/dashboard/summary", requireAdminPermission("dashboard:read"), getDashboardSummary);
router.get("/analytics/growth", requireAdminPermission("analytics:read"), getAnalyticsGrowth);

// User Management
router.get("/users", requireAdminPermission("users:read"), getUsers);
router.get("/users/:id", requireAdminPermission("users:read"), getUserDetail);
router.patch("/users/:id/status", requireAdminPermission("users:write"), updateUserStatus);

// Doctor Management & Verification
router.get("/doctors", requireAdminPermission("doctors:read"), getAdminDoctors);
router.post("/doctors", requireAdminPermission("doctors:write"), createDoctorByAdmin);
router.get("/doctors/:id", requireAdminPermission("doctors:read"), getAdminDoctorDetail);
router.patch("/doctors/:id", requireAdminPermission("doctors:write"), updateDoctorByAdmin);
router.patch("/doctors/:id/review", requireAdminPermission("doctors:write"), reviewDoctor);
router.put("/doctors/:id/availability", requireAdminPermission("doctors:write"), updateDoctorAvailability);
router.delete("/doctors/:id", requireAdminPermission("doctors:write"), deleteOrArchiveDoctor);
router.get("/doctors/:doctorId/documents/:docId/file", requireAdminPermission("doctors:read"), streamDoctorDocument);

// Appointments
router.get("/appointments", requireAdminPermission("appointments:read"), getAdminAppointments);
router.patch("/appointments/:id/status", requireAdminPermission("appointments:write"), updateAdminAppointmentStatus);

// CMS Management
router.get("/cms/sections", requireAdminPermission("cms:read"), getAllCmsSectionsAdmin);
router.get("/cms/sections/:sectionKey", requireAdminPermission("cms:read"), getCmsSectionAdmin);
router.put("/cms/sections/:sectionKey/draft", requireAdminPermission("cms:write"), saveCmsDraft);
router.post("/cms/sections/:sectionKey/publish", requireAdminPermission("cms:write"), publishCmsSection);
router.post("/cms/sections/:sectionKey/rollback/:revisionId", requireAdminPermission("cms:write"), rollbackCmsSection);

// Media Library
router.get("/media", requireAdminPermission("media:read"), listMediaAssets);
router.post(
    "/media/upload",
    requireAdminPermission("media:write"),
    uploadImageMiddleware.single("file"),
    uploadMediaAsset
);
router.put(
    "/media/:id/replace",
    requireAdminPermission("media:write"),
    uploadImageMiddleware.single("file"),
    replaceMediaAsset
);
router.delete("/media/:id", requireAdminPermission("media:write"), deleteMediaAsset);

// Admin Accounts (Super Admin only)
router.get("/admins", requireAdminPermission("admins:read"), getAdmins);
router.post("/admins", requireAdminPermission("admins:write"), createAdmin);
router.patch("/admins/:id/status", requireAdminPermission("admins:write"), updateAdminStatus);
router.delete("/admins/:id", requireAdminPermission("admins:write"), deleteAdmin);

// Activity Logs
router.get("/logs", requireAdminPermission("logs:read"), getActivityLogs);

// Platform Settings
router.get("/settings", requireAdminPermission("settings:read"), getPlatformSettings);
router.put("/settings", requireAdminPermission("settings:write"), updatePlatformSettings);

// Dynamic Email Gateway
router.get("/settings/email-gateway", requireAdminPermission("settings:read"), getEmailGatewayConfig);
router.put("/settings/email-gateway", requireAdminPermission("settings:write"), updateEmailGatewayConfig);
router.post("/settings/email-gateway/test", requireAdminPermission("settings:write"), testEmailGatewayConfig);

// Dynamic Payment Gateway (bKash / Nagad), SMS Gateway, and Image Storage (Cloudinary)
router.get("/settings/payment-gateway", requireAdminPermission("settings:read"), getPaymentGatewayConfig);
router.put("/settings/payment-gateway", requireAdminPermission("settings:write"), updatePaymentGatewayConfig);
router.post("/settings/payment-gateway/test-bkash", requireAdminPermission("settings:write"), testBkashGateway);
router.get("/settings/sms-gateway", requireAdminPermission("settings:read"), getSmsGatewayConfig);
router.put("/settings/sms-gateway", requireAdminPermission("settings:write"), updateSmsGatewayConfig);
router.post("/settings/sms-gateway/test", requireAdminPermission("settings:write"), testSmsGateway);
router.get("/settings/storage", requireAdminPermission("settings:read"), getStorageConfig);
router.put("/settings/storage", requireAdminPermission("settings:write"), updateStorageConfig);
router.get("/settings/ai-chat", requireAdminPermission("settings:read"), getAiChatConfig);
router.put("/settings/ai-chat", requireAdminPermission("settings:write"), updateAiChatConfig);
router.post("/settings/ai-chat/test", requireAdminPermission("settings:write"), testAiChat);

// Payments verification
router.get("/payments", requireAdminPermission("payments:read"), listPaymentsAdmin);
router.patch("/payments/:id", requireAdminPermission("payments:write"), reviewPaymentAdmin);

export default router;
