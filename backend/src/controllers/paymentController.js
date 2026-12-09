import pool from "../config/db.js";
import { isAllowedOrigin } from "../config/origins.js";
import { loadPaymentConfig, paymentConfigForPublic } from "../services/paymentGatewayStore.js";
import { createBkashPayment, executeBkashPayment } from "../services/bkashService.js";

/**
 * Payment flow
 *  - Manual (bKash / Nagad "Send Money" to the number set in Admin > Payments & Gateways):
 *    patient sends money, then submits the TrxID. The payment is saved as "pending" and an
 *    admin approves or rejects it after checking their bKash/Nagad statement.
 *  - bKash API (tokenized checkout): patient is redirected to bKash, and the payment is
 *    marked "paid" only after bKash confirms it to our server.
 *  - The amount is always calculated on the server (doctor fee or plan price), never taken
 *    from the browser.
 */

const TRX_RX = /^[A-Za-z0-9]{6,30}$/;
const PHONE_RX = /^01[3-9]\d{8}$/;

function serializePayment(p) {
    const purpose = p.purpose || "consultation";
    const doctorName = p.doctorName || "";
    return {
        id: `pay-${p.id}`,
        dbId: p.id,
        userId: String(p.payer_id || p.user_id || ""),
        type: purpose,
        appointmentId: p.appointment_id ? `apt-${p.appointment_id}` : null,
        planMonths: p.plan_months || null,
        title:
            purpose === "subscription"
                ? `Premium Membership (${p.plan_months || 1} month)`
                : `Consultation with ${doctorName || "doctor"}`,
        titleBn:
            purpose === "subscription"
                ? `প্রিমিয়াম মেম্বারশিপ (${p.plan_months || 1} মাস)`
                : `${doctorName || "ডাক্তার"} এর ভিজিট ফি`,
        amountBDT: Number(p.amount),
        method: p.payment_method,
        gatewayMode: p.gateway_mode || "manual",
        payerNumber: p.payer_number || null,
        status: p.status === "paid" ? "completed" : p.status,
        rawStatus: p.status,
        adminNote: p.admin_note || null,
        date: new Date(p.created_at).toISOString().split("T")[0],
        createdAt: p.created_at,
        paidAt: p.paid_at,
        referenceId: p.transaction_reference || `PAY-${p.id}`
    };
}

/**
 * Works out what the patient owes. Returns { error, status } or the payment details.
 */
async function resolvePayable(userId, body, config) {
    const purpose = body.purpose === "subscription" ? "subscription" : "consultation";

    if (purpose === "subscription") {
        const plan = config.subscriptionPlans.find((p) => p.id === String(body.planId || ""));
        if (!plan) return { error: "Please choose a valid membership plan.", status: 400 };
        return { purpose, appointmentId: null, planMonths: plan.months, amount: Number(plan.priceBdt) };
    }

    const rawAptId = Number(String(body.appointmentId || "").replace("apt-", ""));
    if (!Number.isInteger(rawAptId) || rawAptId <= 0) {
        return { error: "Appointment ID is required.", status: 400 };
    }
    const [rows] = await pool.execute(
        `SELECT a.id, a.status, dp.consultation_fee
         FROM appointments a
         JOIN doctor_profiles dp ON a.doctor_id = dp.id
         WHERE a.id = ? AND a.patient_id = ?
         LIMIT 1`,
        [rawAptId, userId]
    );
    if (rows.length === 0) {
        return { error: "Appointment not found or not owned by current user.", status: 404 };
    }
    if (["cancelled", "rejected"].includes(rows[0].status)) {
        return { error: "This appointment was cancelled, so it cannot be paid.", status: 400 };
    }
    const amount = Number(rows[0].consultation_fee);
    if (!Number.isFinite(amount) || amount <= 0) {
        return { error: "This doctor has no consultation fee set. Please contact support.", status: 400 };
    }
    const [existing] = await pool.execute(
        `SELECT id, status FROM payments WHERE appointment_id = ? AND status IN ('pending','paid') LIMIT 1`,
        [rawAptId]
    );
    if (existing.length > 0) {
        return {
            error:
                existing[0].status === "paid"
                    ? "This appointment is already paid."
                    : "A payment for this appointment is already waiting for verification.",
            status: 409
        };
    }
    return { purpose, appointmentId: rawAptId, planMonths: null, amount };
}

// GET /api/payments/config  (public: enabled methods, merchant numbers, plan prices)
export const getPaymentOptions = async (req, res) => {
    try {
        const { value } = await loadPaymentConfig();
        return res.json({ success: true, ...paymentConfigForPublic(value) });
    } catch (error) {
        console.error("Get Payment Options Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load payment options." });
    }
};

// GET /api/payments/my
export const getMyPayments = async (req, res) => {
    try {
        const userId = req.user.id;
        const [rows] = await pool.execute(
            `SELECT p.*, du.full_name AS doctorName, COALESCE(p.user_id, a.patient_id) AS payer_id
             FROM payments p
             LEFT JOIN appointments a ON p.appointment_id = a.id
             LEFT JOIN doctor_profiles dp ON a.doctor_id = dp.id
             LEFT JOIN users du ON dp.user_id = du.id
             WHERE a.patient_id = ? OR p.user_id = ?
             ORDER BY p.created_at DESC, p.id DESC`,
            [userId, userId]
        );
        return res.json({ success: true, payments: rows.map(serializePayment) });
    } catch (error) {
        console.error("Get Payments Error:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve payments history." });
    }
};

// POST /api/payments  (manual bKash / Nagad / pay at clinic)
export const recordPayment = async (req, res) => {
    try {
        const userId = req.user.id;
        const { value: config } = await loadPaymentConfig();
        const method = String(req.body?.paymentMethod || req.body?.method || "").trim();

        const methodCfg = config.methods[method];
        if (!methodCfg || !methodCfg.enabled) {
            return res.status(400).json({ success: false, message: "This payment method is not available right now." });
        }
        if (method !== "cash" && methodCfg.mode === "api") {
            return res.status(400).json({
                success: false,
                message: "This method uses automatic checkout. Use the Pay with bKash button instead."
            });
        }

        const payable = await resolvePayable(userId, req.body || {}, config);
        if (payable.error) {
            return res.status(payable.status).json({ success: false, message: payable.error });
        }
        if (method === "cash" && payable.purpose !== "consultation") {
            return res.status(400).json({ success: false, message: "Pay at clinic is only for consultations." });
        }

        let trx = null;
        let payerNumber = null;
        if (method !== "cash") {
            trx = String(req.body?.transactionId || req.body?.transactionReference || "").trim().toUpperCase();
            payerNumber = String(req.body?.payerNumber || "").replace(/[\s-]/g, "");
            if (!TRX_RX.test(trx)) {
                return res.status(400).json({
                    success: false,
                    message: "Enter the Transaction ID (TrxID) from your payment SMS. Letters and numbers only."
                });
            }
            if (!PHONE_RX.test(payerNumber)) {
                return res.status(400).json({
                    success: false,
                    message: "Enter the 11 digit number you sent the money from."
                });
            }
        }

        let result;
        try {
            [result] = await pool.execute(
                `INSERT INTO payments
                 (appointment_id, user_id, purpose, plan_months, amount, currency, payment_method,
                  gateway_mode, payer_number, transaction_reference, status)
                 VALUES (?, ?, ?, ?, ?, 'BDT', ?, 'manual', ?, ?, 'pending')`,
                [
                    payable.appointmentId,
                    userId,
                    payable.purpose,
                    payable.planMonths,
                    payable.amount,
                    method,
                    payerNumber,
                    trx
                ]
            );
        } catch (err) {
            if (err.code === "ER_DUP_ENTRY") {
                return res.status(409).json({
                    success: false,
                    message: "This Transaction ID has already been submitted."
                });
            }
            throw err;
        }

        return res.status(201).json({
            success: true,
            message:
                method === "cash"
                    ? "Noted. Please pay at the clinic on the day of your visit."
                    : "Payment submitted. We will confirm it after checking the transaction.",
            paymentId: result.insertId,
            status: "pending",
            amount: payable.amount,
            referenceId: trx || `PAY-${result.insertId}`
        });
    } catch (error) {
        console.error("Record Payment Error:", error);
        return res.status(500).json({ success: false, message: "Failed to record payment." });
    }
};

function backendBaseUrl(req) {
    const configured = String(process.env.BACKEND_URL || process.env.PUBLIC_API_URL || "").trim().replace(/\/+$/, "");
    if (configured) return configured.replace(/\/api$/, "");
    return `${req.protocol}://${req.get("host")}`;
}

function frontendReturnBase(req) {
    const origin = req.get("origin");
    if (origin && isAllowedOrigin(origin)) return origin.replace(/\/+$/, "");
    return String(process.env.FRONTEND_URL || process.env.CLIENT_URL || "").trim().replace(/\/+$/, "");
}

// POST /api/payments/bkash/create
export const createBkashCheckout = async (req, res) => {
    try {
        const userId = req.user.id;
        const { value: config } = await loadPaymentConfig();
        const bk = config.methods.bkash;
        if (!bk.enabled || bk.mode !== "api") {
            return res.status(400).json({ success: false, message: "bKash automatic checkout is not enabled." });
        }

        const payable = await resolvePayable(userId, req.body || {}, config);
        if (payable.error) {
            return res.status(payable.status).json({ success: false, message: payable.error });
        }

        const [ins] = await pool.execute(
            `INSERT INTO payments
             (appointment_id, user_id, purpose, plan_months, amount, currency, payment_method, gateway_mode, status, admin_note)
             VALUES (?, ?, ?, ?, ?, 'BDT', 'bkash', 'api', 'failed', 'Checkout started, not completed')`,
            [payable.appointmentId, userId, payable.purpose, payable.planMonths, payable.amount]
        );
        const localId = ins.insertId;

        const returnBase = frontendReturnBase(req);
        const callbackURL =
            `${backendBaseUrl(req)}/api/payments/bkash/callback?pid=${localId}` +
            (returnBase ? `&r=${encodeURIComponent(Buffer.from(returnBase).toString("base64url"))}` : "");

        try {
            const created = await createBkashPayment(bk, {
                amount: payable.amount,
                invoice: `PW${localId}`,
                payerReference: String(userId),
                callbackURL
            });
            await pool.execute(`UPDATE payments SET gateway_payment_id = ? WHERE id = ?`, [created.paymentID, localId]);
            return res.json({ success: true, bkashURL: created.bkashURL });
        } catch (err) {
            await pool.execute(`UPDATE payments SET admin_note = ? WHERE id = ?`, [
                `bKash create failed: ${String(err.message).slice(0, 200)}`,
                localId
            ]);
            console.error("bKash create error:", err.message);
            return res.status(502).json({ success: false, message: "Could not start bKash payment. Please try again." });
        }
    } catch (error) {
        console.error("Create bKash Checkout Error:", error);
        return res.status(500).json({ success: false, message: "Failed to start bKash payment." });
    }
};

// GET /api/payments/bkash/callback?pid=&paymentID=&status=  (bKash redirects the browser here)
export const bkashCallback = async (req, res) => {
    let returnBase = String(process.env.FRONTEND_URL || "").replace(/\/+$/, "");
    try {
        const encoded = String(req.query.r || "");
        if (encoded) {
            const decoded = Buffer.from(encoded, "base64url").toString("utf8");
            if (isAllowedOrigin(decoded)) returnBase = decoded;
        }
    } catch {
        /* keep default */
    }
    const finish = (status, extra = "") =>
        res.redirect(`${returnBase}/payment-gateway?result=${status}${extra}`);

    try {
        const localId = Number(req.query.pid);
        const paymentID = String(req.query.paymentID || "");
        const bkStatus = String(req.query.status || "");
        if (!localId || !paymentID) return finish("failed");

        const [rows] = await pool.execute(
            `SELECT * FROM payments WHERE id = ? AND gateway_payment_id = ? LIMIT 1`,
            [localId, paymentID]
        );
        if (rows.length === 0) return finish("failed");
        const payment = rows[0];
        if (payment.status === "paid") return finish("success", `&ref=${encodeURIComponent(payment.transaction_reference || "")}`);

        if (bkStatus !== "success") {
            await pool.execute(`UPDATE payments SET status = 'failed', admin_note = ? WHERE id = ?`, [
                `bKash checkout ${bkStatus || "failed"}`,
                localId
            ]);
            return finish(bkStatus === "cancel" ? "cancelled" : "failed");
        }

        const { value: config } = await loadPaymentConfig();
        const executed = await executeBkashPayment(config.methods.bkash, paymentID);
        if (!executed.success) {
            await pool.execute(`UPDATE payments SET status = 'failed', admin_note = ? WHERE id = ?`, [
                String(executed.message).slice(0, 200),
                localId
            ]);
            return finish("failed");
        }
        if (Number.isFinite(executed.amount) && Math.abs(executed.amount - Number(payment.amount)) > 0.009) {
            await pool.execute(`UPDATE payments SET status = 'pending', transaction_reference = ?, admin_note = ? WHERE id = ?`, [
                executed.trxID,
                `Amount mismatch: bKash ${executed.amount}, expected ${payment.amount}. Check manually.`,
                localId
            ]);
            return finish("pending");
        }

        await markPaymentPaid(payment, { trxId: executed.trxID, note: "Confirmed by bKash API" });
        return finish("success", `&ref=${encodeURIComponent(executed.trxID || "")}`);
    } catch (error) {
        console.error("bKash Callback Error:", error);
        return finish("failed");
    }
};

/**
 * Shared by bKash callback and admin approval: marks paid and activates Premium
 * for subscription payments. Idempotent.
 */
export async function markPaymentPaid(payment, { trxId = null, note = null, verifiedBy = null } = {}) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const [locked] = await connection.execute(`SELECT status FROM payments WHERE id = ? FOR UPDATE`, [payment.id]);
        if (locked[0]?.status === "paid") {
            await connection.rollback();
            return false;
        }
        await connection.execute(
            `UPDATE payments
             SET status = 'paid', paid_at = NOW(), verified_at = NOW(), verified_by = ?,
                 transaction_reference = COALESCE(?, transaction_reference), admin_note = ?
             WHERE id = ?`,
            [verifiedBy, trxId, note, payment.id]
        );
        if (payment.purpose === "subscription" && payment.user_id) {
            await connection.execute(
                `UPDATE users
                 SET plan = 'premium',
                     plan_expires_at = DATE_ADD(GREATEST(COALESCE(plan_expires_at, CURDATE()), CURDATE()), INTERVAL ? MONTH)
                 WHERE id = ?`,
                [Number(payment.plan_months) || 1, payment.user_id]
            );
        }
        const notifyUser = payment.user_id || payment.patient_id;
        if (notifyUser) {
            await connection.execute(
                `INSERT INTO notifications (user_id, title, message, notification_type, is_read)
                 VALUES (?, ?, ?, ?, 0)`,
                [
                    notifyUser,
                    "Payment confirmed",
                    payment.purpose === "subscription"
                        ? `Your payment of BDT ${Number(payment.amount)} is confirmed. Premium is now active.`
                        : `Your consultation payment of BDT ${Number(payment.amount)} is confirmed.`,
                    payment.purpose === "subscription" ? "subscription" : "visits"
                ]
            );
        }
        await connection.commit();
        return true;
    } catch (error) {
        await connection.rollback().catch(() => {});
        throw error;
    } finally {
        connection.release();
    }
}
