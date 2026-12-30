import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import bcrypt from "bcryptjs";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "pathway-test-secret-key-do-not-use-in-prod";

const { default: app, ensureBackendInitialized } = await import("../src/server.js");
const { default: pool } = await import("../src/config/db.js");

const RUN = `out_${Date.now()}`;
const PASS = "TestPass!2026";
let server;
let baseUrl;
const ids = { users: [] };
let adminToken;
let doctorProfileId;
let doctorLicense;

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
        `INSERT INTO users (full_name, email, email_verified, email_verified_at, password_hash, role, admin_subrole, is_active, account_status, created_at)
         VALUES (?, ?, 1, NOW(), ?, ?, ?, 1, 'active', COALESCE(?, NOW()))`,
        [`${role} ${RUN}`, email, hash, role, extra.subrole || null, extra.createdAt || null]
    );
    ids.users.push(r.insertId);
    if (role === "doctor") {
        const [dp] = await pool.execute(
            `INSERT INTO doctor_profiles (user_id, license_number, consultation_fee, approval_status, reviewed_at)
             VALUES (?, ?, 1000, 'approved', NOW())`,
            [r.insertId, `LIC-${RUN}-${r.insertId}`]
        );
        extra.profileId = dp.insertId;
    }
    const path = role === "admin" ? "/api/auth/admin/login" : "/api/auth/login";
    const token = (await api(path, { method: "POST", body: { email, password: PASS } })).data?.token;
    assert.ok(token, `${role} login`);
    return { id: r.insertId, email, token, profileId: extra.profileId };
}

async function createAppointment(patientId, status) {
    const [apt] = await pool.execute(
        `INSERT INTO appointments (patient_id, doctor_id, scheduled_at, consultation_mode, status)
         VALUES (?, ?, DATE_SUB(NOW(), INTERVAL 1 DAY), 'online', ?)`,
        [patientId, doctorProfileId, status]
    );
    return apt.insertId;
}

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

describe("Outcome tests, reviews, engagement figures and my data", () => {
    before(async () => {
        await ensureBackendInitialized();
        server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        adminToken = (await createUser("admin", { subrole: "super_admin" })).token;
        const doctor = await createUser("doctor");
        doctorProfileId = doctor.profileId;
        doctorLicense = `LIC-${RUN}-${doctor.id}`;
    });

    after(async () => {
        try {
            await pool.query(`DELETE FROM payments WHERE user_id IN (?)`, [ids.users]);
            await pool.query(`DELETE FROM appointments WHERE patient_id IN (?)`, [ids.users]);
            await pool.query(`DELETE FROM admin_activity_logs WHERE actor_user_id IN (?) OR target IN (?)`, [
                ids.users,
                ids.users.map((id) => `User #${id}`)
            ]);
            await pool.query(`DELETE FROM users WHERE id IN (?)`, [ids.users]);
        } finally {
            server?.close();
            await pool.end();
        }
    });

    it("saves only a total score per questionnaire and day, and keeps each patient's results apart", async () => {
        const a = await createUser("patient");
        const b = await createUser("patient");

        const first = await api("/api/assessments", { method: "POST", token: a.token, body: { instrument: "phq9", score: 18, takenOn: daysAgo(20) } });
        assert.equal(first.status, 201);
        await api("/api/assessments", { method: "POST", token: a.token, body: { instrument: "phq9", score: 12, takenOn: daysAgo(0) } });
        const again = await api("/api/assessments", { method: "POST", token: a.token, body: { instrument: "phq9", score: 9, takenOn: daysAgo(0) } });
        assert.equal(again.data.result.score, 9);

        const mine = await api("/api/assessments", { token: a.token });
        assert.deepEqual(mine.data.results.map((r) => r.score), [18, 9], "same-day retake replaces, oldest first");
        assert.deepEqual(Object.keys(mine.data.results[0]).sort(), ["id", "instrument", "score", "takenOn"]);
        assert.equal((await api("/api/assessments", { token: b.token })).data.results.length, 0);

        assert.equal((await api("/api/assessments", { method: "POST", token: a.token, body: { instrument: "gad7", score: 22 } })).status, 400);
        assert.equal((await api("/api/assessments", { method: "POST", token: a.token, body: { instrument: "mood", score: 2 } })).status, 400);
        assert.equal((await api("/api/assessments", { method: "POST", token: a.token, body: { instrument: "phq9", score: 2.5 } })).status, 400);
        assert.equal((await api("/api/assessments")).status, 401);
        assert.equal((await api("/api/assessments", { token: adminToken })).status, 403);

        const future = await api("/api/assessments", { method: "POST", token: b.token, body: { instrument: "audit", score: 40, takenOn: "2099-01-01" } });
        assert.equal(future.data.result.takenOn <= daysAgo(-1), true, "a future date is not accepted as given");
    });

    it("lets only the patient of a completed session review, and shows reviews without a name", async () => {
        const patient = await createUser("patient");
        const stranger = await createUser("patient");
        const done = await createAppointment(patient.id, "completed");
        const upcoming = await createAppointment(patient.id, "confirmed");
        const body = { rating: 4, comment: "Listened carefully." };

        assert.equal((await api(`/api/appointments/${upcoming}/review`, { method: "POST", token: patient.token, body })).status, 403);
        assert.equal((await api(`/api/appointments/${done}/review`, { method: "POST", token: stranger.token, body })).status, 404);
        assert.equal((await api(`/api/appointments/${done}/review`, { method: "POST", token: patient.token, body: { rating: 6 } })).status, 400);
        assert.equal((await api(`/api/appointments/${done}/review`, { method: "POST", body })).status, 401);

        assert.equal((await api(`/api/appointments/apt-${done}/review`, { method: "POST", token: patient.token, body })).status, 201);
        // Sending again edits the same review instead of adding a second one.
        assert.equal((await api(`/api/appointments/${done}/review`, { method: "POST", token: patient.token, body: { rating: 5, comment: "Very kind." } })).status, 201);

        const pub = await api(`/api/doctors/${doctorProfileId}/reviews`);
        assert.equal(pub.status, 200);
        assert.deepEqual(pub.data.summary, { count: 1, average: 5 });
        assert.deepEqual(Object.keys(pub.data.reviews[0]).sort(), ["comment", "id", "month", "rating"]);
        assert.ok(!JSON.stringify(pub.data).includes(RUN), "no patient name or email in public reviews");

        const doctor = (await api(`/api/doctors/${doctorProfileId}`)).data.doctor;
        assert.equal(doctor.verified, true);
        assert.equal(doctor.reviewCount, 1);
        assert.equal(doctor.ratingAverage, 5);
        assert.equal(doctor.licenseNumber, doctorLicense);
        const listed = (await api(`/api/doctors`)).data.doctors.find((d) => d.id === String(doctorProfileId));
        assert.equal(listed.reviewCount, 1);

        const mine = (await api("/api/appointments/my", { token: patient.token })).data.appointments.find((x) => x.numericId === done);
        assert.equal(mine.rating, 5);
        assert.equal(mine.feedback, "Very kind.");

        const adminList = await api("/api/admin/reviews", { token: adminToken });
        const row = adminList.data.reviews.find((r) => r.doctorId === String(doctorProfileId));
        assert.ok(row);
        assert.ok(!("patientId" in row) && !("patientName" in row));
        assert.equal((await api(`/api/admin/reviews/${row.id}`, { method: "PATCH", token: adminToken, body: { status: "hidden" } })).status, 200);
        assert.equal((await api(`/api/doctors/${doctorProfileId}/reviews`)).data.summary.count, 0);
        // An edit by the patient does not undo the admin's decision.
        await api(`/api/appointments/${done}/review`, { method: "POST", token: patient.token, body });
        assert.equal((await api(`/api/doctors/${doctorProfileId}/reviews`)).data.summary.count, 0);
        assert.equal((await api(`/api/admin/reviews/${row.id}`, { method: "PATCH", token: patient.token, body: { status: "published" } })).status, 403);
    });

    it("reports active users and retention as totals, and holds back small groups", async () => {
        const p = await createUser("patient", { createdAt: daysAgo(40) });
        await api("/api/assessments", { token: p.token });
        // The active day is written in the background.
        for (let i = 0; i < 40; i++) {
            const [[row]] = await pool.execute(`SELECT COUNT(*) AS n FROM user_activity_days WHERE user_id = ?`, [p.id]);
            if (row.n) break;
            await new Promise((r) => setTimeout(r, 50));
        }
        const [[day]] = await pool.execute(
            `SELECT COUNT(*) AS n FROM user_activity_days WHERE user_id = ? AND activity_date = CURDATE()`,
            [p.id]
        );
        assert.equal(day.n, 1);

        const res = await api("/api/admin/analytics/engagement", { token: adminToken });
        assert.equal(res.status, 200);
        const e = res.data.engagement;
        assert.ok(e.activeToday >= 1 && e.active7d >= e.activeToday && e.active30d >= e.active7d);
        assert.equal(e.dailyActive.length, 30);
        assert.ok(e.dailyActive[29].activeUsers >= 1);
        assert.ok(e.retention30.cohort >= 1 && e.retention30.retained >= 1 && e.retention30.rate > 0);
        assert.equal(e.outcomes.length, 3);
        for (const o of e.outcomes) {
            if (o.usersWithFollowUp < e.minGroupSize) {
                assert.equal(o.avgFirst, null);
                assert.equal(o.improvedPercent, null);
            }
        }
        assert.ok(!JSON.stringify(res.data).includes(RUN), "no names or emails in engagement figures");
        assert.equal((await api("/api/admin/analytics/engagement", { token: p.token })).status, 403);

        // With enough patients the average change appears.
        const [[before]] = await pool.query(`SELECT COUNT(*) AS n FROM (SELECT user_id FROM user_assessments WHERE instrument = 'gad7' GROUP BY user_id HAVING MIN(taken_on) < MAX(taken_on)) x`);
        for (let i = 0; i < e.minGroupSize; i++) {
            const u = await createUser("patient");
            await api("/api/assessments", { method: "POST", token: u.token, body: { instrument: "gad7", score: 14, takenOn: daysAgo(30) } });
            await api("/api/assessments", { method: "POST", token: u.token, body: { instrument: "gad7", score: 6, takenOn: daysAgo(1) } });
        }
        const gad = (await api("/api/admin/analytics/engagement", { token: adminToken })).data.engagement.outcomes.find((o) => o.instrument === "gad7");
        assert.equal(gad.usersWithFollowUp, Number(before.n) + e.minGroupSize);
        assert.ok(gad.avgFirst > gad.avgLatest || Number(before.n) > 0);
        assert.ok(gad.improvedPercent > 0);
    });

    it("exports the patient's own data and deletes the account only with the right password", async () => {
        const patient = await createUser("patient");
        const other = await createUser("patient");
        const apt = await createAppointment(patient.id, "completed");
        await pool.execute(
            `INSERT INTO payments (appointment_id, user_id, purpose, amount, currency, payment_method, gateway_mode, status)
             VALUES (?, ?, 'appointment', 1000, 'BDT', 'bkash', 'manual', 'paid')`,
            [apt, patient.id]
        );
        await api(`/api/appointments/${apt}/review`, { method: "POST", token: patient.token, body: { rating: 3, comment: "Okay." } });
        await api("/api/assessments", { method: "POST", token: patient.token, body: { instrument: "audit", score: 11 } });
        await api("/api/assessments", { method: "POST", token: other.token, body: { instrument: "audit", score: 30 } });
        await api("/api/users/trusted-contacts", { method: "POST", token: patient.token, body: { name: "Rahim", phone: "01712345678" } });

        const exp = await api("/api/users/me/export", { token: patient.token });
        assert.equal(exp.status, 200);
        const d = exp.data.data;
        assert.equal(d.profile.email, patient.email);
        assert.ok(!("password_hash" in d.profile));
        assert.equal(d.appointments.length, 1);
        assert.equal(d.payments.length, 1);
        assert.deepEqual(d.screeningResults.map((r) => r.score), [11]);
        assert.equal(d.doctorReviews[0].comment, "Okay.");
        assert.equal(d.trustedContacts[0].name, "Rahim");
        assert.ok(!JSON.stringify(d).includes(other.email));
        assert.equal((await api("/api/users/me/export")).status, 401);

        const wrong = await api("/api/users/me/delete", { method: "POST", token: patient.token, body: { password: "Wrong!Pass2026" } });
        assert.equal(wrong.status, 403);
        assert.equal(wrong.data.code, "WRONG_PASSWORD");
        assert.equal((await api("/api/users/me/delete", { method: "POST", token: patient.token, body: {} })).status, 400);
        assert.equal((await api("/api/auth/me", { token: patient.token })).status, 200, "still there after a wrong password");

        const gone = await api("/api/users/me/delete", { method: "POST", token: patient.token, body: { password: PASS } });
        assert.equal(gone.status, 200);
        assert.equal((await api("/api/auth/me", { token: patient.token })).status, 401);
        assert.equal((await api("/api/auth/login", { method: "POST", body: { email: patient.email, password: PASS } })).status, 401);
        for (const [table, col] of [["users", "id"], ["appointments", "patient_id"], ["payments", "user_id"], ["user_assessments", "user_id"], ["doctor_reviews", "patient_id"], ["trusted_contacts", "user_id"], ["user_activity_days", "user_id"]]) {
            const [[row]] = await pool.execute(`SELECT COUNT(*) AS n FROM ${table} WHERE ${col} = ?`, [patient.id]);
            assert.equal(row.n, 0, `${table} cleared`);
        }
        const [[left]] = await pool.execute(`SELECT COUNT(*) AS n FROM user_assessments WHERE user_id = ?`, [other.id]);
        assert.equal(left.n, 1, "another patient's data is untouched");
        const [[log]] = await pool.execute(`SELECT COUNT(*) AS n FROM admin_activity_logs WHERE target = ? AND details NOT LIKE ?`, [`User #${patient.id}`, `%${patient.email}%`]);
        assert.equal(log.n, 1);
    });

    it("does not let a doctor or admin delete their account from here", async () => {
        const doctor = await createUser("doctor");
        assert.equal((await api("/api/users/me/delete", { method: "POST", token: doctor.token, body: { password: PASS } })).status, 403);
        assert.equal((await api("/api/users/me/delete", { method: "POST", token: adminToken, body: { password: PASS } })).status, 403);
        assert.equal((await api("/api/auth/me", { token: doctor.token })).status, 200);
    });
});
