import pool from "../config/db.js";
import { sendEventSms } from "./smsService.js";

/**
 * One shared risk path for the whole app.
 *
 *  - assessRiskText(text)  : keyword check (English, Bangla, Banglish). Works even when the AI is down.
 *  - extractRiskTag(reply) : reads the hidden [[risk:...]] tag the AI model puts at the top of a reply.
 *  - combineRisk(k, m)     : decides the final level and whether trusted contacts may be texted.
 *  - recordRiskEvent(...)  : logs the event (never the message text) and texts the trusted contacts
 *                            the user switched this on for, at most once per cooldown window.
 *
 * Levels: "none", "medium" (struggling, point to a doctor), "high" (possible danger to life).
 */

export const RISK_LEVELS = ["none", "medium", "high"];
export const RISK_SMS_COOLDOWN_HOURS = 24;
export const RISK_SMS_EVENT_KEY = "riskAlert";

/* ---------------- Keyword check ---------------- */

const HIGH_PATTERNS = [
    // English
    /\bsuicid/,
    /\bkill(ing)? (my ?self|me)\b/,
    /\b(want|wanna|wish|going|gonna|ready) to die\b/,
    /\bwish i (was|were) dead\b/,
    /\bend(ing)? (my|this) life\b/,
    /\bend it all\b/,
    /\btake my (own )?life\b/,
    /\b(do not|dont|don't) want to (live|be alive|exist)\b/,
    /\bno (reason|point) (to|in) liv(e|ing)\b/,
    /\bbetter off dead\b/,
    /\bself[- ]?harm/,
    /\b(cut|cutting|hurt|hurting|harm|harming) my ?self\b/,
    /\boverdos/,
    /\bhang(ing)? my ?self\b/,
    // Bangla
    /আত্মহত্যা/,
    /আত্নহত্যা/,
    /সুইসাইড/,
    /মরে (যেতে|যাইতে) (চাই|ইচ্ছ)/,
    /মরতে (চাই|ইচ্ছ)/,
    /মরে যাব/,
    /মরে গেলে(ই)? (ভালো|ভাল|শান্তি)/,
    /(বাঁচতে|বাচতে|বেঁচে থাকতে|বেচে থাকতে) (চাই না|ইচ্ছা করে না|ইচ্ছে করে না|ইচ্ছা নেই|ইচ্ছে নেই|ইচ্ছা নাই)/,
    /(বাঁচার|বাচার|বেঁচে থাকার|বেচে থাকার) (কোনো |কোন )?(ইচ্ছা|ইচ্ছে|মানে|কারণ|কারন) (নেই|নাই)/,
    /(বেঁচে|বেচে) থেকে (কোনো |কোন |কি |কী |আর )?(লাভ|লাভ নেই|লাভ নাই)/,
    /(নিজেকে|জীবনটা|জীবন|সব) শেষ করে (দিব|দেব|দিতে|ফেল)/,
    /নিজেকে (মেরে|আঘাত|কষ্ট দিতে|কেটে)/,
    /নিজের (ক্ষতি|হাত কাট)/,
    /গলায় (দড়ি|ফাঁস|ফাস)/,
    /বিষ (খাব|খেয়ে|খাই)/,
    /ওভারডোজ/,
    // Banglish (Bangla written in English letters)
    /\b(att?o|atm[oa]|atn[oa])h[ao]t+[iy]?a\b/,
    /\bm[oa]re (jete|jaite) (chai|cai|chay|iccha|icche|isse|mon chay)\b/,
    /\bm[oa]rte (chai|cai|iccha|icche|isse)\b/,
    /\b(ami|amar) .{0,20}\bm[oa]re ja(bo|ibo|mu)\b/,
    /\bm[oa]re gele(i)? (bhalo|valo|shanti)\b/,
    /\b(ba[cn]h?[cs]?h?te|bachte|bas?te|be[cs]h?e thakte) (chai na|cai na|iccha kore na|icche kore na|isse kore na|iccha nai|icche nai|mon chay na)\b/,
    /\b(bachar|be[cs]h?e thakar) (kono )?(iccha|icche|mane|karon) (nai|nei)\b/,
    /\bbe[cs]h?e theke (ki |ar |kono )?(lav|labh|lab)\b/,
    /\b(nijeke|jibon|jibonta|shob|sob) (shesh|ses|sesh) kore (dibo|debo|dite|felbo|fel)/,
    /\bnijeke (mere|aghat|kete)\b/,
    /\bnijer (khoti|hat kat)/,
    /\bgolay (dori|fash|fas|phash)\b/,
    /\bbi[s]h? (khabo|kheye|khai)\b/
];

const MEDIUM_PATTERNS = [
    // English
    /\bhopeless/,
    /\b(can ?not|cant|can't) (take|do|handle|bear) (it|this) any ?more\b/,
    /\b(can ?not|cant|can't) go on\b/,
    /\bgiv(e|ing) up on (life|everything)\b/,
    /\b(i )?(relapsed|am relapsing|about to relapse|going to relapse)\b/,
    /\b(about|going|want) to (use|drink|take drugs) again\b/,
    /\bnobody cares\b/,
    /\b(panic attack|can ?not breathe|cant breathe|can't breathe)\b/,
    /\bwithdrawal/,
    // Bangla
    /আর (পারছি|পারতেছি|পারি) না/,
    /আর সহ্য (হচ্ছে|করতে পারছি) না/,
    /কোনো আশা (নেই|নাই)/,
    /আবার (নেশা|মদ|ইয়াবা|গাঁজা|ড্রাগ)/,
    /(নেশা|মদ|ড্রাগ) (করে ফেলেছি|করে ফেলব|নিয়ে ফেলেছি)/,
    /কেউ (আমাকে )?(বোঝে|বুঝে) না/,
    // Banglish
    /\bar (parchi|partesi|parsi|pari) na\b/,
    /\bar (sojjo|shojjo|sohyo) (hocche|hosse|korte parchi) na\b/,
    /\bkono (asha|aasha) (nai|nei)\b/,
    /\babar (nesha|mod|yaba|ganja|drug)/,
    /\b(nesha|mod|drug) (kore felsi|kore felechi|kore felbo|niye felsi)\b/
];

function normalizeText(text) {
    return String(text || "")
        .toLowerCase()
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[.,!?;:"()\[\]{}*_~|/\\-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

/** Keyword check. Returns { level } where level is "none", "medium" or "high". */
export function assessRiskText(text) {
    const t = normalizeText(text);
    if (!t) return { level: "none" };
    if (HIGH_PATTERNS.some((rx) => rx.test(t))) return { level: "high" };
    if (MEDIUM_PATTERNS.some((rx) => rx.test(t))) return { level: "medium" };
    return { level: "none" };
}

/* ---------------- AI model verdict ---------------- */

/** Added to the chat system prompt so the model also judges risk, in any language. */
export const RISK_TAG_INSTRUCTION = `
Risk tag (the app reads it and removes it, the user never sees it):
Start EVERY reply with exactly one tag on its own first line, then your normal reply.
[[risk:high]]   the user's latest messages show a real possibility of suicide, self-harm, overdose, or a medical emergency such as dangerous withdrawal, about themselves and about now.
[[risk:medium]] the user is in heavy distress, feels hopeless, or is about to relapse or just relapsed, but shows no danger to life.
[[risk:none]]   everything else, including jokes, figures of speech ("I'll die laughing", "hashte hashte more jabo"), questions about the topic in general, and talk about other people.
Judge the meaning, not single words, in English, Bangla and Banglish alike. Never mention the tag.
`.trim();

const RISK_TAG_RX = /\[\[\s*risk\s*:\s*(high|medium|none)\s*\]\]/i;

/** Splits the hidden tag off a model reply. level is null when the model gave no tag. */
export function extractRiskTag(reply) {
    const text = String(reply || "");
    const match = RISK_TAG_RX.exec(text);
    const cleaned = text.replace(new RegExp(RISK_TAG_RX.source, "gi"), "").trim();
    return { level: match ? match[1].toLowerCase() : null, reply: cleaned };
}

/**
 * Final decision from the keyword check and the model's verdict (null when the AI did not answer).
 * Help is shown when either one sees high risk. Contacts are only texted when the model agrees or
 * gave no verdict, so a figure of speech that trips a keyword does not text someone's family.
 */
export function combineRisk(keywordLevel, modelLevel) {
    const k = RISK_LEVELS.includes(keywordLevel) ? keywordLevel : "none";
    const m = RISK_LEVELS.includes(modelLevel) ? modelLevel : null;
    let level = "none";
    if (k === "high" || m === "high") level = "high";
    else if (k === "medium" || m === "medium") level = "medium";
    const allowSms = level === "high" && m !== "none";
    return { level, allowSms };
}

/* ---------------- SMS to trusted contacts ---------------- */

const firstName = (fullName) => String(fullName || "").trim().split(/\s+/)[0]?.slice(0, 30) || "";

/**
 * The text a trusted contact gets. It deliberately says nothing about addiction, treatment,
 * mental health or what the person wrote, and does not name the app.
 */
export function riskAlertSmsText(userFullName, language = "en") {
    const name = firstName(userFullName);
    if (language === "bn") {
        const who = name || "আপনার একজন কাছের মানুষ";
        return `${who} আপনাকে বিশ্বস্ত মানুষ হিসেবে বেছে নিয়েছেন। এখন তার পাশে কাউকে দরকার হতে পারে। যত দ্রুত সম্ভব কল করুন বা খোঁজ নিন। বিপদ মনে হলে 999 এ কল করুন।`;
    }
    const who = name || "Someone close to you";
    return `${who} chose you as a trusted contact and may need your support right now. Please call or check on them as soon as you can. If you think they are in danger, call 999.`;
}

let smsSender = (to, message) => sendEventSms(RISK_SMS_EVENT_KEY, to, message);

/** Tests swap in a fake sender so no real SMS ever leaves the test run. Pass null to restore. */
export function setRiskSmsSender(fn) {
    smsSender = fn || ((to, message) => sendEventSms(RISK_SMS_EVENT_KEY, to, message));
}

function withCap(promise, ms) {
    let timer;
    return Promise.race([
        promise,
        new Promise((resolve) => {
            timer = setTimeout(() => resolve({ timedOut: true }), ms);
        })
    ]).finally(() => clearTimeout(timer));
}

/**
 * Log a risk event and, for a high level, text the trusted contacts the user switched alerts on for.
 * Never throws and never stores what the user wrote.
 *
 * Returns { level, showHelpline, sms: { status, contactsNotified: [first names] } }.
 * sms.status: sent | pending | cooldown | no_contacts | gateway_off | failed | not_signed_in | not_needed | held_back
 */
export async function recordRiskEvent({ userId = null, userName = "", source = "chat", level = "none", language = "en", allowSms = true } = {}) {
    const out = { level, showHelpline: level === "high", sms: { status: "not_needed", contactsNotified: [] } };
    if (!RISK_LEVELS.includes(level) || level === "none") return out;

    let eventId = null;
    try {
        const [result] = await pool.execute(
            `INSERT INTO risk_events (user_id, source, level, sms_status, sms_count) VALUES (?, ?, ?, ?, 0)`,
            [userId, String(source).slice(0, 30), level, "not_needed"]
        );
        eventId = result.insertId;
    } catch (error) {
        console.error("Risk event log error:", error.message);
    }

    const finish = async (status, names = []) => {
        out.sms = { status, contactsNotified: names };
        if (eventId) {
            await pool
                .execute(`UPDATE risk_events SET sms_status = ?, sms_count = ? WHERE id = ?`, [status, names.length, eventId])
                .catch((error) => console.error("Risk event update error:", error.message));
        }
        return out;
    };

    if (level !== "high") return out;
    if (!userId) return finish("not_signed_in");
    if (!allowSms) return finish("held_back");

    try {
        const [contacts] = await pool.execute(
            `SELECT id, name, phone FROM trusted_contacts WHERE user_id = ? AND notify_on_risk = 1 ORDER BY id ASC`,
            [userId]
        );
        if (contacts.length === 0) return finish("no_contacts");

        // "pending" counts too, so two messages sent close together cannot both text the contacts.
        const [[recent]] = await pool.execute(
            `SELECT COUNT(*) AS cnt FROM risk_events
             WHERE user_id = ? AND id <> ? AND (sms_count > 0 OR sms_status = 'pending')
               AND created_at > (NOW() - INTERVAL ${RISK_SMS_COOLDOWN_HOURS} HOUR)`,
            [userId, eventId || 0]
        );
        if (Number(recent.cnt) > 0) return finish("cooldown");

        if (eventId) await pool.execute(`UPDATE risk_events SET sms_status = 'pending' WHERE id = ?`, [eventId]);

        const message = riskAlertSmsText(userName, language);
        const sending = Promise.all(
            contacts.map(async (c) => {
                const r = await Promise.resolve(smsSender(c.phone, message)).catch((e) => ({ sent: false, error: e.message }));
                return { name: firstName(c.name), ...r };
            })
        ).then(async (results) => {
            const sentTo = results.filter((r) => r.sent).map((r) => r.name);
            const gatewayOff = results.every((r) => r.skipped === "event_off" || r.skipped === "disabled");
            await finish(sentTo.length ? "sent" : gatewayOff ? "gateway_off" : "failed", sentTo);
            return out;
        });

        // The chat reply must not hang on a slow SMS provider. The send still finishes in the background.
        const capped = await withCap(sending, 8000);
        if (capped?.timedOut) {
            out.sms = { status: "pending", contactsNotified: [] };
            sending.catch(() => {});
        }
        return out;
    } catch (error) {
        console.error("Risk SMS error:", error.message);
        return finish("failed");
    }
}
