import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import bcrypt from "bcryptjs";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "pathway-test-secret-key-do-not-use-in-prod";

const { default: app, ensureBackendInitialized } = await import("../src/server.js");
const { default: pool } = await import("../src/config/db.js");

const RUN = `mod_${Date.now()}`;
const PASS = "TestPass!2026";
let server;
let baseUrl;
const ids = { users: [] };
let adminToken;

async function api(path, { method = "GET", token, body } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers["Content-Type"] = "application/json";
    const res = await fetch(`${baseUrl}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = (res.headers.get("content-type") || "").includes("json") ? await res.json() : null;
    return { status: res.status, data };
}

async function createUser(role, extra = {}) {
    const hash = await bcrypt.hash(PASS, 4);
    const email = `${RUN}_${role}_${ids.users.length}@pathway.test`;
    const [r] = await pool.execute(
        `INSERT INTO users (full_name, email, email_verified, email_verified_at, password_hash, role, admin_subrole, is_active, account_status)
         VALUES (?, ?, 1, NOW(), ?, ?, ?, 1, 'active')`,
        [`${role} ${RUN}`, email, hash, role, extra.subrole || null]
    );
    ids.users.push(r.insertId);
    return { id: r.insertId, email };
}

describe("Admin user moderation: suspend, resume and remove", () => {
    before(async () => {
        await ensureBackendInitialized();
        server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        const admin = await createUser("admin", { subrole: "super_admin" });
        adminToken = (await api("/api/auth/admin/login", { method: "POST", body: { email: admin.email, password: PASS } })).data?.token;
        assert.ok(adminToken, "admin login");
    });

    after(async () => {
        try {
            await pool.query(`DELETE FROM payments WHERE user_id IN (?)`, [ids.users]);
            await pool.query(`DELETE FROM appointments WHERE patient_id IN (?)`, [ids.users]);
            await pool.query(`DELETE FROM admin_activity_logs WHERE actor_user_id IN (?)`, [ids.users]);
            await pool.query(`DELETE FROM users WHERE id IN (?)`, [ids.users]);
        } finally {
            server?.close();
            await pool.end();
        }
    });

    it("suspended user is blocked at login and on existing sessions until resumed", async () => {
        const patient = await createUser("patient");
        const token = (await api("/api/auth/login", { method: "POST", body: { email: patient.email, password: PASS } })).data?.token;
        assert.ok(token);

        const suspend = await api(`/api/admin/users/${patient.id}/status`, { method: "PATCH", token: adminToken, body: { account_status: "suspended" } });
        assert.equal(suspend.status, 200);

        const me = await api("/api/auth/me", { token });
        assert.equal(me.status, 403);
        assert.equal(me.data.code, "ACCOUNT_SUSPENDED");

        const login = await api("/api/auth/login", { method: "POST", body: { email: patient.email, password: PASS } });
        assert.equal(login.status, 403);
        assert.equal(login.data.code, "ACCOUNT_SUSPENDED");
        assert.match(login.data.message, /suspended/i);

        const wrongPass = await api("/api/auth/login", { method: "POST", body: { email: patient.email, password: "Wrong!Pass2026" } });
        assert.equal(wrongPass.status, 401, "suspension is not revealed without the right password");

        const resume = await api(`/api/admin/users/${patient.id}/status`, { method: "PATCH", token: adminToken, body: { account_status: "active" } });
        assert.equal(resume.status, 200);
        const again = await api("/api/auth/login", { method: "POST", body: { email: patient.email, password: PASS } });
        assert.equal(again.status, 200);
    });

    it("rejects unknown statuses via validation", async () => {
        const patient = await createUser("patient");
        const bad = await api(`/api/admin/users/${patient.id}/status`, { method: "PATCH", token: adminToken, body: { account_status: "banned" } });
        assert.equal(bad.status, 400);
    });

    it("remove permanently deletes the user with their appointments and payments", async () => {
        const patient = await createUser("patient");
        const doctor = await createUser("doctor");
        const [dp] = await pool.execute(
            `INSERT INTO doctor_profiles (user_id, license_number, consultation_fee, approval_status) VALUES (?, ?, 1000, 'approved')`,
            [doctor.id, `LIC-${RUN}`]
        );
        const [apt] = await pool.execute(
            `INSERT INTO appointments (patient_id, doctor_id, scheduled_at, consultation_mode, status)
             VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 2 DAY), 'online', 'requested')`,
            [patient.id, dp.insertId]
        );
        const [pay] = await pool.execute(
            `INSERT INTO payments (appointment_id, user_id, purpose, amount, currency, payment_method, gateway_mode, status)
             VALUES (?, ?, 'appointment', 1000, 'BDT', 'bkash', 'manual', 'pending')`,
            [apt.insertId, patient.id]
        );

        const token = (await api("/api/auth/login", { method: "POST", body: { email: patient.email, password: PASS } })).data?.token;

        const removeDoctor = await api(`/api/admin/users/${doctor.id}`, { method: "DELETE", token: adminToken });
        assert.equal(removeDoctor.status, 200);
        const [aptRows] = await pool.execute(`SELECT id FROM appointments WHERE id = ?`, [apt.insertId]);
        assert.equal(aptRows.length, 0);
        const [payRows] = await pool.execute(`SELECT id FROM payments WHERE id = ?`, [pay.insertId]);
        assert.equal(payRows.length, 0);

        const remove = await api(`/api/admin/users/${patient.id}`, { method: "DELETE", token: adminToken });
        assert.equal(remove.status, 200);
        const [rows] = await pool.execute(`SELECT id FROM users WHERE id IN (?, ?)`, [patient.id, doctor.id]);
        assert.equal(rows.length, 0);

        const me = await api("/api/auth/me", { token });
        assert.equal(me.status, 401);
        const login = await api("/api/auth/login", { method: "POST", body: { email: patient.email, password: PASS } });
        assert.equal(login.status, 401);

        const again = await api(`/api/admin/users/${patient.id}`, { method: "DELETE", token: adminToken });
        assert.equal(again.status, 404);
    });

    it("a removed doctor with appointments leaves the admin list but keeps the records and can be restored", async () => {
        const patient = await createUser("patient");
        const doctor = await createUser("doctor");
        const [dp] = await pool.execute(
            `INSERT INTO doctor_profiles (user_id, license_number, consultation_fee, approval_status) VALUES (?, ?, 1000, 'approved')`,
            [doctor.id, `LIC-ARC-${RUN}`]
        );
        const [apt] = await pool.execute(
            `INSERT INTO appointments (patient_id, doctor_id, scheduled_at, consultation_mode, status)
             VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 2 DAY), 'online', 'completed')`,
            [patient.id, dp.insertId]
        );
        const listed = async (status) => {
            const res = await api(`/api/admin/doctors?status=${status}`, { token: adminToken });
            assert.equal(res.status, 200);
            return res.data.doctors.some((d) => d.id === dp.insertId);
        };
        const totalDoctors = async () =>
            (await api("/api/admin/dashboard/summary", { token: adminToken })).data.summary.totalDoctors;

        assert.equal(await listed("all"), true);
        const before = await totalDoctors();

        const remove = await api(`/api/admin/doctors/${dp.insertId}`, { method: "DELETE", token: adminToken });
        assert.equal(remove.status, 200);
        assert.equal(remove.data.archived, true);

        assert.equal(await listed("all"), false);
        assert.equal(await listed("suspended"), false);
        assert.equal(await listed("archived"), true);
        assert.equal(await totalDoctors(), before - 1);
        const [aptRows] = await pool.execute(`SELECT id FROM appointments WHERE id = ?`, [apt.insertId]);
        assert.equal(aptRows.length, 1);

        const restore = await api(`/api/admin/doctors/${dp.insertId}/review`, {
            method: "PATCH", token: adminToken, body: { approval_status: "approved" }
        });
        assert.equal(restore.status, 200);
        assert.equal(await listed("all"), true);
        assert.equal(await listed("archived"), false);
    });

    it("a doctor who is only suspended stays in the admin list", async () => {
        const doctor = await createUser("doctor");
        const [dp] = await pool.execute(
            `INSERT INTO doctor_profiles (user_id, license_number, consultation_fee, approval_status) VALUES (?, ?, 1000, 'approved')`,
            [doctor.id, `LIC-SUS-${RUN}`]
        );
        await api(`/api/admin/doctors/${dp.insertId}/review`, {
            method: "PATCH", token: adminToken, body: { approval_status: "suspended" }
        });
        const res = await api("/api/admin/doctors?status=all", { token: adminToken });
        assert.equal(res.data.doctors.some((d) => d.id === dp.insertId), true);
    });

    it("admins cannot be removed through the user endpoint", async () => {
        const otherAdmin = await createUser("admin", { subrole: "moderator" });
        const res = await api(`/api/admin/users/${otherAdmin.id}`, { method: "DELETE", token: adminToken });
        assert.equal(res.status, 404);
    });
});
