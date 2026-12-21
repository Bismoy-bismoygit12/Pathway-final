import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import bcrypt from "bcryptjs";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "pathway-test-secret-key-do-not-use-in-prod";

const { default: app, ensureBackendInitialized } = await import("../src/server.js");
const { default: pool } = await import("../src/config/db.js");
const { initializeSuperAdmin } = await import("../src/services/superAdminInit.js");

const RUN_ID = `qa_${Date.now()}`;
const ADMIN_EMAIL = `${RUN_ID}_admin@pathway.test`;
const ADMIN_PASS = "AdminPass!2026";
const PATIENT_EMAIL = `${RUN_ID}_patient@pathway.test`;
const PATIENT_PASS = "PatientPass!2026";
const DOCTOR_EMAIL = `${RUN_ID}_doctor@pathway.test`;
const DOCTOR_PASS = "DoctorPass!2026";
const DOCTOR_LICENSE = `BMDC-${Date.now()}`;

let server;
let baseUrl;
let adminToken;
let adminUserId;
let patientToken;
let patientUserId;
let doctorUserId;
let doctorProfileId;
let doctorToken;
let createdReportId;
let createdAppointmentId;
const uploadedPrivateFilesToDelete = [];

async function apiFetch(urlPath, { method = "GET", token = null, body = null, headers = {} } = {}) {
    const reqHeaders = { ...headers };
    if (token) {
        reqHeaders.Authorization = `Bearer ${token}`;
    }

    let reqBody = body;
    if (body && !(body instanceof FormData) && typeof body === "object") {
        reqHeaders["Content-Type"] = "application/json";
        reqBody = JSON.stringify(body);
    }

    const res = await fetch(`${baseUrl}${urlPath}`, {
        method,
        headers: reqHeaders,
        body: reqBody
    });

    const contentType = res.headers.get("content-type") || "";
    const parsed = contentType.includes("application/json")
        ? await res.json().catch(() => null)
        : await res.arrayBuffer();

    return { status: res.status, headers: res.headers, data: parsed };
}

describe("Pathway Backend Full-Stack API Integration Tests", () => {
    let originalAboutSection = null;
    let originalEmailGateway = null;
    let baselineRevisionId = 0;
    let baselineLogId = 0;

    before(async () => {
        await ensureBackendInitialized();

        const [[revMax]] = await pool.query("SELECT COALESCE(MAX(id), 0) AS maxId FROM cms_revisions");
        baselineRevisionId = Number(revMax.maxId || 0);
        const [[logMax]] = await pool.query("SELECT COALESCE(MAX(id), 0) AS maxId FROM admin_activity_logs");
        baselineLogId = Number(logMax.maxId || 0);

        const [aboutRows] = await pool.query(
            "SELECT draft_json, published_json, has_unpublished_changes, is_enabled, display_order, last_saved_draft_at, last_published_at, last_published_by FROM cms_sections WHERE section_key = 'about' LIMIT 1"
        );
        originalAboutSection = aboutRows[0] || null;

        const [gatewayRows] = await pool.query(
            "SELECT setting_value, updated_by FROM platform_settings WHERE setting_key = 'email_gateway' LIMIT 1"
        );
        originalEmailGateway = gatewayRows[0] || null;

        server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
    });

    after(async () => {
        try {
            // Restore original 'about' CMS section if modified
            if (originalAboutSection) {
                const draftStr =
                    typeof originalAboutSection.draft_json === "string"
                        ? originalAboutSection.draft_json
                        : JSON.stringify(originalAboutSection.draft_json);
                const pubStr =
                    typeof originalAboutSection.published_json === "string"
                        ? originalAboutSection.published_json
                        : JSON.stringify(originalAboutSection.published_json);
                await pool.execute(
                    `UPDATE cms_sections
                     SET draft_json = ?, published_json = ?, has_unpublished_changes = ?,
                         is_enabled = ?, display_order = ?, last_saved_draft_at = ?,
                         last_published_at = ?, last_published_by = ?
                     WHERE section_key = 'about'`,
                    [
                        draftStr,
                        pubStr,
                        originalAboutSection.has_unpublished_changes,
                        originalAboutSection.is_enabled,
                        originalAboutSection.display_order,
                        originalAboutSection.last_saved_draft_at,
                        originalAboutSection.last_published_at,
                        originalAboutSection.last_published_by
                    ]
                );
            }

            if (originalEmailGateway) {
                const gwStr =
                    typeof originalEmailGateway.setting_value === "string"
                        ? originalEmailGateway.setting_value
                        : JSON.stringify(originalEmailGateway.setting_value);
                await pool.execute(
                    `INSERT INTO platform_settings (setting_key, setting_value, updated_by)
                     VALUES ('email_gateway', ?, ?)
                     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
                    [gwStr, originalEmailGateway.updated_by]
                );
            } else {
                await pool.execute("DELETE FROM platform_settings WHERE setting_key = 'email_gateway'");
            }

            if (createdReportId) {
                const [repRows] = await pool.execute(
                    "SELECT storage_path FROM medical_reports WHERE id = ?",
                    [createdReportId]
                );
                for (const r of repRows) {
                    if (r.storage_path) {
                        uploadedPrivateFilesToDelete.push(
                            path.resolve(process.cwd(), "private_uploads", r.storage_path)
                        );
                    }
                }
                await pool.execute("DELETE FROM report_doctor_shares WHERE report_id = ?", [createdReportId]);
                await pool.execute("DELETE FROM medical_reports WHERE id = ?", [createdReportId]);
            }

            if (createdAppointmentId) {
                await pool.execute("DELETE FROM payments WHERE appointment_id = ?", [createdAppointmentId]);
                await pool.execute("DELETE FROM appointments WHERE id = ?", [createdAppointmentId]);
            }

            const emails = [
                ADMIN_EMAIL,
                PATIENT_EMAIL,
                DOCTOR_EMAIL,
                `${RUN_ID}_dev_patient@pathway.test`,
                `${RUN_ID}_dev_doctor@pathway.test`
            ];
            const [userRows] = await pool.query(
                `SELECT id FROM users WHERE email IN (?, ?, ?, ?, ?)`,
                emails
            );
            const userIds = userRows.map((u) => u.id);

            if (userIds.length > 0) {
                const placeholders = userIds.map(() => "?").join(",");
                const [devDpRows] = await pool.query(
                    `SELECT id FROM doctor_profiles WHERE user_id IN (${placeholders})`,
                    userIds
                );
                const allDpIds = Array.from(
                    new Set([
                        ...(doctorProfileId ? [doctorProfileId] : []),
                        ...devDpRows.map((r) => r.id)
                    ])
                );
                for (const dpId of allDpIds) {
                    await pool.execute("DELETE FROM doctor_availability WHERE doctor_id = ?", [dpId]);
                    await pool.execute("DELETE FROM doctor_documents WHERE doctor_id = ?", [dpId]);
                    await pool.execute("DELETE FROM doctor_specialties WHERE doctor_id = ?", [dpId]);
                    await pool.execute("DELETE FROM doctor_profiles WHERE id = ?", [dpId]);
                }
                await pool.execute(
                    `DELETE FROM email_verification_tokens WHERE user_id IN (${placeholders})`,
                    userIds
                );
                await pool.execute(
                    `DELETE FROM password_reset_tokens WHERE user_id IN (${placeholders})`,
                    userIds
                );
                await pool.execute(`DELETE FROM notifications WHERE user_id IN (${placeholders})`, userIds);
                await pool.execute(`DELETE FROM mood_checkins WHERE user_id IN (${placeholders})`, userIds);
                await pool.execute(`DELETE FROM users WHERE id IN (${placeholders})`, userIds);
            }

            if (baselineRevisionId > 0) {
                await pool.execute("DELETE FROM cms_revisions WHERE id > ?", [baselineRevisionId]);
            }
            if (baselineLogId > 0) {
                await pool.execute("DELETE FROM admin_activity_logs WHERE id > ?", [baselineLogId]);
            }

            for (const filePath of uploadedPrivateFilesToDelete) {
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            }
        } finally {
            if (server) {
                await new Promise((resolve) => server.close(resolve));
            }
            await pool.end();
        }
    });

    it("1. Health, DB health, and local dev CORS origins (e.g. localhost:3001) succeed", async () => {
        const health = await apiFetch("/api/health");
        assert.equal(health.status, 200);
        assert.equal(health.data.success, true);
        assert.equal(health.data.database, "connected");

        const corsRes = await apiFetch("/api/health", {
            headers: { Origin: "http://localhost:3001" }
        });
        assert.equal(corsRes.status, 200);
        assert.equal(corsRes.headers.get("access-control-allow-origin"), "http://localhost:3001");

        const dbHealth = await apiFetch("/api/db-health");
        assert.equal(dbHealth.status, 200);
        assert.equal(dbHealth.data.success, true);
        assert.equal(dbHealth.data.database, "pathway_healthcare");
    });

    it("2. Super Admin bootstrap creates from env without overwriting existing passwords", async () => {
        const prevEmail = process.env.SUPER_ADMIN_EMAIL;
        const prevHash = process.env.SUPER_ADMIN_PASSWORD_HASH;

        try {
            const firstHash = await bcrypt.hash(ADMIN_PASS, 10);
            process.env.SUPER_ADMIN_EMAIL = ADMIN_EMAIL;
            process.env.SUPER_ADMIN_PASSWORD_HASH = firstHash;

            const firstInit = await initializeSuperAdmin();
            assert.equal(firstInit.initialized, true);
            assert.equal(firstInit.created, true);
            adminUserId = firstInit.userId;

            // Attempt second startup with a different password hash: must NOT overwrite
            const differentHash = await bcrypt.hash("DifferentPassword!99", 10);
            process.env.SUPER_ADMIN_PASSWORD_HASH = differentHash;
            const secondInit = await initializeSuperAdmin();
            assert.equal(secondInit.initialized, true);
            assert.equal(secondInit.created, false);

            const [rows] = await pool.execute("SELECT password_hash FROM users WHERE id = ?", [adminUserId]);
            assert.equal(rows[0].password_hash, firstHash);

            // Private admin login succeeds
            const loginRes = await apiFetch("/api/auth/admin/login", {
                method: "POST",
                body: { email: ADMIN_EMAIL, password: ADMIN_PASS }
            });
            assert.equal(loginRes.status, 200);
            assert.equal(loginRes.data.success, true);
            assert.equal(loginRes.data.user.admin_subrole, "super_admin");
            adminToken = loginRes.data.token;

            // Regular patient login endpoint blocks admins
            const regularAdminTry = await apiFetch("/api/auth/login", {
                method: "POST",
                body: { email: ADMIN_EMAIL, password: ADMIN_PASS }
            });
            assert.equal(regularAdminTry.status, 403);
        } finally {
            process.env.SUPER_ADMIN_EMAIL = prevEmail;
            process.env.SUPER_ADMIN_PASSWORD_HASH = prevHash;
        }
    });

    it("3. Patient registration requires email verification before login and single-use token works", async () => {
        const regRes = await apiFetch("/api/auth/register/patient", {
            method: "POST",
            body: {
                full_name: "QA Test Patient",
                email: PATIENT_EMAIL,
                password: PATIENT_PASS,
                city: "Dhaka"
            }
        });
        assert.equal(regRes.status, 201);
        assert.equal(regRes.data.requiresEmailVerification, true);

        const [uRows] = await pool.execute(
            "SELECT id, email_verified FROM users WHERE email = ? LIMIT 1",
            [PATIENT_EMAIL]
        );
        assert.equal(uRows.length, 1);
        assert.equal(uRows[0].email_verified, 0);
        patientUserId = uRows[0].id;

        // Unverified login blocked with 403 EMAIL_NOT_VERIFIED
        const unverifiedLogin = await apiFetch("/api/auth/login", {
            method: "POST",
            body: { email: PATIENT_EMAIL, password: PATIENT_PASS }
        });
        assert.equal(unverifiedLogin.status, 403);
        assert.equal(unverifiedLogin.data.code, "EMAIL_NOT_VERIFIED");

        // Expired verification token is rejected
        const expiredRaw = crypto.randomBytes(24).toString("hex");
        const expiredHash = crypto.createHash("sha256").update(expiredRaw).digest("hex");
        await pool.execute(
            "INSERT INTO email_verification_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_SUB(NOW(), INTERVAL 1 HOUR))",
            [patientUserId, expiredHash]
        );
        const expiredRes = await apiFetch(`/api/auth/verify-email?token=${expiredRaw}`);
        assert.equal(expiredRes.status, 400);
        assert.equal(expiredRes.data.code, "TOKEN_EXPIRED");

        // Issue known raw verification token for deterministic verification test
        const rawToken = crypto.randomBytes(24).toString("hex");
        const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
        await pool.execute(
            "INSERT INTO email_verification_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))",
            [patientUserId, tokenHash]
        );

        const verifyRes = await apiFetch(`/api/auth/verify-email?token=${rawToken}`);
        assert.equal(verifyRes.status, 200);
        assert.equal(verifyRes.data.success, true);
        assert.ok(verifyRes.data.token);

        // Single-use token replay fails
        const replayRes = await apiFetch(`/api/auth/verify-email?token=${rawToken}`);
        assert.equal(replayRes.status, 400);

        // Now login succeeds
        const loginRes = await apiFetch("/api/auth/login", {
            method: "POST",
            body: { email: PATIENT_EMAIL, password: PATIENT_PASS }
        });
        assert.equal(loginRes.status, 200);
        patientToken = loginRes.data.token;

        // Patient is forbidden from admin endpoints & admin login
        const patientAdminApi = await apiFetch("/api/admin/dashboard/summary", { token: patientToken });
        assert.equal(patientAdminApi.status, 403);

        const patientAdminLogin = await apiFetch("/api/auth/admin/login", {
            method: "POST",
            body: { email: PATIENT_EMAIL, password: PATIENT_PASS }
        });
        assert.equal(patientAdminLogin.status, 401);

        // Verified patient can update personal profile in MySQL
        const profUpdate = await apiFetch("/api/users/profile", {
            method: "PATCH",
            token: patientToken,
            body: { full_name: "QA Updated Patient", city: "Chattogram" }
        });
        assert.equal(profUpdate.status, 200);
        assert.equal(profUpdate.data.user.full_name, "QA Updated Patient");
        assert.equal(profUpdate.data.user.city, "Chattogram");

        // Zod validation: phone must be an 11 digit Bangladeshi mobile number
        const longPhone = await apiFetch("/api/users/profile", {
            method: "PATCH",
            token: patientToken,
            body: { phone: "017123456789" }
        });
        assert.equal(longPhone.status, 400);
        assert.ok(longPhone.data.errors.phone);

        const badPhone = await apiFetch("/api/users/profile", {
            method: "PATCH",
            token: patientToken,
            body: { phone: "12345" }
        });
        assert.equal(badPhone.status, 400);

        const uniquePhone = `017${String(Date.now()).slice(-8)}`;
        const goodPhone = await apiFetch("/api/users/profile", {
            method: "PATCH",
            token: patientToken,
            body: { phone: `+88 ${uniquePhone}` }
        });
        assert.equal(goodPhone.status, 200);
        assert.equal(goodPhone.data.user.phone, uniquePhone);

        // Trusted contacts ("Message my trusted contact"): add, list, validate, limit, delete
        const noContacts = await apiFetch("/api/users/trusted-contacts", { token: patientToken });
        assert.equal(noContacts.status, 200);
        assert.deepEqual(noContacts.data.contacts, []);

        const badContact = await apiFetch("/api/users/trusted-contacts", {
            method: "POST",
            token: patientToken,
            body: { name: "A", phone: "123" }
        });
        assert.equal(badContact.status, 400);
        assert.ok(badContact.data.errors.phone);

        const added = await apiFetch("/api/users/trusted-contacts", {
            method: "POST",
            token: patientToken,
            body: { name: "Rahim Uddin", relationship: "Brother", phone: "+880 1812-345678" }
        });
        assert.equal(added.status, 201);
        assert.equal(added.data.contact.phone, "01812345678");
        assert.equal(added.data.contact.relationship, "Brother");

        for (const n of [2, 3]) {
            const more = await apiFetch("/api/users/trusted-contacts", {
                method: "POST",
                token: patientToken,
                body: { name: `Friend ${n}`, phone: `0171234567${n}` }
            });
            assert.equal(more.status, 201);
        }
        const tooMany = await apiFetch("/api/users/trusted-contacts", {
            method: "POST",
            token: patientToken,
            body: { name: "Friend 4", phone: "01712345674" }
        });
        assert.equal(tooMany.status, 400);

        const listed = await apiFetch("/api/users/trusted-contacts", { token: patientToken });
        assert.equal(listed.data.contacts.length, 3);
        assert.equal(listed.data.contacts[0].name, "Rahim Uddin");

        const removed = await apiFetch(`/api/users/trusted-contacts/${added.data.contact.id}`, {
            method: "DELETE",
            token: patientToken
        });
        assert.equal(removed.status, 200);
        const removedAgain = await apiFetch(`/api/users/trusted-contacts/${added.data.contact.id}`, {
            method: "DELETE",
            token: patientToken
        });
        assert.equal(removedAgain.status, 404);

        const badEmailReg = await apiFetch("/api/auth/register/patient", {
            method: "POST",
            body: { full_name: "X Y", email: "not-an-email", password: "short" }
        });
        assert.equal(badEmailReg.status, 400);
        assert.ok(badEmailReg.data.errors.email);
        assert.ok(badEmailReg.data.errors.password);
    });

    it("4. Doctor registration enforces admin approval before public listing and clinical portal", async () => {
        const regRes = await apiFetch("/api/auth/register/doctor", {
            method: "POST",
            body: {
                full_name: "Dr. QA Psychiatrist",
                email: DOCTOR_EMAIL,
                password: DOCTOR_PASS,
                license_number: DOCTOR_LICENSE,
                qualifications: "MBBS, FCPS",
                hospital: "Pathway QA Hospital",
                city: "Dhaka",
                experience_years: 6,
                consultation_fee: 1800,
                consultation_type: "both"
            }
        });
        assert.equal(regRes.status, 201);
        assert.equal(regRes.data.requiresEmailVerification, true);

        const [docRows] = await pool.execute(
            "SELECT u.id AS userId, dp.id AS dpId, dp.approval_status FROM users u JOIN doctor_profiles dp ON dp.user_id = u.id WHERE u.email = ? LIMIT 1",
            [DOCTOR_EMAIL]
        );
        assert.equal(docRows.length, 1);
        assert.equal(docRows[0].approval_status, "pending");
        doctorUserId = docRows[0].userId;
        doctorProfileId = docRows[0].dpId;

        // Public doctors endpoint must NOT expose unapproved pending doctor
        const pubDocsBefore = await apiFetch("/api/doctors");
        assert.equal(pubDocsBefore.status, 200);
        const foundBefore = (pubDocsBefore.data.doctors || []).find(
            (d) => Number(d.numericId) === doctorProfileId || String(d.id) === String(doctorProfileId)
        );
        assert.equal(foundBefore, undefined);

        // Verify doctor email in DB & login
        await pool.execute("UPDATE users SET email_verified = 1, email_verified_at = NOW() WHERE id = ?", [doctorUserId]);
        const docLogin = await apiFetch("/api/auth/login", {
            method: "POST",
            body: { email: DOCTOR_EMAIL, password: DOCTOR_PASS }
        });
        assert.equal(docLogin.status, 200);
        doctorToken = docLogin.data.token;

        // Pending doctor can check own profile but cannot access clinical appointments
        const docMe = await apiFetch("/api/doctor/me/profile", { token: doctorToken });
        assert.equal(docMe.status, 200);
        const docAptsBlocked = await apiFetch("/api/doctor/me/appointments", { token: doctorToken });
        assert.equal(docAptsBlocked.status, 403);
        assert.equal(docAptsBlocked.data.code, "DOCTOR_NOT_APPROVED");

        // Admin approves doctor & configures availability
        const approveRes = await apiFetch(`/api/admin/doctors/${doctorProfileId}/review`, {
            method: "PATCH",
            token: adminToken,
            body: { approval_status: "approved", review_notes: "Verified QA credentials." }
        });
        assert.equal(approveRes.status, 200);

        const availRes = await apiFetch(`/api/admin/doctors/${doctorProfileId}/availability`, {
            method: "PUT",
            token: adminToken,
            body: {
                slots: [
                    {
                        day_of_week: "monday",
                        start_time: "09:00",
                        end_time: "11:00",
                        slot_duration_minutes: 30,
                        consultation_mode: "online",
                        is_available: true
                    }
                ]
            }
        });
        assert.equal(availRes.status, 200);

        // Now doctor appears in public listing & can open clinical portal
        const pubDocsAfter = await apiFetch("/api/doctors");
        const foundAfter = (pubDocsAfter.data.doctors || []).find(
            (d) => Number(d.numericId) === doctorProfileId || String(d.id) === String(doctorProfileId)
        );
        assert.ok(foundAfter);

        const slotsRes = await apiFetch(`/api/doctors/${doctorProfileId}/slots`);
        assert.equal(slotsRes.status, 200);
        assert.ok(Array.isArray(slotsRes.data.slots));

        const docAptsAllowed = await apiFetch("/api/doctor/me/appointments", { token: doctorToken });
        assert.equal(docAptsAllowed.status, 200);
    });

    it("5. Appointment booking & private medical report sharing enforce patient/doctor authorization", async () => {
        // Patient books appointment with newly approved doctor
        const bookRes = await apiFetch("/api/appointments", {
            method: "POST",
            token: patientToken,
            body: {
                doctorId: doctorProfileId,
                date: "2030-05-20",
                time: "10:00 AM",
                mode: "online",
                concerns: "Sleep support",
                consentToShareData: 1,
                paymentMethod: "bkash"
            }
        });
        assert.equal(bookRes.status, 201);
        createdAppointmentId = bookRes.data.appointment.numericId;

        // Patient uploads a small valid PNG medical report
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
            0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde
        ]);
        const form = new FormData();
        form.append("title", "QA Sleep Lab Scan");
        form.append("reportType", "Lab Result");
        form.append("file", new Blob([pngHeader], { type: "image/png" }), "qa-report.png");

        const uploadRes = await apiFetch("/api/reports", {
            method: "POST",
            token: patientToken,
            body: form
        });
        assert.equal(uploadRes.status, 201);
        createdReportId = uploadRes.data.report.numericId;

        // Doctor CANNOT read unshared report -> 403
        const doctorDenied = await apiFetch(`/api/doctor/me/reports/${createdReportId}/file`, {
            token: doctorToken
        });
        assert.equal(doctorDenied.status, 403);

        // Patient shares report with doctor -> Doctor gets 200
        const shareRes = await apiFetch(`/api/reports/${createdReportId}/share`, {
            method: "PATCH",
            token: patientToken,
            body: { doctorId: doctorProfileId }
        });
        assert.equal(shareRes.status, 200);
        assert.equal(shareRes.data.shared, true);

        const doctorAllowed = await apiFetch(`/api/doctor/me/reports/${createdReportId}/file`, {
            token: doctorToken
        });
        assert.equal(doctorAllowed.status, 200);

        // Patient revokes share -> Doctor gets 403 again
        const unshareRes = await apiFetch(`/api/reports/${createdReportId}/share`, {
            method: "PATCH",
            token: patientToken,
            body: { doctorId: doctorProfileId }
        });
        assert.equal(unshareRes.status, 200);
        assert.equal(unshareRes.data.shared, false);

        const doctorDeniedAgain = await apiFetch(`/api/doctor/me/reports/${createdReportId}/file`, {
            token: doctorToken
        });
        assert.equal(doctorDeniedAgain.status, 403);
    });

    it("5b. Video call tokens are issued only to the appointment's patient and doctor", async () => {
        const saved = {
            url: process.env.LIVEKIT_URL,
            key: process.env.LIVEKIT_API_KEY,
            secret: process.env.LIVEKIT_API_SECRET
        };
        process.env.LIVEKIT_URL = "wss://test.livekit.cloud";
        process.env.LIVEKIT_API_KEY = "test-key";
        process.env.LIVEKIT_API_SECRET = "test-secret-that-is-long-enough-1234567890";
        try {
            const decode = (jwt) => JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString());

            const patientRes = await apiFetch("/api/video/token", {
                method: "POST",
                token: patientToken,
                body: { appointmentId: `apt-${createdAppointmentId}` }
            });
            assert.equal(patientRes.status, 200);
            assert.equal(patientRes.data.url, "wss://test.livekit.cloud");
            assert.equal(patientRes.data.role, "patient");
            const pClaims = decode(patientRes.data.token);
            assert.equal(pClaims.video.room, `pathway-apt-${createdAppointmentId}`);
            assert.equal(pClaims.video.roomJoin, true);
            assert.equal(pClaims.sub, `patient-${patientUserId}`);

            const doctorRes = await apiFetch("/api/video/token", {
                method: "POST",
                token: doctorToken,
                body: { appointmentId: createdAppointmentId }
            });
            assert.equal(doctorRes.status, 200);
            assert.equal(doctorRes.data.role, "doctor");
            assert.equal(decode(doctorRes.data.token).video.room, `pathway-apt-${createdAppointmentId}`);

            // Admins (or anyone not on the appointment) cannot get into the room
            const adminRes = await apiFetch("/api/video/token", {
                method: "POST",
                token: adminToken,
                body: { appointmentId: createdAppointmentId }
            });
            assert.equal(adminRes.status, 403);

            const missingRes = await apiFetch("/api/video/token", {
                method: "POST",
                token: patientToken,
                body: { appointmentId: 999999999 }
            });
            assert.equal(missingRes.status, 404);

            const anonRes = await apiFetch("/api/video/token", {
                method: "POST",
                body: { appointmentId: createdAppointmentId }
            });
            assert.equal(anonRes.status, 401);
        } finally {
            for (const [k, v] of [["LIVEKIT_URL", saved.url], ["LIVEKIT_API_KEY", saved.key], ["LIVEKIT_API_SECRET", saved.secret]]) {
                if (v === undefined) delete process.env[k];
                else process.env[k] = v;
            }
        }
    });

    it("6. CMS draft, public filtering, publish, and revision rollback work end-to-end", async () => {
        const marker = `QA_MARKER_${Date.now()}`;
        const originalDraftRes = await apiFetch("/api/admin/cms/sections/about", { token: adminToken });
        assert.equal(originalDraftRes.status, 200);
        const origPublished = originalDraftRes.data.section.published;
        const firstRevId = originalDraftRes.data.revisions?.[0]?.id;

        // Save draft with marker -> must NOT appear in public CMS
        const draftPayload = { ...origPublished, heroTitle: marker };
        const saveDraft = await apiFetch("/api/admin/cms/sections/about/draft", {
            method: "PUT",
            token: adminToken,
            body: { content: draftPayload }
        });
        assert.equal(saveDraft.status, 200);

        const pubBefore = await apiFetch("/api/cms/public/about");
        assert.equal(pubBefore.status, 200);
        assert.notEqual(pubBefore.data.data.heroTitle, marker);

        // Admin preview DOES see draft marker
        const previewRes = await apiFetch("/api/cms/public/about?preview=1", { token: adminToken });
        assert.equal(previewRes.status, 200);
        assert.equal(previewRes.data.preview, true);
        assert.equal(previewRes.data.data.heroTitle, marker);

        // Unauthenticated ?preview=1 must ignore preview flag
        const anonPreview = await apiFetch("/api/cms/public/about?preview=1");
        assert.equal(anonPreview.status, 200);
        assert.equal(anonPreview.data.preview, false);
        assert.notEqual(anonPreview.data.data.heroTitle, marker);

        // Publish draft -> public now sees marker
        const pubSave = await apiFetch("/api/admin/cms/sections/about/publish", {
            method: "POST",
            token: adminToken,
            body: { summary: "QA test publish" }
        });
        assert.equal(pubSave.status, 200);

        const pubAfter = await apiFetch("/api/cms/public/about");
        assert.equal(pubAfter.data.data.heroTitle, marker);

        // Rollback if an earlier revision existed
        if (firstRevId) {
            const rbRes = await apiFetch(`/api/admin/cms/sections/about/rollback/${firstRevId}`, {
                method: "POST",
                token: adminToken
            });
            assert.equal(rbRes.status, 200);
        }

        // Upload custom hero image -> fetch publicly -> clean up media asset
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
            0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde
        ]);
        const mediaForm = new FormData();
        mediaForm.append("category", "hero");
        mediaForm.append("alt_text_en", "QA Custom Hero Slide");
        mediaForm.append("file", new Blob([pngHeader], { type: "image/png" }), "qa-hero-slide.png");

        const uploadMediaRes = await apiFetch("/api/admin/media/upload", {
            method: "POST",
            token: adminToken,
            body: mediaForm
        });
        assert.equal(uploadMediaRes.status, 201);
        const uploadedUrl = uploadMediaRes.data.asset.url;
        const uploadedId = uploadMediaRes.data.asset.id;
        assert.ok(uploadedUrl.startsWith("/uploads/media/") || uploadedUrl.startsWith("https://"));

        if (uploadedUrl.startsWith("/uploads/media/")) {
            const staticFetch = await fetch(`${baseUrl}${uploadedUrl}`);
            assert.equal(staticFetch.status, 200);
        }

        const delMediaRes = await apiFetch(`/api/admin/media/${uploadedId}`, {
            method: "DELETE",
            token: adminToken
        });
        assert.equal(delMediaRes.status, 200);
    });

    it("7. Admin analytics, summary, and platform settings validation respond safely", async () => {
        const summaryRes = await apiFetch("/api/admin/dashboard/summary", { token: adminToken });
        assert.equal(summaryRes.status, 200);
        assert.ok(typeof summaryRes.data.summary.totalUsers === "number");
        assert.ok(typeof summaryRes.data.summary.approvedDoctors === "number");

        const analyticsRes = await apiFetch("/api/admin/analytics/growth", { token: adminToken });
        assert.equal(analyticsRes.status, 200);
        assert.ok(Array.isArray(analyticsRes.data.analytics.monthlySeries));
        assert.ok(Array.isArray(analyticsRes.data.analytics.appointmentsByStatus));
        assert.ok(Array.isArray(analyticsRes.data.analytics.doctorsByStatus));

        const badSettings = await apiFetch("/api/admin/settings", {
            method: "PUT",
            token: adminToken,
            body: { supportEmail: "not-an-email" }
        });
        assert.equal(badSettings.status, 400);

        // Dynamic Email Gateway settings validation, AES-256 secret masking, and partial update preservation
        const badProvider = await apiFetch("/api/admin/settings/email-gateway", {
            method: "PUT",
            token: adminToken,
            body: { provider: "unknown_provider" }
        });
        assert.equal(badProvider.status, 400);

        const badWebhook = await apiFetch("/api/admin/settings/email-gateway", {
            method: "PUT",
            token: adminToken,
            body: { provider: "webhook", webhookUrl: "http://169.254.169.254/latest" }
        });
        assert.equal(badWebhook.status, 400);

        const saveGatewayRes = await apiFetch("/api/admin/settings/email-gateway", {
            method: "PUT",
            token: adminToken,
            body: {
                provider: "resend",
                fromEmail: "noreply@pathway.test",
                fromName: "Pathway QA",
                apiKey: "re_test_secret_key_987654"
            }
        });
        assert.equal(saveGatewayRes.status, 200);
        assert.equal(saveGatewayRes.data.gateway.provider, "resend");
        assert.equal(saveGatewayRes.data.gateway.hasApiKey, true);
        assert.equal(saveGatewayRes.data.gateway.apiKey, undefined);
        assert.ok(!JSON.stringify(saveGatewayRes.data).includes("re_test_secret_key_987654"));

        // Partial update without apiKey preserves previously saved encrypted apiKey
        const partialRes = await apiFetch("/api/admin/settings/email-gateway", {
            method: "PUT",
            token: adminToken,
            body: { fromName: "Pathway QA Updated" }
        });
        assert.equal(partialRes.status, 200);
        assert.equal(partialRes.data.gateway.fromName, "Pathway QA Updated");
        assert.equal(partialRes.data.gateway.hasApiKey, true);
    });

    it("8. Gemini chat endpoint validates input, protects API key, and handles missing/invalid keys safely", async () => {
        const emptyChat = await apiFetch("/api/chat/message", {
            method: "POST",
            body: { message: "   " }
        });
        assert.equal(emptyChat.status, 400);

        if (!process.env.GEMINI_API_KEY) {
            const unconfiguredChat = await apiFetch("/api/chat/message", {
                method: "POST",
                body: { message: "How can I manage evening anxiety?" }
            });
            assert.equal(unconfiguredChat.status, 503);
            assert.equal(unconfiguredChat.data.success, false);
        }

        // Verify invalid API key error never exposes the key string
        const prevKey = process.env.GEMINI_API_KEY;
        const fakeSecret = "AIzaSyFAKE_TEST_SECRET_DO_NOT_LEAK";
        try {
            process.env.GEMINI_API_KEY = fakeSecret;
            const badKeyChat = await apiFetch("/api/chat/message", {
                method: "POST",
                body: { message: "Hello Pathway AI" }
            });
            assert.ok([429, 502, 503, 504].includes(badKeyChat.status));
            assert.equal(badKeyChat.data.success, false);
            assert.equal(JSON.stringify(badKeyChat.data).includes(fakeSecret), false);
        } finally {
            if (prevKey === undefined) {
                delete process.env.GEMINI_API_KEY;
            } else {
                process.env.GEMINI_API_KEY = prevKey;
            }
        }
    });

    it("9. Dev-only email verification bypass works only when NODE_ENV=development & SKIP_EMAIL_VERIFICATION=true", async () => {
        const prevEnv = process.env.NODE_ENV;
        const prevSkip = process.env.SKIP_EMAIL_VERIFICATION;
        const devPatientEmail = `${RUN_ID}_dev_patient@pathway.test`;
        const devDoctorEmail = `${RUN_ID}_dev_doctor@pathway.test`;

        try {
            // A) Development bypass enabled
            process.env.NODE_ENV = "development";
            process.env.SKIP_EMAIL_VERIFICATION = "true";

            const cfgDev = await apiFetch("/api/auth/verification-config");
            assert.equal(cfgDev.status, 200);
            assert.equal(cfgDev.data.emailVerificationRequired, false);

            // Patient registers in dev bypass -> email_verified remains 0, no fake verification claimed
            const devPatReg = await apiFetch("/api/auth/register/patient", {
                method: "POST",
                body: {
                    full_name: "Dev Bypass Patient",
                    email: devPatientEmail,
                    password: PATIENT_PASS
                }
            });
            assert.equal(devPatReg.status, 201);
            assert.equal(devPatReg.data.requiresEmailVerification, false);

            const [patRows] = await pool.execute(
                "SELECT id, email_verified FROM users WHERE email = ? LIMIT 1",
                [devPatientEmail]
            );
            assert.equal(patRows[0].email_verified, 0);
            const devPatientId = patRows[0].id;

            // Patient logs in immediately without email verification
            const devPatLogin = await apiFetch("/api/auth/login", {
                method: "POST",
                body: { email: devPatientEmail, password: PATIENT_PASS }
            });
            assert.equal(devPatLogin.status, 200);
            assert.ok(devPatLogin.data.token);

            // Patient can access protected verified routes in dev bypass
            const devPatApts = await apiFetch("/api/appointments/my", { token: devPatLogin.data.token });
            assert.equal(devPatApts.status, 200);

            // Incorrect password still rejected in dev bypass
            const wrongPw = await apiFetch("/api/auth/login", {
                method: "POST",
                body: { email: devPatientEmail, password: "WrongPassword!1" }
            });
            assert.equal(wrongPw.status, 401);

            // Doctor registers in dev bypass -> email_verified=0, approval_status='pending'
            const devDocReg = await apiFetch("/api/auth/register/doctor", {
                method: "POST",
                body: {
                    full_name: "Dr. Dev Bypass",
                    email: devDoctorEmail,
                    password: DOCTOR_PASS,
                    license_number: `DEV-${Date.now()}`,
                    qualifications: "MBBS",
                    hospital: "Pathway Dev Clinic"
                }
            });
            assert.equal(devDocReg.status, 201);
            assert.equal(devDocReg.data.requiresEmailVerification, false);
            assert.equal(devDocReg.data.approval_status, "pending");

            // Unverified doctor logs in, can view own profile, but clinical portal remains blocked until admin approval
            const devDocLogin = await apiFetch("/api/auth/login", {
                method: "POST",
                body: { email: devDoctorEmail, password: DOCTOR_PASS }
            });
            assert.equal(devDocLogin.status, 200);

            const docClinicalBlocked = await apiFetch("/api/doctor/me/appointments", {
                token: devDocLogin.data.token
            });
            assert.equal(docClinicalBlocked.status, 403);
            assert.equal(docClinicalBlocked.data.code, "DOCTOR_NOT_APPROVED");

            // Suspended account is still rejected even during dev bypass
            await pool.execute(
                "UPDATE users SET is_active = 0, account_status = 'inactive' WHERE id = ?",
                [devPatientId]
            );
            const suspendedLogin = await apiFetch("/api/auth/login", {
                method: "POST",
                body: { email: devPatientEmail, password: PATIENT_PASS }
            });
            assert.equal(suspendedLogin.status, 403);

            // Re-activate unverified patient to verify production security enforcement
            await pool.execute(
                "UPDATE users SET is_active = 1, account_status = 'active' WHERE id = ?",
                [devPatientId]
            );

            // B) Production security: even if SKIP_EMAIL_VERIFICATION='true', verification MUST be enforced
            process.env.NODE_ENV = "production";
            process.env.SKIP_EMAIL_VERIFICATION = "true";

            const cfgProdBypassTry = await apiFetch("/api/auth/verification-config");
            assert.equal(cfgProdBypassTry.status, 200);
            assert.equal(cfgProdBypassTry.data.emailVerificationRequired, true);

            const prodBlockedEvenWithFlag = await apiFetch("/api/auth/login", {
                method: "POST",
                body: { email: devPatientEmail, password: PATIENT_PASS }
            });
            assert.equal(prodBlockedEvenWithFlag.status, 403);
            assert.equal(prodBlockedEvenWithFlag.data.code, "EMAIL_NOT_VERIFIED");

            // C) Production standard: NODE_ENV=production & SKIP_EMAIL_VERIFICATION=false
            process.env.SKIP_EMAIL_VERIFICATION = "false";
            const prodBlockedStandard = await apiFetch("/api/auth/login", {
                method: "POST",
                body: { email: devPatientEmail, password: PATIENT_PASS }
            });
            assert.equal(prodBlockedStandard.status, 403);
            assert.equal(prodBlockedStandard.data.code, "EMAIL_NOT_VERIFIED");
        } finally {
            process.env.NODE_ENV = prevEnv;
            if (prevSkip === undefined) {
                delete process.env.SKIP_EMAIL_VERIFICATION;
            } else {
                process.env.SKIP_EMAIL_VERIFICATION = prevSkip;
            }
        }
    });
    it("10. Contact Us form saves messages; only admins can list, mark read, and delete them", async () => {
        const bad = await apiFetch("/api/contact", { method: "POST", body: { contactInfo: "nope", message: "short" } });
        assert.equal(bad.status, 400);
        assert.ok(bad.data.errors.contactInfo);
        assert.ok(bad.data.errors.message);

        const marker = `${RUN_ID} contact test message`;
        const ok = await apiFetch("/api/contact", {
            method: "POST",
            body: { name: "<b>Shanto</b>", contactInfo: "+8801712345678", message: marker }
        });
        assert.equal(ok.status, 201);
        assert.ok(ok.data.data.id);
        const msgId = ok.data.data.id;

        const honeypot = await apiFetch("/api/contact", {
            method: "POST",
            body: { contactInfo: "bot@example.com", message: `${RUN_ID} spam spam spam`, website: "http://spam" }
        });
        assert.equal(honeypot.status, 201);

        const anon = await apiFetch("/api/admin/contact-messages");
        assert.equal(anon.status, 401);
        const asPatient = await apiFetch("/api/admin/contact-messages", { token: patientToken });
        assert.equal(asPatient.status, 403);

        const list = await apiFetch(`/api/admin/contact-messages?status=unread&search=${encodeURIComponent(RUN_ID)}`, { token: adminToken });
        assert.equal(list.status, 200);
        const found = list.data.data.messages.find((m) => m.id === msgId);
        assert.ok(found);
        assert.equal(found.contact_info, "01712345678");
        assert.equal(found.is_read, false);
        assert.ok(!list.data.data.messages.some((m) => m.message.includes("spam spam")), "honeypot message must not be stored");

        const mark = await apiFetch(`/api/admin/contact-messages/${msgId}`, { method: "PATCH", token: adminToken, body: { is_read: true } });
        assert.equal(mark.status, 200);
        const readList = await apiFetch(`/api/admin/contact-messages?status=read&search=${encodeURIComponent(RUN_ID)}`, { token: adminToken });
        assert.ok(readList.data.data.messages.some((m) => m.id === msgId && m.is_read === true));

        const del = await apiFetch(`/api/admin/contact-messages/${msgId}`, { method: "DELETE", token: adminToken });
        assert.equal(del.status, 200);
        const del2 = await apiFetch(`/api/admin/contact-messages/${msgId}`, { method: "DELETE", token: adminToken });
        assert.equal(del2.status, 404);
    });
});
