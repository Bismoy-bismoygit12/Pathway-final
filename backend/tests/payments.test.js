import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import bcrypt from "bcryptjs";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "pathway-test-secret-key-do-not-use-in-prod";

const { default: app, ensureBackendInitialized } = await import("../src/server.js");
const { default: pool } = await import("../src/config/db.js");

const RUN = `pay_${Date.now()}`;
const PASS = "TestPass!2026";
let server;
let baseUrl;
const ids = { users: [], doctorProfile: null, appointment: null };
let adminToken;
let patientToken;
let originalSettings = [];

async function api(path, { method = "GET", token, body } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers["Content-Type"] = "application/json";
    const res = await fetch(`${baseUrl}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: "manual" });
    const data = (res.headers.get("content-type") || "").includes("json") ? await res.json() : null;
    return { status: res.status, data, headers: res.headers };
}

async function createUser(role, extra = {}) {
    const hash = await bcrypt.hash(PASS, 4);
    const email = `${RUN}_${role}_${ids.users.length}@pathway.test`;
    const [r] = await pool.execute(
        `INSERT INTO users (full_name, email, email_verified, email_verified_at, phone, password_hash, role, admin_subrole, is_active, account_status)
         VALUES (?, ?, 1, NOW(), ?, ?, ?, ?, 1, 'active')`,
        [`${role} ${RUN}`, email, extra.phone || null, hash, role, extra.subrole || null]
    );
    ids.users.push(r.insertId);
    return { id: r.insertId, email };
}

describe("Payments, payment gateway, SMS gateway and storage settings", () => {
    before(async () => {
        await ensureBackendInitialized();
        const [rows] = await pool.query(
            `SELECT setting_key, setting_value, updated_by FROM platform_settings
             WHERE setting_key IN ('payment_gateway','sms_gateway','storage_cloudinary')`
        );
        originalSettings = rows;
        await pool.query(`DELETE FROM platform_settings WHERE setting_key IN ('payment_gateway','sms_gateway','storage_cloudinary')`);

        server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;

        const admin = await createUser("admin", { subrole: "super_admin" });
        const patient = await createUser("patient", { phone: `017${String(Date.now()).slice(-8)}` });
        const doctor = await createUser("doctor");
        const [dp] = await pool.execute(
            `INSERT INTO doctor_profiles (user_id, license_number, consultation_fee, approval_status) VALUES (?, ?, 1200, 'approved')`,
            [doctor.id, `LIC-${RUN}`]
        );
        ids.doctorProfile = dp.insertId;
        const [apt] = await pool.execute(
            `INSERT INTO appointments (patient_id, doctor_id, scheduled_at, consultation_mode, status)
             VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 3 DAY), 'online', 'requested')`,
            [patient.id, dp.insertId]
        );
        ids.appointment = apt.insertId;
        ids.patient = patient.id;

        adminToken = (await api("/api/auth/admin/login", { method: "POST", body: { email: admin.email, password: PASS } })).data?.token;
        patientToken = (await api("/api/auth/login", { method: "POST", body: { email: patient.email, password: PASS } })).data?.token;
        assert.ok(adminToken, "admin login");
        assert.ok(patientToken, "patient login");
    });

    after(async () => {
        try {
            await pool.query(`DELETE FROM payments WHERE user_id IN (?) OR appointment_id = ?`, [ids.users, ids.appointment || 0]);
            await pool.query(`DELETE FROM notifications WHERE user_id IN (?)`, [ids.users]);
            if (ids.appointment) await pool.query(`DELETE FROM appointments WHERE id = ?`, [ids.appointment]);
            if (ids.doctorProfile) await pool.query(`DELETE FROM doctor_profiles WHERE id = ?`, [ids.doctorProfile]);
            await pool.query(`DELETE FROM admin_activity_logs WHERE actor_user_id IN (?)`, [ids.users]);
            await pool.query(`DELETE FROM users WHERE id IN (?)`, [ids.users]);
            await pool.query(`DELETE FROM platform_settings WHERE setting_key IN ('payment_gateway','sms_gateway','storage_cloudinary')`);
            for (const row of originalSettings) {
                await pool.execute(
                    `INSERT INTO platform_settings (setting_key, setting_value, updated_by) VALUES (?, ?, ?)`,
                    [row.setting_key, typeof row.setting_value === "string" ? row.setting_value : JSON.stringify(row.setting_value), row.updated_by]
                );
            }
        } finally {
            server?.close();
            await pool.end();
        }
    });

    it("public config shows no methods until admin enables one, and never leaks secrets", async () => {
        const empty = await api("/api/payments/config");
        assert.equal(empty.status, 200);
        assert.equal(empty.data.methods.length, 0);
        assert.equal(empty.data.subscriptionPlans.length, 3);

        const bad = await api("/api/admin/settings/payment-gateway", {
            method: "PUT",
            token: adminToken,
            body: { methods: { bkash: { enabled: true, mode: "manual", merchantNumber: "12345" } } }
        });
        assert.equal(bad.status, 400);

        const save = await api("/api/admin/settings/payment-gateway", {
            method: "PUT",
            token: adminToken,
            body: {
                methods: {
                    bkash: {
                        enabled: true,
                        mode: "manual",
                        accountType: "merchant",
                        merchantNumber: "01711111111",
                        instructionsEn: "Use Payment option",
                        api: { appKey: "k", appSecret: "super-secret-value", username: "u", password: "p-secret" }
                    },
                    nagad: { enabled: true, mode: "manual", merchantNumber: "01822222222" }
                },
                subscriptionPlans: [{ id: "monthly", months: 1, priceBdt: 99 }]
            }
        });
        assert.equal(save.status, 200, JSON.stringify(save.data));
        const cfg = save.data.config;
        assert.equal(cfg.methods.bkash.api.appSecret, "");
        assert.equal(cfg.methods.bkash.api.appSecretSet, true);
        assert.ok(!JSON.stringify(cfg).includes("super-secret-value"));

        const [[raw]] = await pool.query(`SELECT setting_value FROM platform_settings WHERE setting_key = 'payment_gateway'`);
        assert.ok(!JSON.stringify(raw.setting_value).includes("super-secret-value"), "secret encrypted at rest");

        const pub = await api("/api/payments/config");
        assert.deepEqual(pub.data.methods.map((m) => m.id), ["bkash", "nagad"]);
        assert.equal(pub.data.methods[0].merchantNumber, "01711111111");
        assert.ok(!JSON.stringify(pub.data).includes("appKey"));
        assert.equal(pub.data.subscriptionPlans[0].priceBdt, 99);
    });

    it("manual consultation payment uses the doctor's fee, stays pending, and blocks duplicates", async () => {
        const res = await api("/api/payments", {
            method: "POST",
            token: patientToken,
            body: { purpose: "consultation", appointmentId: `apt-${ids.appointment}`, paymentMethod: "bkash", amount: 1, transactionId: `TX${RUN.slice(-8)}A`, payerNumber: "01999999999" }
        });
        assert.equal(res.status, 201, JSON.stringify(res.data));
        assert.equal(res.data.status, "pending");
        assert.equal(res.data.amount, 1200, "server ignores client amount");

        const again = await api("/api/payments", {
            method: "POST",
            token: patientToken,
            body: { purpose: "consultation", appointmentId: `apt-${ids.appointment}`, paymentMethod: "nagad", transactionId: "OTHERTRX99", payerNumber: "01999999999" }
        });
        assert.equal(again.status, 409);

        const badTrx = await api("/api/payments", {
            method: "POST",
            token: patientToken,
            body: { purpose: "subscription", planId: "monthly", paymentMethod: "bkash", transactionId: "x", payerNumber: "01999999999" }
        });
        assert.equal(badTrx.status, 400);

        const disabled = await api("/api/payments", {
            method: "POST",
            token: patientToken,
            body: { purpose: "subscription", planId: "monthly", paymentMethod: "cash" }
        });
        assert.equal(disabled.status, 400);

        const mine = await api("/api/payments/my", { token: patientToken });
        assert.equal(mine.data.payments.length, 1);
        assert.equal(mine.data.payments[0].status, "pending");
    });

    it("admin approves a subscription payment and Premium is activated; reject works", async () => {
        const trx = `SB${RUN.slice(-8)}B`;
        const sub = await api("/api/payments", {
            method: "POST",
            token: patientToken,
            body: { purpose: "subscription", planId: "monthly", paymentMethod: "nagad", transactionId: trx, payerNumber: "01999999999" }
        });
        assert.equal(sub.status, 201, JSON.stringify(sub.data));

        const dup = await api("/api/payments", {
            method: "POST",
            token: patientToken,
            body: { purpose: "subscription", planId: "monthly", paymentMethod: "nagad", transactionId: trx, payerNumber: "01999999999" }
        });
        assert.equal(dup.status, 409, "same TrxID cannot be reused");

        const list = await api("/api/admin/payments?status=pending", { token: adminToken });
        assert.equal(list.status, 200);
        const target = list.data.payments.find((p) => p.trxId === trx);
        assert.ok(target);

        const denied = await api(`/api/admin/payments/${target.id}`, { method: "PATCH", token: patientToken, body: { action: "approve" } });
        assert.equal(denied.status, 403);

        const ok = await api(`/api/admin/payments/${target.id}`, { method: "PATCH", token: adminToken, body: { action: "approve" } });
        assert.equal(ok.status, 200, JSON.stringify(ok.data));

        const [[u]] = await pool.query(`SELECT plan, plan_expires_at FROM users WHERE id = ?`, [ids.patient]);
        assert.equal(u.plan, "premium");
        assert.ok(u.plan_expires_at);

        const me = await api("/api/auth/me", { token: patientToken });
        assert.equal(me.data.user.plan, "premium");

        const consult = list.data.payments.find((p) => p.purpose === "consultation");
        const rej = await api(`/api/admin/payments/${consult.id}`, { method: "PATCH", token: adminToken, body: { action: "reject", note: "Not found" } });
        assert.equal(rej.status, 200);
        const [[pr]] = await pool.query(`SELECT status FROM payments WHERE id = ?`, [consult.id]);
        assert.equal(pr.status, "failed");
    });

    it("bKash API mode needs all credentials; callback rejects unknown payments safely", async () => {
        const res = await api("/api/admin/settings/payment-gateway", {
            method: "PUT",
            token: adminToken,
            body: { methods: { bkash: { enabled: true, mode: "api", api: { passwordClear: true } } } }
        });
        assert.equal(res.status, 400);

        const cb = await api("/api/payments/bkash/callback?pid=999999&paymentID=nope&status=success");
        assert.equal(cb.status, 302);
        assert.match(cb.headers.get("location"), /result=failed/);

        const notApi = await api("/api/payments/bkash/create", { method: "POST", token: patientToken, body: { purpose: "subscription", planId: "monthly" } });
        assert.equal(notApi.status, 400);
    });

    it("SMS gateway saves dynamically, hides the API key, and test reports disabled state", async () => {
        const disabledTest = await api("/api/admin/settings/sms-gateway/test", { method: "POST", token: adminToken, body: { to: "01711111111" } });
        assert.equal(disabledTest.status, 400);

        const missingKey = await api("/api/admin/settings/sms-gateway", { method: "PUT", token: adminToken, body: { provider: "bulksmsbd" } });
        assert.equal(missingKey.status, 400);

        const save = await api("/api/admin/settings/sms-gateway", {
            method: "PUT",
            token: adminToken,
            body: { provider: "bulksmsbd", apiKey: "sms-secret-key-123", senderId: "8809600000000", events: { appointmentConfirmed: false } }
        });
        assert.equal(save.status, 200, JSON.stringify(save.data));
        assert.equal(save.data.config.apiKey, "");
        assert.equal(save.data.config.apiKeySet, true);
        assert.equal(save.data.config.events.appointmentConfirmed, false);
        assert.ok(!JSON.stringify(save.data).includes("sms-secret-key-123"));

        const custom = await api("/api/admin/settings/sms-gateway", {
            method: "PUT",
            token: adminToken,
            body: { provider: "custom_http", apiUrl: "http://127.0.0.1/sms" }
        });
        assert.equal(custom.status, 400, "private URLs are blocked");
    });

    it("storage settings load and report the active source", async () => {
        const res = await api("/api/admin/settings/storage", { token: adminToken });
        assert.equal(res.status, 200);
        assert.ok(["none", "env", "admin_panel"].includes(res.data.config.activeSource));
        const bad = await api("/api/admin/settings/storage", { method: "PUT", token: adminToken, body: { cloudName: "bad name!" } });
        assert.equal(bad.status, 400);
    });
});
