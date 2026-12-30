import crypto from "crypto";
import pool from "../config/db.js";
import {
    DAYS_PER_TRACK,
    DISCOVERY_QUESTIONS,
    TRACKS,
    TRYOUT_TASK,
    getLesson,
    getTrack,
    publicLesson,
    scoreDiscovery
} from "../data/trainingContent.js";
import { assessRiskText, combineRisk, recordRiskEvent } from "../services/riskService.js";
import { isGeminiConfigured } from "../services/geminiService.js";
import { certificateNote, discoveryNote, trainerAnswer, trainerTaskFeedback } from "../services/trainingAiService.js";

/**
 * Pathway training (the fully AI path).
 *
 * Rules that live here, on the server, so the browser cannot get around them:
 *  - A day opens only after the day before it is finished, and (by default) not before the next calendar day.
 *  - A missed day changes nothing. Nothing is ever taken away, and pausing keeps everything.
 *  - A doctor sees a user's training only while that user's permission for that doctor is switched on.
 *  - When a message is about relapse or self-harm the trainer is not called at all, and the app's
 *    shared risk path (services/riskService.js) takes over.
 */

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

/** Today's date in Bangladesh, as YYYY-MM-DD. */
export function todayInDhaka(now = Date.now()) {
    return new Date(now + DHAKA_OFFSET_MS).toISOString().slice(0, 10);
}

/** "next_day" (default): one lesson a day. "immediate": the next lesson opens as soon as one is finished. */
function unlockRule() {
    return String(process.env.TRAINING_UNLOCK || "").trim().toLowerCase() === "immediate" ? "immediate" : "next_day";
}

function dailyAiLimit() {
    const n = Number(process.env.TRAINING_AI_DAILY_LIMIT);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 40;
}

const lang = (req) => (req.body?.language === "bn" || req.query?.lang === "bn" ? "bn" : "en");
const say = (language, en, bn) => (language === "bn" ? bn : en);

function dateOnly(value) {
    if (!value) return null;
    if (value instanceof Date) {
        // DATE columns come back as local midnight; read the parts instead of converting zones.
        const y = value.getFullYear();
        const m = String(value.getMonth() + 1).padStart(2, "0");
        const d = String(value.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }
    return String(value).slice(0, 10);
}

async function getEnrollment(userId) {
    const [rows] = await pool.execute(`SELECT * FROM training_enrollments WHERE user_id = ? LIMIT 1`, [userId]);
    return rows[0] || null;
}

async function ensureEnrollment(userId) {
    await pool.execute(`INSERT IGNORE INTO training_enrollments (user_id, status) VALUES (?, 'discovery')`, [userId]);
    return getEnrollment(userId);
}

async function getDayRows(userId, trackKey) {
    const [rows] = await pool.execute(
        `SELECT * FROM training_day_progress WHERE user_id = ? AND track_key = ? ORDER BY day_no ASC`,
        [userId, trackKey]
    );
    return rows;
}

/**
 * Works out what each day looks like for this user:
 * done, open (can be worked on now), tomorrow (earned, opens on the next calendar day) or locked.
 */
export function buildDayList(trackKey, rows, today = todayInDhaka(), rule = unlockRule()) {
    const byDay = new Map(rows.map((r) => [Number(r.day_no), r]));
    const days = [];
    for (let day = 1; day <= DAYS_PER_TRACK; day += 1) {
        const lesson = getLesson(trackKey, day);
        const row = byDay.get(day);
        const prev = byDay.get(day - 1);
        let status = "locked";
        if (row?.completed_at) status = "done";
        else if (day === 1) status = "open";
        else if (prev?.completed_at) {
            const finishedOn = dateOnly(prev.completed_on);
            status = rule === "immediate" || !finishedOn || finishedOn < today ? "open" : "tomorrow";
        }
        days.push({
            day,
            level: lesson.level,
            title: lesson.title,
            status,
            completedAt: row?.completed_at || null,
            taskSubmitted: Boolean(row?.task_submitted_at),
            quizPassed: Boolean(row?.quiz_passed_at),
            quizTries: Number(row?.quiz_tries || 0)
        });
    }
    return days;
}

function parseJson(value) {
    if (!value) return null;
    if (typeof value === "object") return value;
    try {
        return JSON.parse(value);
    } catch {
        return null;
    }
}

function publicTracks() {
    return TRACKS.map((t) => ({ key: t.key, kind: t.kind, title: t.title, blurb: t.blurb }));
}

async function getCertificate(userId, trackKey) {
    if (!trackKey) return null;
    const [rows] = await pool.execute(
        `SELECT code, holder_name, track_key, issued_at FROM training_certificates WHERE user_id = ? AND track_key = ? LIMIT 1`,
        [userId, trackKey]
    );
    if (!rows[0]) return null;
    return { code: rows[0].code, holderName: rows[0].holder_name, trackKey: rows[0].track_key, issuedAt: rows[0].issued_at };
}

async function buildState(userId) {
    const enrollment = await getEnrollment(userId);
    const trackKey = enrollment?.track_key || null;
    const rows = trackKey ? await getDayRows(userId, trackKey) : [];
    const days = trackKey ? buildDayList(trackKey, rows) : [];
    const done = days.filter((d) => d.status === "done").length;
    const discovery = parseJson(enrollment?.discovery_json);
    return {
        tracks: publicTracks(),
        unlockRule: unlockRule(),
        totalDays: DAYS_PER_TRACK,
        aiReady: await isGeminiConfigured().catch(() => false),
        enrollment: enrollment
            ? {
                  status: enrollment.status,
                  trackKey,
                  experience: enrollment.experience,
                  minutesPerDay: enrollment.minutes_per_day,
                  difficulty: enrollment.difficulty,
                  consented: Boolean(enrollment.consent_at),
                  startedAt: enrollment.started_at,
                  pausedAt: enrollment.paused_at,
                  suggestions: discovery?.top || null,
                  note: discovery?.note || null
              }
            : null,
        days,
        progress: {
            daysDone: done,
            totalDays: DAYS_PER_TRACK,
            percent: Math.round((done / DAYS_PER_TRACK) * 100),
            level: days.find((d) => d.status !== "done")?.level || (trackKey ? 4 : null),
            lastCompletedAt: rows.reduce((latest, r) => (r.completed_at && (!latest || r.completed_at > latest) ? r.completed_at : latest), null)
        },
        certificate: await getCertificate(userId, trackKey)
    };
}

/** Counts one AI call for today. Returns false when the user has reached today's limit. */
async function takeAiTurn(userId) {
    const today = todayInDhaka();
    const [rows] = await pool.execute(`SELECT calls FROM training_ai_usage WHERE user_id = ? AND used_on = ? LIMIT 1`, [userId, today]);
    if (Number(rows[0]?.calls || 0) >= dailyAiLimit()) return false;
    await pool.execute(
        `INSERT INTO training_ai_usage (user_id, used_on, calls) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE calls = calls + 1`,
        [userId, today]
    );
    return true;
}

// The app's shared risk check decides. On top of it, any mention of relapse stops the trainer:
// that talk belongs with a doctor, however it is phrased.
const RELAPSE_RX = /relaps|রিল্যাপ্স|রিল্যাপস|রিলাপ্স/i;

/** "none" when the trainer may carry on, otherwise the risk level ("medium" or "high"). */
export function trainingStopLevel(text) {
    const level = assessRiskText(text).level;
    if (level !== "none") return level;
    return RELAPSE_RX.test(String(text || "")) ? "medium" : "none";
}

/**
 * The answer sent instead of the trainer's when a message is about relapse or self-harm.
 * It goes through the same risk path as the AI Helper chat: the event is logged without the text,
 * and trusted contacts are texted only if the user switched that on. The message itself is never stored.
 */
async function safetyResponse(req, res, language, keywordLevel) {
    const { level, allowSms } = combineRisk(keywordLevel, null);
    const outcome = await recordRiskEvent({
        userId: req.user.id,
        userName: req.user.full_name || "",
        source: "training",
        level,
        language,
        allowSms
    });
    return res.json({
        success: true,
        safety: true,
        risk: { level: outcome.level, showHelpline: outcome.showHelpline, suggestDoctor: true, sms: outcome.sms },
        message: say(
            language,
            "Thank you for telling me. This is more important than today's lesson, and I am only an AI trainer. Please open the Emergency page now or talk to your doctor. Your training is safe and will wait for you.",
            "বলার জন্য ধন্যবাদ। এটি আজকের লেসনের চেয়ে অনেক বেশি জরুরি, আর আমি শুধু একটি AI ট্রেইনার। এখনই Emergency পাতায় যান অথবা আপনার ডাক্তারের সঙ্গে কথা বলুন। আপনার ট্রেনিং নিরাপদ আছে, আপনার জন্য অপেক্ষা করবে।"
        ),
        links: { emergency: "/emergency", doctors: "/doctors", visits: "/dashboard/appointments" }
    });
}

function fail(res, status, message, extra = {}) {
    return res.status(status).json({ success: false, message, ...extra });
}

function serverError(res, label, error) {
    console.error(`${label}:`, error?.message || error);
    return fail(res, 500, "Something went wrong. Please try again.");
}

/** Loads what a day route needs, or answers with the reason the day cannot be used. */
async function loadOpenDay(req, res, { forWrite = false } = {}) {
    const language = lang(req);
    const dayNo = Number(req.params.day);
    const enrollment = await getEnrollment(req.user.id);
    if (!enrollment?.track_key || !["active", "paused", "completed"].includes(enrollment.status)) {
        fail(res, 409, say(language, "Choose a path first.", "আগে একটি পথ বেছে নিন।"), { code: "NO_PATH" });
        return null;
    }
    const lesson = Number.isInteger(dayNo) ? getLesson(enrollment.track_key, dayNo) : null;
    if (!lesson) {
        fail(res, 404, say(language, "This lesson does not exist.", "এই লেসনটি নেই।"));
        return null;
    }
    const rows = await getDayRows(req.user.id, enrollment.track_key);
    const days = buildDayList(enrollment.track_key, rows);
    const info = days[dayNo - 1];
    if (info.status === "locked") {
        fail(res, 403, say(language, "Finish the lesson before this one first.", "আগে এর আগের লেসনটি শেষ করুন।"), { code: "DAY_LOCKED" });
        return null;
    }
    if (info.status === "tomorrow") {
        fail(res, 403, say(language, "Well done today. This lesson opens tomorrow.", "আজকের কাজ শেষ, দারুণ। এই লেসনটি আগামীকাল খুলবে।"), { code: "DAY_OPENS_TOMORROW" });
        return null;
    }
    if (forWrite && enrollment.status === "paused") {
        fail(res, 409, say(language, "Your training is paused. Resume it whenever you are ready.", "আপনার ট্রেনিং থামানো আছে। যখন প্রস্তুত, আবার চালু করুন।"), { code: "PAUSED" });
        return null;
    }
    return {
        language,
        dayNo,
        enrollment,
        lesson,
        track: getTrack(enrollment.track_key),
        info,
        row: rows.find((r) => Number(r.day_no) === dayNo) || null,
        days
    };
}

async function ensureDayRow(userId, trackKey, dayNo) {
    await pool.execute(`INSERT IGNORE INTO training_day_progress (user_id, track_key, day_no) VALUES (?, ?, ?)`, [userId, trackKey, dayNo]);
}

/** Makes the path a little easier or harder from how the quiz went. Never shown as a grade. */
function nextDifficulty(current, tries, previousTries) {
    if (tries >= 3) return current === "stretch" ? "normal" : "easy";
    if (tries === 1 && previousTries === 1) return current === "easy" ? "normal" : "stretch";
    return current;
}

/** Marks the day finished once both the task and the quiz are done. Returns true when it just finished. */
async function finishDayIfReady(ctx, userId) {
    const { enrollment, dayNo, language } = ctx;
    const [rows] = await pool.execute(
        `SELECT * FROM training_day_progress WHERE user_id = ? AND track_key = ? AND day_no = ? LIMIT 1`,
        [userId, enrollment.track_key, dayNo]
    );
    const row = rows[0];
    if (!row || row.completed_at || !row.task_submitted_at || !row.quiz_passed_at) return false;

    await pool.execute(`UPDATE training_day_progress SET completed_at = NOW(), completed_on = ? WHERE id = ? AND completed_at IS NULL`, [
        todayInDhaka(),
        row.id
    ]);

    const previous = ctx.days[dayNo - 2];
    const difficulty = nextDifficulty(enrollment.difficulty, Number(row.quiz_tries), previous ? previous.quizTries : null);
    const isLast = dayNo === DAYS_PER_TRACK;
    await pool.execute(`UPDATE training_enrollments SET difficulty = ?, status = ? WHERE id = ?`, [
        difficulty,
        isLast ? "completed" : enrollment.status,
        enrollment.id
    ]);

    const title = say(language, `Day ${dayNo} finished`, `${dayNo} নম্বর দিন শেষ`);
    const body = isLast
        ? say(language, "You finished every lesson of your path. You can now get your certificate.", "আপনি আপনার পথের সব লেসন শেষ করেছেন। এখন সার্টিফিকেট নিতে পারবেন।")
        : unlockRule() === "immediate"
          ? say(language, "Well done. The next lesson is open.", "দারুণ। পরের লেসন খুলে গেছে।")
          : say(language, "Well done. The next lesson opens tomorrow. There is no rush.", "দারুণ। পরের লেসন আগামীকাল খুলবে। কোনো তাড়া নেই।");
    await pool
        .execute(`INSERT INTO notifications (user_id, title, message, notification_type, is_read) VALUES (?, ?, ?, 'training', 0)`, [userId, title, body])
        .catch(() => {});
    return true;
}

/* ------------------------------------------------------------------ */
/* The user's own routes                                               */
/* ------------------------------------------------------------------ */

// GET /api/training
export const getTrainingState = async (req, res) => {
    try {
        return res.json({ success: true, ...(await buildState(req.user.id)) });
    } catch (error) {
        return serverError(res, "Training state error", error);
    }
};

// GET /api/training/discovery
export const getDiscovery = async (req, res) => {
    return res.json({
        success: true,
        questions: DISCOVERY_QUESTIONS.map((q) => ({ id: q.id, text: q.text, options: q.options.map((o) => ({ id: o.id, label: o.label })) })),
        tryout: TRYOUT_TASK
    });
};

// POST /api/training/consent
export const giveConsent = async (req, res) => {
    try {
        const enrollment = await ensureEnrollment(req.user.id);
        if (!enrollment.consent_at) {
            await pool.execute(`UPDATE training_enrollments SET consent_at = NOW() WHERE id = ?`, [enrollment.id]);
        }
        return res.json({ success: true, ...(await buildState(req.user.id)) });
    } catch (error) {
        return serverError(res, "Training consent error", error);
    }
};

// POST /api/training/discovery
export const submitDiscovery = async (req, res) => {
    try {
        const language = lang(req);
        const { answers, tryout = "" } = req.body;
        const enrollment = await getEnrollment(req.user.id);
        if (!enrollment?.consent_at) {
            return fail(res, 409, say(language, "Please read and agree to the start page first.", "আগে শুরুর পাতাটি পড়ে সম্মতি দিন।"), { code: "NO_CONSENT" });
        }
        const stop = trainingStopLevel(tryout);
        if (stop !== "none") return safetyResponse(req, res, language, stop);

        const answered = DISCOVERY_QUESTIONS.filter((q) => q.options.some((o) => o.id === answers[q.id])).length;
        if (answered < DISCOVERY_QUESTIONS.length) {
            return fail(res, 400, say(language, "Please answer every question.", "সবগুলো প্রশ্নের উত্তর দিন।"));
        }

        const ranked = scoreDiscovery(answers).slice(0, 3);
        const top = ranked.map((r) => {
            const track = getTrack(r.key);
            return { key: r.key, title: track.title, why: track.why };
        });

        // The ranking comes from the answers. The AI only adds a short personal note, and only if it can.
        let note = null;
        if (tryout.trim().length >= 10 && (await isGeminiConfigured().catch(() => false)) && (await takeAiTurn(req.user.id))) {
            note = await discoveryNote({ topTracks: top, tryout: tryout.trim(), language }).catch((error) => {
                console.error("Training discovery note failed:", error.message);
                return null;
            });
        }

        await pool.execute(`UPDATE training_enrollments SET discovery_json = ? WHERE id = ?`, [
            JSON.stringify({ answers, top, note, at: new Date().toISOString() }),
            enrollment.id
        ]);
        return res.json({ success: true, ...(await buildState(req.user.id)) });
    } catch (error) {
        return serverError(res, "Training discovery error", error);
    }
};

// POST /api/training/plan  (choose a path, or change it later)
export const savePlan = async (req, res) => {
    try {
        const language = lang(req);
        const { trackKey, experience, minutesPerDay } = req.body;
        const enrollment = await getEnrollment(req.user.id);
        if (!enrollment?.consent_at) {
            return fail(res, 409, say(language, "Please read and agree to the start page first.", "আগে শুরুর পাতাটি পড়ে সম্মতি দিন।"), { code: "NO_CONSENT" });
        }
        const changingTrack = enrollment.track_key !== trackKey;
        // Progress is kept per path, so going back to an earlier path picks up where it was left.
        const rows = await getDayRows(req.user.id, trackKey);
        const allDone = rows.filter((r) => r.completed_at).length >= DAYS_PER_TRACK;
        await pool.execute(
            `UPDATE training_enrollments
             SET track_key = ?, experience = ?, minutes_per_day = ?, status = ?, paused_at = NULL,
                 difficulty = ?, started_at = COALESCE(started_at, NOW())
             WHERE id = ?`,
            [
                trackKey,
                experience,
                minutesPerDay,
                allDone ? "completed" : "active",
                changingTrack || !enrollment.difficulty ? (experience === "some" ? "stretch" : "normal") : enrollment.difficulty,
                enrollment.id
            ]
        );
        return res.json({ success: true, ...(await buildState(req.user.id)) });
    } catch (error) {
        return serverError(res, "Training plan error", error);
    }
};

// POST /api/training/pause
export const pauseTraining = async (req, res) => {
    try {
        await pool.execute(`UPDATE training_enrollments SET status = 'paused', paused_at = NOW() WHERE user_id = ? AND status = 'active'`, [req.user.id]);
        return res.json({ success: true, ...(await buildState(req.user.id)) });
    } catch (error) {
        return serverError(res, "Training pause error", error);
    }
};

// POST /api/training/resume
export const resumeTraining = async (req, res) => {
    try {
        await pool.execute(`UPDATE training_enrollments SET status = 'active', paused_at = NULL WHERE user_id = ? AND status = 'paused'`, [req.user.id]);
        return res.json({ success: true, ...(await buildState(req.user.id)) });
    } catch (error) {
        return serverError(res, "Training resume error", error);
    }
};

// GET /api/training/days/:day
export const getDay = async (req, res) => {
    try {
        const ctx = await loadOpenDay(req, res);
        if (!ctx) return undefined;
        return res.json({
            success: true,
            lesson: publicLesson(ctx.enrollment.track_key, ctx.dayNo),
            track: { key: ctx.track.key, kind: ctx.track.kind, title: ctx.track.title },
            status: ctx.info.status,
            paused: ctx.enrollment.status === "paused",
            work: {
                taskAnswer: ctx.row?.task_answer || "",
                taskFeedback: ctx.row?.task_feedback || null,
                taskSubmitted: Boolean(ctx.row?.task_submitted_at),
                quizPassed: Boolean(ctx.row?.quiz_passed_at),
                quizTries: Number(ctx.row?.quiz_tries || 0),
                completedAt: ctx.row?.completed_at || null
            }
        });
    } catch (error) {
        return serverError(res, "Training day error", error);
    }
};

// POST /api/training/days/:day/ask
export const askTrainer = async (req, res) => {
    try {
        const ctx = await loadOpenDay(req, res, { forWrite: true });
        if (!ctx) return undefined;
        const { language } = ctx;
        const { message, history = [] } = req.body;
        const stop = trainingStopLevel(message);
        if (stop !== "none") return safetyResponse(req, res, language, stop);

        if (!(await isGeminiConfigured().catch(() => false))) {
            return fail(res, 503, say(language, "The AI trainer is not available right now. You can still read the lesson and do the task and quiz.", "AI ট্রেইনার এই মুহূর্তে নেই। তবু লেসন পড়তে, টাস্ক ও কুইজ করতে পারবেন।"), { code: "AI_OFF" });
        }
        if (!(await takeAiTurn(req.user.id))) {
            return fail(res, 429, say(language, "You have asked a lot today, well done. The trainer will be back tomorrow. The lesson, task and quiz still work.", "আজ অনেক প্রশ্ন করেছেন, দারুণ। ট্রেইনার আগামীকাল আবার থাকবে। লেসন, টাস্ক ও কুইজ এখনো করা যাবে।"), { code: "AI_DAILY_LIMIT" });
        }
        const reply = await trainerAnswer({
            track: ctx.track,
            lesson: ctx.lesson,
            difficulty: ctx.enrollment.difficulty,
            message,
            history: history.filter((h) => trainingStopLevel(h.text) === "none"),
            language
        });
        return res.json({ success: true, reply });
    } catch (error) {
        console.error("Training ask error:", error.message);
        return fail(res, error.statusCode || 502, error.publicMessage || "The AI trainer could not answer right now. Please try again.");
    }
};

// POST /api/training/days/:day/task
export const submitTask = async (req, res) => {
    try {
        const ctx = await loadOpenDay(req, res, { forWrite: true });
        if (!ctx) return undefined;
        const { language, enrollment, dayNo } = ctx;
        const { answer } = req.body;
        const stop = trainingStopLevel(answer);
        if (stop !== "none") return safetyResponse(req, res, language, stop);

        // The work is saved first, so a slow or missing AI never costs the user their progress.
        await ensureDayRow(req.user.id, enrollment.track_key, dayNo);
        await pool.execute(
            `UPDATE training_day_progress SET task_answer = ?, task_submitted_at = COALESCE(task_submitted_at, NOW())
             WHERE user_id = ? AND track_key = ? AND day_no = ?`,
            [answer, req.user.id, enrollment.track_key, dayNo]
        );

        let feedback = null;
        let feedbackNote = null;
        if (!(await isGeminiConfigured().catch(() => false))) {
            feedbackNote = say(language, "Your work is saved. The AI trainer is not available right now, so there is no feedback yet.", "আপনার কাজ রাখা হয়েছে। AI ট্রেইনার এই মুহূর্তে নেই, তাই এখনো ফিডব্যাক আসেনি।");
        } else if (!(await takeAiTurn(req.user.id))) {
            feedbackNote = say(language, "Your work is saved. The trainer has reached today's limit, so feedback will be possible tomorrow.", "আপনার কাজ রাখা হয়েছে। ট্রেইনারের আজকের সীমা শেষ, ফিডব্যাক আগামীকাল পাওয়া যাবে।");
        } else {
            feedback = await trainerTaskFeedback({ track: ctx.track, lesson: ctx.lesson, difficulty: enrollment.difficulty, answer, language }).catch((error) => {
                console.error("Training task feedback failed:", error.message);
                return null;
            });
            if (feedback) {
                await pool.execute(`UPDATE training_day_progress SET task_feedback = ? WHERE user_id = ? AND track_key = ? AND day_no = ?`, [
                    feedback,
                    req.user.id,
                    enrollment.track_key,
                    dayNo
                ]);
            } else {
                feedbackNote = say(language, "Your work is saved. The trainer could not read it just now. You can hand it in again later for feedback.", "আপনার কাজ রাখা হয়েছে। ট্রেইনার এখন এটি পড়তে পারেনি। পরে আবার জমা দিলে ফিডব্যাক পাবেন।");
            }
        }

        const dayCompleted = await finishDayIfReady(ctx, req.user.id);
        return res.json({ success: true, feedback, feedbackNote, dayCompleted, state: await buildState(req.user.id) });
    } catch (error) {
        return serverError(res, "Training task error", error);
    }
};

// POST /api/training/days/:day/quiz
export const submitQuiz = async (req, res) => {
    try {
        const ctx = await loadOpenDay(req, res, { forWrite: true });
        if (!ctx) return undefined;
        const { language, enrollment, dayNo, lesson } = ctx;
        const { answers } = req.body;
        if (answers.length !== lesson.quiz.length) {
            return fail(res, 400, say(language, "Please answer every question.", "সবগুলো প্রশ্নের উত্তর দিন।"));
        }
        const tryAgain = lesson.quiz.map((q, i) => (q.answer === answers[i] ? null : i)).filter((i) => i !== null);
        const passed = tryAgain.length === 0;

        await ensureDayRow(req.user.id, enrollment.track_key, dayNo);
        await pool.execute(
            `UPDATE training_day_progress
             SET quiz_tries = quiz_tries + IF(quiz_passed_at IS NULL, 1, 0),
                 quiz_passed_at = IF(? = 1, COALESCE(quiz_passed_at, NOW()), quiz_passed_at)
             WHERE user_id = ? AND track_key = ? AND day_no = ?`,
            [passed ? 1 : 0, req.user.id, enrollment.track_key, dayNo]
        );

        const dayCompleted = passed ? await finishDayIfReady(ctx, req.user.id) : false;
        return res.json({
            success: true,
            passed,
            tryAgain,
            message: passed
                ? say(language, "All correct. Well done.", "সব ঠিক হয়েছে। দারুণ।")
                : say(language, "Nearly there. Look at the marked questions again and try once more.", "প্রায় হয়ে গেছে। চিহ্ন দেওয়া প্রশ্নগুলো আবার দেখে আরেকবার চেষ্টা করুন।"),
            dayCompleted,
            state: await buildState(req.user.id)
        });
    } catch (error) {
        return serverError(res, "Training quiz error", error);
    }
};

function newCertificateCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = crypto.randomBytes(8);
    let out = "";
    for (let i = 0; i < 8; i += 1) out += alphabet[bytes[i] % alphabet.length];
    return `PW-${out.slice(0, 4)}-${out.slice(4)}`;
}

// POST /api/training/certificate
export const issueCertificate = async (req, res) => {
    try {
        const language = lang(req);
        const { explanation } = req.body;
        const enrollment = await getEnrollment(req.user.id);
        if (!enrollment?.track_key) return fail(res, 409, say(language, "Choose a path first.", "আগে একটি পথ বেছে নিন।"));
        const stop = trainingStopLevel(explanation);
        if (stop !== "none") return safetyResponse(req, res, language, stop);

        const rows = await getDayRows(req.user.id, enrollment.track_key);
        if (rows.filter((r) => r.completed_at).length < DAYS_PER_TRACK) {
            return fail(res, 409, say(language, "The certificate opens after the last lesson is finished.", "শেষ লেসন শেষ হলে সার্টিফিকেট খুলবে।"), { code: "NOT_FINISHED" });
        }

        let certificate = await getCertificate(req.user.id, enrollment.track_key);
        if (!certificate) {
            await pool.execute(
                `INSERT IGNORE INTO training_certificates (user_id, track_key, code, holder_name, explanation, issued_at) VALUES (?, ?, ?, ?, ?, NOW())`,
                [req.user.id, enrollment.track_key, newCertificateCode(), req.user.full_name, explanation]
            );
            certificate = await getCertificate(req.user.id, enrollment.track_key);
        }

        let note = null;
        if ((await isGeminiConfigured().catch(() => false)) && (await takeAiTurn(req.user.id))) {
            note = await certificateNote({ track: getTrack(enrollment.track_key), explanation, language }).catch(() => null);
        }
        return res.json({ success: true, certificate, note, state: await buildState(req.user.id) });
    } catch (error) {
        return serverError(res, "Training certificate error", error);
    }
};

// GET /api/training/certificates/:code  (public: anyone with the code can check it is real)
export const verifyCertificate = async (req, res) => {
    try {
        const code = String(req.params.code || "").trim().toUpperCase().slice(0, 20);
        const [rows] = await pool.execute(`SELECT code, holder_name, track_key, issued_at FROM training_certificates WHERE code = ? LIMIT 1`, [code]);
        if (!rows[0]) return fail(res, 404, "No certificate was found with this code.");
        const track = getTrack(rows[0].track_key);
        return res.json({
            success: true,
            certificate: { code: rows[0].code, holderName: rows[0].holder_name, trackKey: rows[0].track_key, trackTitle: track?.title || null, issuedAt: rows[0].issued_at }
        });
    } catch (error) {
        return serverError(res, "Training certificate check error", error);
    }
};

/* ------------------------------------------------------------------ */
/* Sharing with a doctor                                               */
/* ------------------------------------------------------------------ */

async function doctorsOfPatient(userId) {
    const [rows] = await pool.execute(
        `SELECT dp.id AS doctor_id, u.full_name, MAX(a.scheduled_at) AS last_visit
         FROM appointments a
         JOIN doctor_profiles dp ON dp.id = a.doctor_id
         JOIN users u ON u.id = dp.user_id
         WHERE a.patient_id = ? AND a.status NOT IN ('rejected', 'cancelled')
         GROUP BY dp.id, u.full_name
         ORDER BY last_visit DESC`,
        [userId]
    );
    return rows;
}

// GET /api/training/access
export const getAccessList = async (req, res) => {
    try {
        const doctors = await doctorsOfPatient(req.user.id);
        const [grants] = await pool.execute(`SELECT doctor_id, granted_at FROM training_doctor_access WHERE user_id = ? AND revoked_at IS NULL`, [req.user.id]);
        const granted = new Map(grants.map((g) => [Number(g.doctor_id), g.granted_at]));
        return res.json({
            success: true,
            doctors: doctors.map((d) => ({
                doctorId: Number(d.doctor_id),
                name: d.full_name,
                lastVisit: d.last_visit,
                allowed: granted.has(Number(d.doctor_id)),
                allowedAt: granted.get(Number(d.doctor_id)) || null
            }))
        });
    } catch (error) {
        return serverError(res, "Training access list error", error);
    }
};

// PUT /api/training/access/:doctorId
export const setAccess = async (req, res) => {
    try {
        const doctorId = Number(req.params.doctorId);
        const { allow } = req.body;
        if (!Number.isInteger(doctorId) || doctorId <= 0) return fail(res, 400, "Invalid doctor.");

        if (allow) {
            // Only a doctor the user actually has a visit with can be given access.
            const doctors = await doctorsOfPatient(req.user.id);
            if (!doctors.some((d) => Number(d.doctor_id) === doctorId)) {
                return fail(res, 403, "You can only share with a doctor you have a visit with.");
            }
            await pool.execute(
                `INSERT INTO training_doctor_access (user_id, doctor_id, granted_at, revoked_at) VALUES (?, ?, NOW(), NULL)
                 ON DUPLICATE KEY UPDATE granted_at = IF(revoked_at IS NULL, granted_at, NOW()), revoked_at = NULL`,
                [req.user.id, doctorId]
            );
        } else {
            await pool.execute(`UPDATE training_doctor_access SET revoked_at = NOW() WHERE user_id = ? AND doctor_id = ? AND revoked_at IS NULL`, [
                req.user.id,
                doctorId
            ]);
        }
        return getAccessList(req, res);
    } catch (error) {
        return serverError(res, "Training access change error", error);
    }
};

// GET /api/doctor/me/patients/:patientId/training
export const getPatientTrainingForDoctor = async (req, res) => {
    try {
        const patientId = Number(req.params.patientId);
        const doctorId = req.doctorProfileId;
        if (!Number.isInteger(patientId) || patientId <= 0) return fail(res, 400, "Invalid patient.");

        const [visits] = await pool.execute(
            `SELECT id FROM appointments WHERE doctor_id = ? AND patient_id = ? AND status NOT IN ('rejected', 'cancelled') LIMIT 1`,
            [doctorId, patientId]
        );
        if (visits.length === 0) {
            return fail(res, 403, "You are only authorized to view patients with active or completed appointments with you.");
        }
        const [grants] = await pool.execute(
            `SELECT granted_at FROM training_doctor_access WHERE user_id = ? AND doctor_id = ? AND revoked_at IS NULL LIMIT 1`,
            [patientId, doctorId]
        );
        if (grants.length === 0) {
            return fail(res, 403, "This patient has not shared their training progress with you.", { code: "TRAINING_NOT_SHARED" });
        }

        const state = await buildState(patientId);
        const track = state.enrollment?.trackKey ? getTrack(state.enrollment.trackKey) : null;
        // Only progress is shared. What the patient wrote for a task or asked the trainer stays with them.
        return res.json({
            success: true,
            sharedSince: grants[0].granted_at,
            training: {
                status: state.enrollment?.status || "not_started",
                track: track ? { key: track.key, title: track.title } : null,
                startedAt: state.enrollment?.startedAt || null,
                pausedAt: state.enrollment?.pausedAt || null,
                progress: state.progress,
                days: state.days.map((d) => ({ day: d.day, level: d.level, title: d.title, status: d.status === "done" ? "done" : "not_done", completedAt: d.completedAt, quizTries: d.quizTries })),
                certificate: state.certificate ? { issuedAt: state.certificate.issuedAt } : null
            }
        });
    } catch (error) {
        return serverError(res, "Doctor training view error", error);
    }
};
