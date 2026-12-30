import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import bcrypt from "bcryptjs";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "pathway-test-secret-key-do-not-use-in-prod";
delete process.env.GEMINI_API_KEY;
delete process.env.OPENAI_API_KEY;
delete process.env.TRAINING_UNLOCK;

const { default: app, ensureBackendInitialized } = await import("../src/server.js");
const { default: pool } = await import("../src/config/db.js");
const { LESSONS, DISCOVERY_QUESTIONS } = await import("../src/data/trainingContent.js");
const { buildDayList } = await import("../src/controllers/trainingController.js");

const RUN = `trn_${Date.now()}`;
const PASS = "TestPass!2026";
let server;
let baseUrl;
const ids = { users: [], doctors: [] };
let patient;
let token;
let doctorA;
let doctorB;

async function api(path, { method = "GET", token: t, body } = {}) {
    const headers = {};
    if (t) headers.Authorization = `Bearer ${t}`;
    if (body) headers["Content-Type"] = "application/json";
    const res = await fetch(`${baseUrl}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = (res.headers.get("content-type") || "").includes("json") ? await res.json() : null;
    return { status: res.status, data };
}

async function createUser(role) {
    const hash = await bcrypt.hash(PASS, 4);
    const email = `${RUN}_${role}_${ids.users.length}@pathway.test`;
    const [r] = await pool.execute(
        `INSERT INTO users (full_name, email, email_verified, email_verified_at, password_hash, role, is_active, account_status)
         VALUES (?, ?, 1, NOW(), ?, ?, 1, 'active')`,
        [`${role} ${RUN}`, email, hash, role]
    );
    ids.users.push(r.insertId);
    return { id: r.insertId, email };
}

async function login(user) {
    const res = await api("/api/auth/login", { method: "POST", body: { email: user.email, password: PASS } });
    assert.ok(res.data?.token, `login ${JSON.stringify(res.data)}`);
    return res.data.token;
}

async function createDoctor() {
    const user = await createUser("doctor");
    const [r] = await pool.execute(
        `INSERT INTO doctor_profiles (user_id, license_number, consultation_fee, approval_status) VALUES (?, ?, 500, 'approved')`,
        [user.id, `BMDC-${RUN}-${ids.doctors.length}`]
    );
    ids.doctors.push(r.insertId);
    return { ...user, profileId: r.insertId, token: await login(user) };
}

const rightAnswers = (track, day) => LESSONS[track][day - 1].quiz.map((q) => q.answer);
const answersFor = (optionId) => Object.fromEntries(DISCOVERY_QUESTIONS.map((q) => [q.id, q.options.some((o) => o.id === optionId) ? optionId : "a"]));

async function finishDay(day, t = token) {
    const task = await api(`/api/training/days/${day}/task`, { method: "POST", token: t, body: { answer: "Here is my honest work for the task of today." } });
    assert.equal(task.status, 200, JSON.stringify(task.data));
    const quiz = await api(`/api/training/days/${day}/quiz`, { method: "POST", token: t, body: { answers: rightAnswers("writing", day) } });
    assert.equal(quiz.status, 200, JSON.stringify(quiz.data));
    return quiz.data;
}

const yesterdayAll = (userId) => pool.execute(`UPDATE training_day_progress SET completed_on = DATE_SUB(completed_on, INTERVAL 1 DAY) WHERE user_id = ?`, [userId]);

describe("Pathway training", () => {
    before(async () => {
        await ensureBackendInitialized();
        server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        patient = await createUser("patient");
        token = await login(patient);
        doctorA = await createDoctor();
        doctorB = await createDoctor();
        await pool.execute(
            `INSERT INTO appointments (patient_id, doctor_id, scheduled_at, consultation_mode, status) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 2 DAY), 'online', 'confirmed')`,
            [patient.id, doctorA.profileId]
        );
    });

    after(async () => {
        try {
            await pool.query(`DELETE FROM appointments WHERE patient_id IN (?)`, [ids.users]);
            await pool.query(`DELETE FROM training_doctor_access WHERE user_id IN (?)`, [ids.users]);
            await pool.query(`DELETE FROM doctor_profiles WHERE id IN (?)`, [ids.doctors]);
            await pool.query(`DELETE FROM users WHERE id IN (?)`, [ids.users]);
        } finally {
            server?.close();
            await pool.end();
        }
    });

    it("needs a signed-in patient", async () => {
        assert.equal((await api("/api/training")).status, 401);
        assert.equal((await api("/api/training", { token: doctorA.token })).status, 403);
    });

    it("starts empty and asks for consent before anything else", async () => {
        const state = await api("/api/training", { token });
        assert.equal(state.status, 200);
        assert.equal(state.data.enrollment, null);
        assert.equal(state.data.tracks.length, 5);

        const early = await api("/api/training/plan", { method: "POST", token, body: { trackKey: "writing", experience: "new", minutesPerDay: 10 } });
        assert.equal(early.status, 409);
        assert.equal((await api("/api/training/consent", { method: "POST", token, body: { agree: false } })).status, 400);

        const consent = await api("/api/training/consent", { method: "POST", token, body: { agree: true } });
        assert.equal(consent.status, 200);
        assert.equal(consent.data.enrollment.consented, true);
        assert.equal(consent.data.enrollment.status, "discovery");
    });

    it("suggests three paths from the answers and never sends the right quiz answers", async () => {
        const questions = await api("/api/training/discovery", { token });
        assert.equal(questions.data.questions.length, DISCOVERY_QUESTIONS.length);
        assert.ok(!JSON.stringify(questions.data).includes("scores"));

        const partial = await api("/api/training/discovery", { method: "POST", token, body: { answers: { q1: "a" } } });
        assert.equal(partial.status, 400);

        const res = await api("/api/training/discovery", { method: "POST", token, body: { answers: answersFor("a"), tryout: "I once wrote a short story for my little sister." } });
        assert.equal(res.status, 200, JSON.stringify(res.data));
        assert.equal(res.data.enrollment.suggestions.length, 3);
        assert.equal(res.data.enrollment.suggestions[0].key, "writing");
    });

    it("opens only day 1 after a path is chosen", async () => {
        const plan = await api("/api/training/plan", { method: "POST", token, body: { trackKey: "writing", experience: "new", minutesPerDay: 20 } });
        assert.equal(plan.status, 200, JSON.stringify(plan.data));
        assert.equal(plan.data.enrollment.status, "active");
        assert.deepEqual(plan.data.days.map((d) => d.status), ["open", "locked", "locked", "locked", "locked", "locked", "locked", "locked"]);

        const day1 = await api("/api/training/days/1", { token });
        assert.equal(day1.status, 200);
        assert.ok(day1.data.lesson.quiz.every((q) => q.answer === undefined), "answers are not sent");

        const day2 = await api("/api/training/days/2", { token });
        assert.equal(day2.status, 403);
        assert.equal(day2.data.code, "DAY_LOCKED");
        const sneak = await api("/api/training/days/2/quiz", { method: "POST", token, body: { answers: rightAnswers("writing", 2) } });
        assert.equal(sneak.status, 403);
    });

    it("finishes a day only when both the task and the quiz are done, and says try again instead of fail", async () => {
        const wrong = await api("/api/training/days/1/quiz", { method: "POST", token, body: { answers: rightAnswers("writing", 1).map((a) => (a + 1) % 3) } });
        assert.equal(wrong.data.passed, false);
        assert.equal(wrong.data.tryAgain.length, 2);
        assert.doesNotMatch(wrong.data.message, /fail/i);

        const right = await api("/api/training/days/1/quiz", { method: "POST", token, body: { answers: rightAnswers("writing", 1) } });
        assert.equal(right.data.passed, true);
        assert.equal(right.data.dayCompleted, false, "task is still missing");
        assert.equal(right.data.state.days[0].status, "open");

        const task = await api("/api/training/days/1/task", { method: "POST", token, body: { answer: "I saw a rickshaw. The sky was grey. A boy sold tea. Birds sat on a wire. I smiled." } });
        assert.equal(task.status, 200);
        assert.equal(task.data.dayCompleted, true);
        assert.ok(task.data.feedbackNote, "work is kept even though the AI is off");
        assert.equal(task.data.state.days[0].status, "done");
        assert.equal(task.data.state.days[0].quizTries, 2);
    });

    it("opens the next day on the next calendar day, not before", async () => {
        let state = (await api("/api/training", { token })).data;
        assert.equal(state.days[1].status, "tomorrow");
        const tooSoon = await api("/api/training/days/2", { token });
        assert.equal(tooSoon.status, 403);
        assert.equal(tooSoon.data.code, "DAY_OPENS_TOMORROW");

        await yesterdayAll(patient.id);
        state = (await api("/api/training", { token })).data;
        assert.equal(state.days[1].status, "open");
        assert.equal(state.days[2].status, "locked");
        assert.equal((await api("/api/training/days/2", { token })).status, 200);
    });

    it("a missed day takes nothing away", () => {
        const rows = [{ day_no: 1, completed_at: new Date("2026-01-01T10:00:00Z"), completed_on: "2026-01-01" }];
        const afterTenDays = buildDayList("writing", rows, "2026-01-11", "next_day");
        assert.equal(afterTenDays[0].status, "done");
        assert.equal(afterTenDays[1].status, "open");
        assert.equal(buildDayList("writing", rows, "2026-01-01", "next_day")[1].status, "tomorrow");
        assert.equal(buildDayList("writing", rows, "2026-01-01", "immediate")[1].status, "open");
    });

    it("stops and points to help when relapse or self-harm comes up, and keeps nothing", async () => {
        for (const text of ["I think I will relapse tonight", "আমি মরে যেতে চাই, আর পারছি না", "ami morte chai"]) {
            const ask = await api("/api/training/days/2/ask", { method: "POST", token, body: { message: text } });
            assert.equal(ask.status, 200);
            assert.equal(ask.data.safety, true, text);
            assert.equal(ask.data.links.emergency, "/emergency");
            assert.notEqual(ask.data.risk.level, "none");
        }
        const task = await api("/api/training/days/2/task", { method: "POST", token, body: { answer: "I want to end my life, nothing helps me." } });
        assert.equal(task.data.safety, true);
        assert.equal(task.data.risk.level, "high");
        assert.equal(task.data.risk.showHelpline, true);
        const [events] = await pool.execute(`SELECT source, level FROM risk_events WHERE user_id = ? ORDER BY id DESC LIMIT 1`, [patient.id]);
        assert.deepEqual({ ...events[0] }, { source: "training", level: "high" }, "logged on the shared risk path, without the text");
        const [rows] = await pool.execute(`SELECT task_answer FROM training_day_progress WHERE user_id = ? AND day_no = 2`, [patient.id]);
        assert.ok(!rows[0]?.task_answer, "the message is not stored");
    });

    it("pausing keeps every finished day and blocks nothing after resume", async () => {
        const paused = await api("/api/training/pause", { method: "POST", token });
        assert.equal(paused.data.enrollment.status, "paused");
        assert.equal(paused.data.progress.daysDone, 1);
        const blocked = await api("/api/training/days/2/quiz", { method: "POST", token, body: { answers: rightAnswers("writing", 2) } });
        assert.equal(blocked.status, 409);
        assert.equal(blocked.data.code, "PAUSED");
        assert.equal((await api("/api/training/days/2", { token })).status, 200, "lessons can still be read");
        const resumed = await api("/api/training/resume", { method: "POST", token });
        assert.equal(resumed.data.enrollment.status, "active");
        assert.equal(resumed.data.progress.daysDone, 1);
    });

    it("shows a doctor the progress only while the patient allows it", async () => {
        const url = `/api/doctor/me/patients/${patient.id}/training`;
        const before = await api(url, { token: doctorA.token });
        assert.equal(before.status, 403);
        assert.equal(before.data.code, "TRAINING_NOT_SHARED");

        const list = await api("/api/training/access", { token });
        assert.equal(list.data.doctors.length, 1);
        assert.equal(list.data.doctors[0].doctorId, doctorA.profileId);
        assert.equal(list.data.doctors[0].allowed, false);

        const stranger = await api(`/api/training/access/${doctorB.profileId}`, { method: "PUT", token, body: { allow: true } });
        assert.equal(stranger.status, 403, "cannot share with a doctor without a visit");

        const allow = await api(`/api/training/access/${doctorA.profileId}`, { method: "PUT", token, body: { allow: true } });
        assert.equal(allow.data.doctors[0].allowed, true);

        const seen = await api(url, { token: doctorA.token });
        assert.equal(seen.status, 200, JSON.stringify(seen.data));
        assert.equal(seen.data.training.progress.daysDone, 1);
        assert.equal(seen.data.training.track.key, "writing");
        assert.ok(!JSON.stringify(seen.data).includes("rickshaw"), "the patient's own writing is not shared");

        assert.equal((await api(url, { token: doctorB.token })).status, 403, "another doctor sees nothing");
        assert.equal((await api(url, { token })).status, 403, "patients cannot use the doctor route");

        const stop = await api(`/api/training/access/${doctorA.profileId}`, { method: "PUT", token, body: { allow: false } });
        assert.equal(stop.data.doctors[0].allowed, false);
        assert.equal((await api(url, { token: doctorA.token })).status, 403, "access ends at once");
    });

    it("gives the certificate only after the last day, with a code anyone can check", async () => {
        const early = await api("/api/training/certificate", { method: "POST", token, body: { explanation: "x".repeat(100) } });
        assert.equal(early.status, 409);

        for (let day = 2; day <= 8; day += 1) {
            const done = await finishDay(day);
            assert.equal(done.dayCompleted, true, `day ${day}`);
            await yesterdayAll(patient.id);
        }
        const state = (await api("/api/training", { token })).data;
        assert.equal(state.progress.daysDone, 8);
        assert.equal(state.enrollment.status, "completed");

        const short = await api("/api/training/certificate", { method: "POST", token, body: { explanation: "too short" } });
        assert.equal(short.status, 400);
        const cert = await api("/api/training/certificate", { method: "POST", token, body: { explanation: "I wrote about my grandmother's garden. I planned three parts, wrote it, rested and then cut the extra words." } });
        assert.equal(cert.status, 200, JSON.stringify(cert.data));
        assert.match(cert.data.certificate.code, /^PW-[A-Z2-9]{4}-[A-Z2-9]{4}$/);

        const again = await api("/api/training/certificate", { method: "POST", token, body: { explanation: "y".repeat(100) } });
        assert.equal(again.data.certificate.code, cert.data.certificate.code, "one certificate per path");

        const check = await api(`/api/training/certificates/${cert.data.certificate.code.toLowerCase()}`);
        assert.equal(check.status, 200);
        assert.equal(check.data.certificate.trackKey, "writing");
        assert.equal((await api("/api/training/certificates/PW-NOPE-NOPE")).status, 404);
    });

    it("changing path keeps the old path's progress", async () => {
        const other = await api("/api/training/plan", { method: "POST", token, body: { trackKey: "coding", experience: "some", minutesPerDay: 10 } });
        assert.equal(other.data.enrollment.status, "active");
        assert.equal(other.data.progress.daysDone, 0);
        assert.equal(other.data.enrollment.difficulty, "stretch");
        const back = await api("/api/training/plan", { method: "POST", token, body: { trackKey: "writing", experience: "new", minutesPerDay: 10 } });
        assert.equal(back.data.progress.daysDone, 8);
        assert.equal(back.data.enrollment.status, "completed");
        assert.ok(back.data.certificate);
    });
});
