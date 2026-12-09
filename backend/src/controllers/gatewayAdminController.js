import pool from "../config/db.js";
import { logAdminActivity } from "../services/adminLogService.js";
import {
    loadPaymentConfig,
    paymentConfigForAdmin,
    savePaymentConfig
} from "../services/paymentGatewayStore.js";
import { testBkashCredentials } from "../services/bkashService.js";
import { loadSmsConfig, saveSmsConfig, sendSms, sendEventSms, smsConfigForAdmin } from "../services/smsService.js";
import { loadSetting, saveSetting, mergeSecrets, redactSecrets } from "../services/secureSettingsStore.js";
import {
    STORAGE_SECRET_PATHS,
    STORAGE_SETTING_KEY,
    getCloudinaryCredentials,
    invalidateStorageCache,
    testCloudinaryCredentials
} from "../services/storageService.js";
import { markPaymentPaid } from "./paymentController.js";
import { aiChatConfigForAdmin, generatePathwayChatReply, saveAiChatSetting } from "../services/geminiService.js";

const actor = (req) => req.user?.full_name || "Admin";

async function log(req, action, details) {
    await logAdminActivity({
        category: "settings",
        action,
        target: action,
        details,
        actorUserId: req.user?.id,
        actorName: req.user?.full_name,
        actorRole: req.user?.admin_subrole || req.user?.role
    }).catch(() => {});
}

/* ---------------- Payment gateway settings ---------------- */

export const getPaymentGatewayConfig = async (req, res) => {
    try {
        const stored = await loadPaymentConfig();
        return res.json({ success: true, config: paymentConfigForAdmin(stored) });
    } catch (error) {
        console.error("Get Payment Gateway Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load payment gateway settings." });
    }
};

export const updatePaymentGatewayConfig = async (req, res) => {
    try {
        const result = await savePaymentConfig(req.body || {}, actor(req));
        if (result.error) return res.status(400).json({ success: false, message: result.error });
        await log(req, "Payment Gateway Updated", "Updated payment gateway settings (secrets not logged).");
        const stored = await loadPaymentConfig();
        return res.json({ success: true, message: "Payment gateway saved.", config: paymentConfigForAdmin(stored) });
    } catch (error) {
        console.error("Update Payment Gateway Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save payment gateway settings." });
    }
};

export const testBkashGateway = async (req, res) => {
    try {
        const { value } = await loadPaymentConfig();
        const bk = value.methods.bkash;
        if (!(bk.api.appKey && bk.api.appSecret && bk.api.username && bk.api.password)) {
            return res.status(400).json({ success: false, message: "Save all four bKash API credentials first." });
        }
        await testBkashCredentials(bk);
        return res.json({ success: true, message: "bKash accepted the credentials." });
    } catch (error) {
        return res.status(400).json({ success: false, message: `bKash test failed: ${error.message}` });
    }
};

/* ---------------- SMS gateway settings ---------------- */

export const getSmsGatewayConfig = async (req, res) => {
    try {
        const stored = await loadSmsConfig();
        return res.json({ success: true, config: smsConfigForAdmin(stored) });
    } catch (error) {
        console.error("Get SMS Gateway Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load SMS gateway settings." });
    }
};

export const updateSmsGatewayConfig = async (req, res) => {
    try {
        const result = await saveSmsConfig(req.body || {}, actor(req));
        if (result.error) return res.status(400).json({ success: false, message: result.error });
        await log(req, "SMS Gateway Updated", `Provider: ${result.value.provider} (secrets not logged).`);
        const stored = await loadSmsConfig();
        return res.json({ success: true, message: "SMS gateway saved.", config: smsConfigForAdmin(stored) });
    } catch (error) {
        console.error("Update SMS Gateway Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save SMS gateway settings." });
    }
};

export const testSmsGateway = async (req, res) => {
    try {
        const to = String(req.body?.to || "").trim();
        const result = await sendSms(to, String(req.body?.message || "Pathway test SMS: your SMS gateway works."));
        if (result.skipped === "disabled") {
            return res.status(400).json({ success: false, message: "SMS gateway is disabled. Choose a provider and save first." });
        }
        if (result.skipped === "invalid_number") {
            return res.status(400).json({ success: false, message: "Enter a valid number like 01XXXXXXXXX." });
        }
        await log(req, "SMS Gateway Test", `Test SMS ${result.sent ? "sent" : "failed"} (HTTP ${result.status || "-"})`);
        return res.status(result.sent ? 200 : 502).json({
            success: result.sent,
            message: result.sent ? "Test SMS sent." : "Provider did not accept the SMS. Check the response below.",
            providerResponse: result.providerResponse || result.error || ""
        });
    } catch (error) {
        console.error("Test SMS Error:", error);
        return res.status(500).json({ success: false, message: "Failed to send test SMS." });
    }
};

/* ---------------- Image storage (Cloudinary) ---------------- */

export const getStorageConfig = async (req, res) => {
    try {
        const stored = await loadSetting(STORAGE_SETTING_KEY, STORAGE_SECRET_PATHS);
        const active = await getCloudinaryCredentials();
        return res.json({
            success: true,
            config: {
                enabled: stored.value.enabled !== false,
                cloudName: stored.value.cloudName || "",
                apiKey: stored.value.apiKey || "",
                ...redactSecrets({ apiSecret: stored.value.apiSecret || "" }, STORAGE_SECRET_PATHS),
                activeSource: active?.source || "none",
                updatedBy: stored.updatedBy,
                updatedAt: stored.updatedAt
            }
        });
    } catch (error) {
        console.error("Get Storage Config Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load storage settings." });
    }
};

export const updateStorageConfig = async (req, res) => {
    try {
        const body = req.body || {};
        const { value: current } = await loadSetting(STORAGE_SETTING_KEY, STORAGE_SECRET_PATHS);
        const next = {
            enabled: body.enabled !== undefined ? Boolean(body.enabled) : current.enabled !== false,
            cloudName: body.cloudName !== undefined ? String(body.cloudName).trim().slice(0, 100) : current.cloudName || "",
            apiKey: body.apiKey !== undefined ? String(body.apiKey).trim().slice(0, 100) : current.apiKey || ""
        };
        mergeSecrets(next, current, body, STORAGE_SECRET_PATHS);
        if (next.cloudName && !/^[a-z0-9_-]{2,100}$/i.test(next.cloudName)) {
            return res.status(400).json({ success: false, message: "Cloud name looks wrong. Copy it from the Cloudinary dashboard." });
        }
        if (next.enabled && next.cloudName && next.apiKey && next.apiSecret) {
            try {
                await testCloudinaryCredentials({ cloudName: next.cloudName, apiKey: next.apiKey, apiSecret: next.apiSecret });
            } catch (err) {
                return res.status(400).json({
                    success: false,
                    message: `Cloudinary rejected these keys: ${err?.error?.message || err.message}`
                });
            }
        }
        await saveSetting(STORAGE_SETTING_KEY, next, STORAGE_SECRET_PATHS, actor(req));
        invalidateStorageCache();
        await log(req, "Image Storage Updated", "Updated Cloudinary settings (secrets not logged).");
        return getStorageConfig(req, res);
    } catch (error) {
        console.error("Update Storage Config Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save storage settings." });
    }
};

/* ---------------- AI Companion (Gemini / OpenAI) ---------------- */

export const getAiChatConfig = async (req, res) => {
    try {
        return res.json({ success: true, config: await aiChatConfigForAdmin() });
    } catch (error) {
        console.error("Get AI Chat Config Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load AI companion settings." });
    }
};

export const updateAiChatConfig = async (req, res) => {
    try {
        const result = await saveAiChatSetting(req.body || {}, actor(req));
        if (result.error) return res.status(400).json({ success: false, message: result.error });
        await log(req, "AI Companion Updated", "Updated AI companion provider/key (secrets not logged).");
        return res.json({ success: true, message: "AI companion saved.", config: await aiChatConfigForAdmin() });
    } catch (error) {
        console.error("Update AI Chat Config Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save AI companion settings." });
    }
};

export const testAiChat = async (req, res) => {
    try {
        const message = String(req.body?.message || "Hi! How are you?").slice(0, 500);
        const result = await generatePathwayChatReply({ message, history: [], language: "en" });
        return res.json({ success: true, reply: result.reply, model: result.model, provider: result.provider });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.publicMessage || error.message });
    }
};

/* ---------------- Payments list & verification ---------------- */

export const listPaymentsAdmin = async (req, res) => {
    try {
        const status = String(req.query.status || "all");
        const search = String(req.query.search || "").trim();
        let query = `
            SELECT p.*, COALESCE(p.user_id, a.patient_id) AS payer_id,
                   pu.full_name AS payerName, pu.email AS payerEmail, pu.phone AS payerPhone,
                   du.full_name AS doctorName, a.scheduled_at
            FROM payments p
            LEFT JOIN appointments a ON p.appointment_id = a.id
            LEFT JOIN users pu ON pu.id = COALESCE(p.user_id, a.patient_id)
            LEFT JOIN doctor_profiles dp ON a.doctor_id = dp.id
            LEFT JOIN users du ON dp.user_id = du.id
            WHERE 1 = 1`;
        const params = [];
        if (["pending", "paid", "failed", "refunded"].includes(status)) {
            query += ` AND p.status = ?`;
            params.push(status);
        }
        if (search) {
            query += ` AND (p.transaction_reference LIKE ? OR p.payer_number LIKE ? OR pu.full_name LIKE ? OR pu.email LIKE ?)`;
            const like = `%${search}%`;
            params.push(like, like, like, like);
        }
        query += ` ORDER BY FIELD(p.status, 'pending', 'paid', 'failed', 'refunded'), p.created_at DESC LIMIT 300`;
        const [rows] = await pool.execute(query, params);
        const [[counts]] = await pool.query(
            `SELECT SUM(status = 'pending') AS pending, SUM(status = 'paid') AS paid,
                    COALESCE(SUM(CASE WHEN status = 'paid' THEN amount END), 0) AS paidTotal
             FROM payments`
        );
        return res.json({
            success: true,
            summary: {
                pending: Number(counts.pending || 0),
                paid: Number(counts.paid || 0),
                paidTotal: Number(counts.paidTotal || 0)
            },
            payments: rows.map((p) => ({
                id: p.id,
                purpose: p.purpose || "consultation",
                planMonths: p.plan_months,
                appointmentId: p.appointment_id,
                scheduledAt: p.scheduled_at,
                amount: Number(p.amount),
                method: p.payment_method,
                gatewayMode: p.gateway_mode,
                payerNumber: p.payer_number,
                trxId: p.transaction_reference,
                status: p.status,
                adminNote: p.admin_note,
                payerId: p.payer_id,
                payerName: p.payerName,
                payerEmail: p.payerEmail,
                payerPhone: p.payerPhone,
                doctorName: p.doctorName,
                createdAt: p.created_at,
                paidAt: p.paid_at
            }))
        });
    } catch (error) {
        console.error("List Payments Admin Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load payments." });
    }
};

export const reviewPaymentAdmin = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const action = String(req.body?.action || "");
        const note = String(req.body?.note || "").trim().slice(0, 400) || null;
        if (!["approve", "reject", "refund"].includes(action)) {
            return res.status(400).json({ success: false, message: "Action must be approve, reject or refund." });
        }
        const [rows] = await pool.execute(
            `SELECT p.*, a.patient_id, u.phone AS payerPhone
             FROM payments p
             LEFT JOIN appointments a ON p.appointment_id = a.id
             LEFT JOIN users u ON u.id = COALESCE(p.user_id, a.patient_id)
             WHERE p.id = ? LIMIT 1`,
            [id]
        );
        if (rows.length === 0) return res.status(404).json({ success: false, message: "Payment not found." });
        const payment = rows[0];

        if (action === "approve") {
            if (payment.status === "paid") {
                return res.status(400).json({ success: false, message: "This payment is already approved." });
            }
            await markPaymentPaid(payment, { note: note || "Verified by admin", verifiedBy: req.user.id });
            sendEventSms(
                "paymentVerified",
                payment.payerPhone,
                `Pathway: your payment of BDT ${Number(payment.amount)} (TrxID ${payment.transaction_reference || payment.id}) is confirmed. Thank you.`
            ).catch(() => {});
        } else if (action === "reject") {
            if (payment.status === "paid") {
                return res.status(400).json({ success: false, message: "Use refund for a payment that was already approved." });
            }
            await pool.execute(
                `UPDATE payments SET status = 'failed', admin_note = ?, verified_by = ?, verified_at = NOW() WHERE id = ?`,
                [note || "Transaction could not be verified", req.user.id, id]
            );
            const notifyUser = payment.user_id || payment.patient_id;
            if (notifyUser) {
                await pool.execute(
                    `INSERT INTO notifications (user_id, title, message, notification_type, is_read) VALUES (?, ?, ?, ?, 0)`,
                    [
                        notifyUser,
                        "Payment not verified",
                        `We could not verify your payment (TrxID ${payment.transaction_reference || "-"}). ${note || "Please check the ID and submit again, or contact support."}`,
                        payment.purpose === "subscription" ? "subscription" : "visits"
                    ]
                );
            }
            sendEventSms(
                "paymentRejected",
                payment.payerPhone,
                `Pathway: we could not verify your payment (TrxID ${payment.transaction_reference || "-"}). Please check and submit again.`
            ).catch(() => {});
        } else {
            if (payment.status !== "paid") {
                return res.status(400).json({ success: false, message: "Only approved payments can be marked refunded." });
            }
            await pool.execute(
                `UPDATE payments SET status = 'refunded', admin_note = ?, verified_by = ?, verified_at = NOW() WHERE id = ?`,
                [note || "Refunded", req.user.id, id]
            );
        }

        await logAdminActivity({
            category: "admin_action",
            action: `Payment ${action}`,
            target: `payment #${id}`,
            details: `${payment.payment_method} BDT ${Number(payment.amount)} TrxID ${payment.transaction_reference || "-"}${note ? ` (${note})` : ""}`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || req.user.role
        }).catch(() => {});

        return res.json({ success: true, message: `Payment ${action === "approve" ? "approved" : action === "reject" ? "rejected" : "marked refunded"}.` });
    } catch (error) {
        console.error("Review Payment Error:", error);
        return res.status(500).json({ success: false, message: "Failed to update payment." });
    }
};
