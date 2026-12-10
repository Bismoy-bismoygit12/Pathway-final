import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import bcrypt from "bcryptjs";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "pathway-test-secret-key-do-not-use-in-prod";

const { default: app, ensureBackendInitialized } = await import("../src/server.js");
const { default: pool } = await import("../src/config/db.js");
const { issueOtp, OTP_PURPOSES } = await import("../src/services/otpService.js");

const RUN = `otp_${Date.now()}`;
const PASS = "TestPass!2026";
let server;
let baseUrl;
const ids = { users: [] };
let superAdminToken;

async function api(path, { method = "GET", token, body } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers["Content-Type"] = "application/json";
    const res = await fetch(`${baseUrl}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = (res.headers.get("content-type") || "").includes("json") ? await res.json() : null;
    return { status: res.status, data };
}

async function userByEmail(email) {
    const [rows] = await pool.execute(`SELECT id, email_verified FROM users WHERE email = ? LIMIT 1`, [email]);
    if (rows[0] && !ids.users.includes(rows[0].id)) ids.users.push(rows[0].id);
    return rows[0];
}

function wrongCodeFor(code) {
    return code === "000000" ? "111111" : "000000";
}

describe("Email OTP verification: signup and new admin activation", () => {
    before(async () => {
        await ensureBackendInitialized();
        server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;

        const hash = await bcrypt.hash(PASS, 4);
        const email = `${RUN}_super@pathway.test`;
        const [r] = await pool.execute(
            `INSERT INTO users (full_name, email, email_verified, email_verified_at, password_hash, role, admin_subrole, is_active, account_status)
             VALUES ('Super ${RUN}', ?, 1, NOW(), ?, 'admin', 'super_admin', 1, 'active')`,
            [email, hash]
        );
        ids.users.push(r.insertId);
        superAdminToken = (await api("/api/auth/admin/login", { method: "POST", body: { email, password: PASS } })).data?.token;
        assert.ok(superAdminToken, "super admin login");
    });

    after(async () => {
        try {
            if (ids.users.length) {
                await pool.query(`DELETE FROM admin_activity_logs WHERE actor_user_id IN (?)`, [ids.users]);
                await pool.query(`DELETE FROM users WHERE id IN (?)`, [ids.users]);
            }
        } finally {
            server?.close();
            await pool.end();
        }
    });

    it("patient signup stores a 6-digit code (not a link) and the code verifies the account", async () => {
        const email = `${RUN}_patient@pathway.test`;
        const reg = await api("/api/auth/register/patient", {
            method: "POST",
            body: { full_name: "OTP Patient", email, password: PASS }
        });
        assert.equal(reg.status, 201);
        assert.equal(reg.data.requiresEmailVerification, true);
        assert.equal(reg.data.verificationMethod, "otp");

        const user = await userByEmail(email);
        assert.equal(user.email_verified, 0);

        const [codes] = await pool.execute(
            `SELECT purpose, used_at FROM email_otp_codes WHERE user_id = ?`,
            [user.id]
        );
        assert.equal(codes.length, 1);
        assert.equal(codes[0].purpose, OTP_PURPOSES.EMAIL_VERIFY);

        const blocked = await api("/api/auth/login", { method: "POST", body: { email, password: PASS } });
        assert.equal(blocked.status, 403);
        assert.equal(blocked.data.code, "EMAIL_NOT_VERIFIED");

        // Known code for the test (the real one went by email).
        const code = await issueOtp(pool, user.id, OTP_PURPOSES.EMAIL_VERIFY);
        assert.match(code, /^\d{6}$/);

        const badFormat = await api("/api/auth/verify-email-code", { method: "POST", body: { email, code: "12ab" } });
        assert.equal(badFormat.status, 400);

        const wrong = await api("/api/auth/verify-email-code", { method: "POST", body: { email, code: wrongCodeFor(code) } });
        assert.equal(wrong.status, 400);
        assert.equal(wrong.data.code, "OTP_INVALID");
        assert.match(wrong.data.message, /4 attempts left/);

        const ok = await api("/api/auth/verify-email-code", { method: "POST", body: { email, code } });
        assert.equal(ok.status, 200);
        assert.ok(ok.data.token);
        assert.equal(ok.data.user.email_verified, true);

        const replay = await api("/api/auth/verify-email-code", { method: "POST", body: { email, code } });
        assert.equal(replay.status, 400);
        assert.equal(replay.data.code, "ALREADY_VERIFIED");

        const login = await api("/api/auth/login", { method: "POST", body: { email, password: PASS } });
        assert.equal(login.status, 200);
    });

    it("locks a code after 5 wrong attempts and expired codes are rejected", async () => {
        const email = `${RUN}_lock@pathway.test`;
        await api("/api/auth/register/patient", { method: "POST", body: { full_name: "OTP Lock", email, password: PASS } });
        const user = await userByEmail(email);
        const code = await issueOtp(pool, user.id, OTP_PURPOSES.EMAIL_VERIFY);

        for (let i = 0; i < 5; i += 1) {
            await api("/api/auth/verify-email-code", { method: "POST", body: { email, code: wrongCodeFor(code) } });
        }
        const locked = await api("/api/auth/verify-email-code", { method: "POST", body: { email, code } });
        assert.equal(locked.status, 400);
        assert.equal(locked.data.code, "OTP_LOCKED");

        const fresh = await issueOtp(pool, user.id, OTP_PURPOSES.EMAIL_VERIFY);
        await pool.execute(
            `UPDATE email_otp_codes SET expires_at = DATE_SUB(NOW(), INTERVAL 1 MINUTE) WHERE user_id = ? AND used_at IS NULL`,
            [user.id]
        );
        const expired = await api("/api/auth/verify-email-code", { method: "POST", body: { email, code: fresh } });
        assert.equal(expired.status, 400);
        assert.equal(expired.data.code, "OTP_EXPIRED");
    });

    it("a new admin added by the Super Admin must enter the emailed code before signing in", async () => {
        const email = `${RUN}_newadmin@pathway.test`;
        const created = await api("/api/admin/admins", {
            method: "POST",
            token: superAdminToken,
            body: { full_name: "New Admin", email, password: PASS, admin_subrole: "content_manager" }
        });
        assert.equal(created.status, 201);
        assert.equal(created.data.requiresEmailVerification, true);

        const admin = await userByEmail(email);
        assert.equal(admin.email_verified, 0);
        const [codes] = await pool.execute(`SELECT purpose FROM email_otp_codes WHERE user_id = ?`, [admin.id]);
        assert.equal(codes.length, 1);
        assert.equal(codes[0].purpose, OTP_PURPOSES.ADMIN_ACTIVATION);

        const list = await api("/api/admin/admins", { token: superAdminToken });
        const row = list.data.admins.find((a) => a.email === email);
        assert.equal(row.email_verified, false);

        const blocked = await api("/api/auth/admin/login", { method: "POST", body: { email, password: PASS } });
        assert.equal(blocked.status, 403);
        assert.equal(blocked.data.code, "ADMIN_EMAIL_NOT_VERIFIED");

        // Resend from the Admins page issues a new code (email provider isn't configured in tests).
        const resend = await api(`/api/admin/admins/${admin.id}/resend-code`, { method: "POST", token: superAdminToken });
        assert.ok([200, 502].includes(resend.status));

        const code = await issueOtp(pool, admin.id, OTP_PURPOSES.ADMIN_ACTIVATION);

        const wrongPass = await api("/api/auth/admin/verify-code", {
            method: "POST",
            body: { email, password: "Wrong!Pass2026", code }
        });
        assert.equal(wrongPass.status, 401);

        // A signup code can't be used for admin activation.
        const patientEndpoint = await api("/api/auth/verify-email-code", { method: "POST", body: { email, code } });
        assert.equal(patientEndpoint.status, 400);

        const ok = await api("/api/auth/admin/verify-code", { method: "POST", body: { email, password: PASS, code } });
        assert.equal(ok.status, 200);
        assert.ok(ok.data.token);
        assert.equal(ok.data.user.admin_subrole, "content_manager");

        const login = await api("/api/auth/admin/login", { method: "POST", body: { email, password: PASS } });
        assert.equal(login.status, 200);

        const resendAfter = await api(`/api/admin/admins/${admin.id}/resend-code`, { method: "POST", token: superAdminToken });
        assert.equal(resendAfter.status, 400);
    });
});
