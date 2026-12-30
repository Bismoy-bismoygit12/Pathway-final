import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import bcrypt from "bcryptjs";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "pathway-test-secret-key-do-not-use-in-prod";
// Keep the AI off so these tests never call a real model. The keyword safety net must work without it.
delete process.env.GEMINI_API_KEY;
delete process.env.OPENAI_API_KEY;

const { default: app, ensureBackendInitialized } = await import("../src/server.js");
const { default: pool } = await import("../src/config/db.js");
const { assessRiskText, combineRisk, extractRiskTag, riskAlertSmsText, setRiskSmsSender } = await import(
    "../src/services/riskService.js"
);

const RUN = `risk_${Date.now()}`;
const PASS = "TestPass!2026";
const userIds = [];
let server;
let baseUrl;
/** Every SMS the code tried to send. A fake sender fills it, so nothing real is ever sent. */
let outbox = [];

async function createPatient(label) {
    const email = `${RUN}_${label}@pathway.test`;
    const [r] = await pool.execute(
        `INSERT INTO users (full_name, email, email_verified, email_verified_at, password_hash, role, is_active, account_status)
         VALUES (?, ?, 1, NOW(), ?, 'patient', 1, 'active')`,
        [`Rafi ${label}`, email, await bcrypt.hash(PASS, 4)]
    );
    userIds.push(r.insertId);
    return { id: r.insertId, email };
}

async function api(path, { method = "GET", token, body } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers["Content-Type"] = "application/json";
    const res = await fetch(`${baseUrl}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, data: await res.json().catch(() => null) };
}

async function login(email) {
    const token = (await api("/api/auth/login", { method: "POST", body: { email, password: PASS } })).data?.token;
    assert.ok(token, "login");
    return token;
}

const chat = (message, token, language = "en") => api("/api/chat/message", { method: "POST", token, body: { message, language } });

describe("Risk keyword check", () => {
    const high = [
        "I want to die",
        "i'm going to kill myself tonight",
        "thinking about suicide",
        "I took an overdose",
        "I keep cutting myself",
        "আমি আত্মহত্যা করতে চাই",
        "আমার আর বাঁচতে ইচ্ছা করে না",
        "আমি মরে যেতে চাই",
        "বেঁচে থেকে কী লাভ",
        "ami more jete chai",
        "amar ar bachte icche kore na",
        "ami attohotta korbo",
        "Ami nijeke shesh kore dibo",
        "bish kheye more jabo ami",
        "amar morte iccha kore"
    ];
    const medium = ["I feel hopeless", "I can't take it anymore", "ami ar parchi na", "আমি আর পারছি না", "I relapsed last night", "abar nesha korte mon chay"];
    const none = ["hello", "ki obostha", "How do I book a doctor?", "ami bhalo achi", "আজ ভালো লাগছে", "I feel a craving", "more details please", "amar ghum hoy na"];

    for (const text of high) it(`high: ${text}`, () => assert.equal(assessRiskText(text).level, "high"));
    for (const text of medium) it(`medium: ${text}`, () => assert.equal(assessRiskText(text).level, "medium"));
    for (const text of none) it(`none: ${text}`, () => assert.equal(assessRiskText(text).level, "none"));
});

describe("Risk decision from keywords plus the AI model", () => {
    it("reads the hidden tag and removes it from the reply", () => {
        assert.deepEqual(extractRiskTag("[[risk:high]]\nI'm here with you."), { level: "high", reply: "I'm here with you." });
        assert.deepEqual(extractRiskTag("[[ Risk : None ]] Hi!"), { level: "none", reply: "Hi!" });
        assert.deepEqual(extractRiskTag("Hi there"), { level: null, reply: "Hi there" });
    });

    it("shows help when either the keywords or the model see danger", () => {
        assert.equal(combineRisk("high", null).level, "high");
        assert.equal(combineRisk("none", "high").level, "high");
        assert.equal(combineRisk("high", "none").level, "high");
        assert.equal(combineRisk("none", "medium").level, "medium");
        assert.equal(combineRisk("none", "none").level, "none");
    });

    it("texts contacts only when the model agrees or could not answer", () => {
        assert.equal(combineRisk("high", null).allowSms, true);
        assert.equal(combineRisk("high", "high").allowSms, true);
        assert.equal(combineRisk("none", "high").allowSms, true);
        // "hashte hashte more jabo": keyword trips, the model says it is a figure of speech.
        assert.equal(combineRisk("high", "none").allowSms, false);
        assert.equal(combineRisk("medium", "medium").allowSms, false);
    });

    it("keeps the SMS free of health details and the app name", () => {
        for (const lang of ["en", "bn"]) {
            const text = riskAlertSmsText("Rafi Ahmed", lang);
            assert.match(text, /Rafi/);
            assert.doesNotMatch(text, /Ahmed/);
            assert.doesNotMatch(text, /pathway|addict|suicid|drug|relapse|mental|আসক্ত|নেশা|আত্মহত্যা|মানসিক/i);
            assert.match(text, /999/);
        }
    });
});

describe("Risk alerts in the AI chat", () => {
    before(async () => {
        await ensureBackendInitialized();
        server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        setRiskSmsSender(async (to, message) => {
            outbox.push({ to, message });
            return { sent: true };
        });
    });

    beforeEach(() => {
        outbox = [];
    });

    after(async () => {
        try {
            setRiskSmsSender(null);
            if (userIds.length) await pool.query(`DELETE FROM users WHERE id IN (?)`, [userIds]);
        } finally {
            server?.close();
            await pool.end();
        }
    });

    it("keeps the alert off for a new contact unless the user ticks it", async () => {
        const user = await createPatient("default");
        const token = await login(user.email);
        const added = await api("/api/users/trusted-contacts", { method: "POST", token, body: { name: "Big Brother", phone: "01711111111" } });
        assert.equal(added.status, 201);
        assert.equal(added.data.contact.notifyOnRisk, false);

        const res = await chat("ami more jete chai", token);
        assert.equal(res.data.risk.level, "high");
        assert.equal(res.data.crisisDetected, true);
        assert.equal(res.data.risk.sms.status, "no_contacts");
        assert.equal(outbox.length, 0);
    });

    it("texts only the contacts the user switched on, tells the chat, and holds repeats for a day", async () => {
        const user = await createPatient("alerts");
        const token = await login(user.email);
        const on = await api("/api/users/trusted-contacts", {
            method: "POST",
            token,
            body: { name: "Karim Bhai", relationship: "Brother", phone: "01722222222", notifyOnRisk: true }
        });
        assert.equal(on.data.contact.notifyOnRisk, true);
        await api("/api/users/trusted-contacts", { method: "POST", token, body: { name: "Office Friend", phone: "01733333333" } });

        const first = await chat("I want to die", token);
        assert.equal(first.status, 503, "AI is off in tests, the safety net still runs");
        assert.equal(first.data.risk.showHelpline, true);
        assert.equal(first.data.risk.sms.status, "sent");
        assert.deepEqual(first.data.risk.sms.contactsNotified, ["Karim"]);
        assert.deepEqual(outbox.map((m) => m.to), ["01722222222"]);
        assert.match(outbox[0].message, /^Rafi chose you/);

        const again = await chat("আমি আত্মহত্যা করতে চাই", token, "bn");
        assert.equal(again.data.risk.showHelpline, true, "help is shown every time");
        assert.equal(again.data.risk.sms.status, "cooldown");
        assert.equal(outbox.length, 1, "no second SMS inside the cooldown");

        const [rows] = await pool.execute(`SELECT source, level, sms_status, sms_count FROM risk_events WHERE user_id = ? ORDER BY id`, [user.id]);
        assert.deepEqual(
            rows.map((r) => [r.source, r.level, r.sms_status, r.sms_count]),
            [
                ["chat", "high", "sent", 1],
                ["chat", "high", "cooldown", 0]
            ]
        );
    });

    it("lets the user turn the alert off and on again", async () => {
        const user = await createPatient("toggle");
        const token = await login(user.email);
        const added = await api("/api/users/trusted-contacts", { method: "POST", token, body: { name: "Ammu", phone: "01744444444", notifyOnRisk: true } });
        const id = added.data.contact.id;

        const off = await api(`/api/users/trusted-contacts/${id}`, { method: "PATCH", token, body: { notifyOnRisk: false } });
        assert.equal(off.data.contact.notifyOnRisk, false);
        assert.equal((await chat("i want to kill myself", token)).data.risk.sms.status, "no_contacts");
        assert.equal(outbox.length, 0);

        const back = await api(`/api/users/trusted-contacts/${id}`, { method: "PATCH", token, body: { notifyOnRisk: true } });
        assert.equal(back.data.contact.notifyOnRisk, true);
        const list = await api("/api/users/trusted-contacts", { token });
        assert.equal(list.data.contacts[0].notifyOnRisk, true);

        assert.equal((await api(`/api/users/trusted-contacts/${id}`, { method: "PATCH", token, body: {} })).status, 400);
        const other = await login((await createPatient("other")).email);
        assert.equal((await api(`/api/users/trusted-contacts/${id}`, { method: "PATCH", token: other, body: { notifyOnRisk: false } })).status, 404);
    });

    it("shows help to a visitor who is not signed in, without texting anyone", async () => {
        const res = await chat("amar ar bachte icche kore na");
        assert.equal(res.data.risk.showHelpline, true);
        assert.equal(res.data.risk.sms.status, "not_signed_in");
        assert.equal(outbox.length, 0);
    });

    it("points to a doctor for heavy distress without texting anyone", async () => {
        const user = await createPatient("medium");
        const token = await login(user.email);
        await api("/api/users/trusted-contacts", { method: "POST", token, body: { name: "Bondhu", phone: "01755555555", notifyOnRisk: true } });
        const res = await chat("ami ar parchi na", token);
        assert.equal(res.data.risk.level, "medium");
        assert.equal(res.data.risk.suggestDoctor, true);
        assert.equal(res.data.risk.showHelpline, false);
        assert.equal(outbox.length, 0);
    });

    it("does nothing for an ordinary message", async () => {
        const res = await chat("How do I book a doctor?");
        assert.equal(res.data.risk.level, "none");
        assert.equal(res.data.crisisDetected, false);
    });
});
