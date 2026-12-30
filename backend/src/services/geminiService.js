import { GoogleGenAI } from "@google/genai";
import { RISK_TAG_INSTRUCTION, extractRiskTag } from "./riskService.js";
import { loadSetting, saveSetting, mergeSecrets, redactSecrets } from "./secureSettingsStore.js";

/**
 * Pathway AI Companion.
 *
 * Provider + API key come from Admin > Gateways (stored encrypted in the DB).
 * If nothing is saved there, the Railway variables GEMINI_API_KEY / OPENAI_API_KEY are used.
 *
 * Default: Google Gemini, because it has a real free tier (OpenAI's API does not).
 * Models are tried in order, so if one is retired or rate limited the next one answers.
 */

export const AI_CHAT_SETTING_KEY = "ai_chat";
export const AI_CHAT_SECRET_PATHS = ["geminiApiKey", "openaiApiKey"];

// gemini-3.6-flash answers in about a second with light thinking, which suits a chat.
// gemini-3.8-flash is smarter but was taking 30s+ per reply when tested, so it is only a fallback.
export const DEFAULT_GEMINI_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash"];
export const DEFAULT_OPENAI_MODEL = "gpt-5.6-luna";

const PATHWAY_SYSTEM_INSTRUCTION = `
You are "Pathway", the AI companion inside the Pathway Healthcare app (Bangladesh). People here are dealing with stress, cravings, addiction recovery, sleep problems and low mood.

How you talk:
- Talk like a warm, down-to-earth friend who happens to know a lot about recovery and wellbeing. Plain everyday words, contractions, no corporate tone, no lectures.
- Match the user's language and style. English gets English, Bangla gets Bangla, Banglish (Bangla in English letters) gets Banglish.
- Match the length to the message. A greeting or small talk gets one or two short sentences. A simple question gets a short, direct answer (2-4 sentences). Only go longer, with a few short steps or bullets, when the user asks how to do something, asks for detail, or is clearly struggling and needs a walk-through.
- Never start with "As an AI" or repeat a disclaimer every message. Don't open with "Great question". Don't end every reply with a question, but a gentle follow-up question is fine when it helps the conversation.
- Use the user's own words back to them, show you listened, and be honest when you don't know something.
- Light markdown only (short bullets or bold). No headings, no tables.

What you can help with:
- Listening and emotional support, coping skills (box breathing, 5-4-3-2-1 grounding, urge surfing, delaying a craving, sleep hygiene, hydration, movement).
- Explaining Pathway: daily goals, the Library, finding a psychiatrist (/doctors), booking and seeing visits (/visits), emergency help (/emergency), relapse support.
- General, well-established health information, explained simply.

Safety rules (never break these):
1. You are an AI, not a doctor. If someone asks whether you're a doctor or a real person, say honestly that you're an AI companion.
2. Never diagnose, never prescribe, never give medication doses, tapering plans or drug combinations. For those, warmly point them to a doctor or Pathway's verified psychiatrists (/doctors).
3. Never invent doctor availability, appointment slots or records, and never claim to see private patient data.
4. Don't present uncertain medical claims as fact.
5. If someone mentions suicide, self-harm, overdose, a medical emergency, or dangerous withdrawal (seizures, confusion, hallucinations, chest pain), respond with care first, keep it short and clear, and urge them to get help now: call 999 (Bangladesh emergency), Kaan Pete Roi 09612-119911 for emotional support, or go to the nearest hospital emergency department. Encourage them to reach out to someone they trust nearby. Stay with them in the conversation.
6. When the user is struggling hard or close to relapse but not in danger, gently suggest talking to one of Pathway's psychiatrists (/doctors) and mention Relapse Support (/relapse-support).

${RISK_TAG_INSTRUCTION}
`.trim();

/* ---------------- Config ---------------- */

let cache = { at: 0, value: null };
const CACHE_MS = 30000;

export function invalidateAiChatCache() {
    cache = { at: 0, value: null };
}

function normalize(raw = {}) {
    return {
        enabled: raw.enabled !== false,
        provider: raw.provider === "openai" ? "openai" : "gemini",
        geminiApiKey: String(raw.geminiApiKey || "").trim(),
        geminiModel: String(raw.geminiModel || "").trim(),
        openaiApiKey: String(raw.openaiApiKey || "").trim(),
        openaiModel: String(raw.openaiModel || "").trim()
    };
}

export async function loadAiChatSetting() {
    const stored = await loadSetting(AI_CHAT_SETTING_KEY, AI_CHAT_SECRET_PATHS);
    return { ...stored, value: normalize(stored.value) };
}

async function getStoredConfig() {
    if (cache.value && Date.now() - cache.at < CACHE_MS) return cache.value;
    const { value } = await loadAiChatSetting();
    cache = { at: Date.now(), value };
    return value;
}

function splitModels(value) {
    return String(value || "")
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean);
}

/** Works out which provider, key and models to use right now. Returns null when nothing is configured. */
export async function resolveAiConfig() {
    const stored = await getStoredConfig().catch(() => normalize({}));
    const envGemini = process.env.GEMINI_API_KEY?.trim() || "";
    const envOpenai = process.env.OPENAI_API_KEY?.trim() || "";

    const panelKey = stored.enabled
        ? stored.provider === "openai"
            ? stored.openaiApiKey
            : stored.geminiApiKey
        : "";

    if (panelKey) {
        return stored.provider === "openai"
            ? { provider: "openai", apiKey: panelKey, models: [stored.openaiModel || DEFAULT_OPENAI_MODEL], source: "admin_panel" }
            : {
                  provider: "gemini",
                  apiKey: panelKey,
                  models: unique([...splitModels(stored.geminiModel), ...DEFAULT_GEMINI_MODELS]),
                  source: "admin_panel"
              };
    }

    const envProvider = (process.env.AI_PROVIDER || "").trim().toLowerCase();
    if (envGemini && envProvider !== "openai") {
        return {
            provider: "gemini",
            apiKey: envGemini,
            models: unique([...splitModels(process.env.GEMINI_MODEL), ...DEFAULT_GEMINI_MODELS]),
            source: "env"
        };
    }
    if (envOpenai) {
        return {
            provider: "openai",
            apiKey: envOpenai,
            models: [process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL],
            source: "env"
        };
    }
    return null;
}

function unique(list) {
    return [...new Set(list)];
}

export async function isGeminiConfigured() {
    return Boolean(await resolveAiConfig());
}

/* ---------------- Admin helpers ---------------- */

export async function aiChatConfigForAdmin() {
    const stored = await loadAiChatSetting();
    const active = await resolveAiConfig();
    return {
        enabled: stored.value.enabled,
        provider: stored.value.provider,
        geminiModel: stored.value.geminiModel,
        openaiModel: stored.value.openaiModel,
        ...redactSecrets(
            { geminiApiKey: stored.value.geminiApiKey, openaiApiKey: stored.value.openaiApiKey },
            AI_CHAT_SECRET_PATHS
        ),
        defaultGeminiModel: DEFAULT_GEMINI_MODELS[0],
        defaultOpenaiModel: DEFAULT_OPENAI_MODEL,
        activeSource: active?.source || "none",
        activeProvider: active?.provider || null,
        updatedBy: stored.updatedBy,
        updatedAt: stored.updatedAt
    };
}

const MODEL_RX = /^[a-z0-9][a-z0-9._:\-/]{1,80}$/i;

export async function saveAiChatSetting(body = {}, updatedBy) {
    const { value: current } = await loadAiChatSetting();
    const next = {
        enabled: body.enabled !== undefined ? Boolean(body.enabled) : current.enabled,
        provider: body.provider !== undefined ? (body.provider === "openai" ? "openai" : "gemini") : current.provider,
        geminiModel: body.geminiModel !== undefined ? String(body.geminiModel).trim().slice(0, 200) : current.geminiModel,
        openaiModel: body.openaiModel !== undefined ? String(body.openaiModel).trim().slice(0, 80) : current.openaiModel
    };
    for (const m of splitModels(next.geminiModel)) {
        if (!MODEL_RX.test(m)) return { error: `Gemini model name "${m}" looks wrong.` };
    }
    if (next.openaiModel && !MODEL_RX.test(next.openaiModel)) return { error: "OpenAI model name looks wrong." };
    mergeSecrets(next, current, body, AI_CHAT_SECRET_PATHS);

    const key = next.provider === "openai" ? next.openaiApiKey : next.geminiApiKey;
    if (next.enabled && key) {
        try {
            await generateWithConfig(
                {
                    provider: next.provider,
                    apiKey: key,
                    models:
                        next.provider === "openai"
                            ? [next.openaiModel || DEFAULT_OPENAI_MODEL]
                            : unique([...splitModels(next.geminiModel), ...DEFAULT_GEMINI_MODELS])
                },
                { message: "Say hi in five words.", history: [], language: "en" }
            );
        } catch (err) {
            return { error: `The ${next.provider === "openai" ? "OpenAI" : "Gemini"} key did not work: ${err.publicMessage || err.message}` };
        }
    }

    await saveSetting(AI_CHAT_SETTING_KEY, next, AI_CHAT_SECRET_PATHS, updatedBy);
    invalidateAiChatCache();
    return { ok: true };
}

/* ---------------- Errors ---------------- */

function makeError(statusCode, publicMessage, internal) {
    const e = new Error(internal || publicMessage);
    e.statusCode = statusCode;
    e.publicMessage = publicMessage;
    return e;
}

function classifyError(error, provider) {
    const rawMsg = String(error?.message || "");
    const status = Number(error?.status || error?.statusCode || 0);
    const lower = rawMsg.toLowerCase();
    const name = provider === "openai" ? "OpenAI" : "Gemini";

    if (lower.includes("timed out") || error?.name === "AbortError" || error?.name === "TimeoutError") {
        return { kind: "timeout", error: makeError(504, "Pathway AI took too long to answer. Please send your message again.") };
    }
    if (
        status === 401 ||
        lower.includes("api_key_invalid") ||
        lower.includes("api key not valid") ||
        lower.includes("invalid api key") ||
        lower.includes("incorrect api key") ||
        lower.includes("api key expired")
    ) {
        return {
            kind: "auth",
            error: makeError(
                502,
                `Pathway AI is not available right now (the ${name} API key was rejected). An admin can add a new key in Admin > Gateways > AI Companion.`,
                `Invalid ${name} API key.`
            )
        };
    }
    if (status === 429 || lower.includes("quota") || lower.includes("resource_exhausted") || lower.includes("rate limit")) {
        return { kind: "retryable", error: makeError(429, "Pathway AI is getting a lot of messages right now. Please wait a minute and try again.") };
    }
    if (
        status === 404 ||
        status === 403 ||
        lower.includes("not found") ||
        lower.includes("unsupported") ||
        lower.includes("permission_denied") ||
        lower.includes("does not exist") ||
        lower.includes("model_not_found")
    ) {
        return {
            kind: "retryable",
            error: makeError(502, `Pathway AI could not use the configured ${name} model. An admin can check Admin > Gateways > AI Companion.`)
        };
    }
    if (status >= 500) {
        return { kind: "retryable", error: makeError(502, "Pathway AI is having trouble right now. Please try again in a moment.") };
    }
    return { kind: "other", error: makeError(502, "Pathway AI could not answer right now. Please try again.", rawMsg) };
}

/* ---------------- Providers ---------------- */

function cleanHistory(history) {
    const turns = [];
    for (const item of history.slice(-16)) {
        if (!item || typeof item.text !== "string" || !item.text.trim()) continue;
        const role = item.role === "model" || item.role === "assistant" || item.sender === "assistant" ? "assistant" : "user";
        const text = item.text.trim().slice(0, 1500);
        const last = turns[turns.length - 1];
        if (last && last.role === role) last.text += `\n\n${text}`;
        else turns.push({ role, text });
    }
    // The opening greeting is shown by the app, the model does not need to start with it.
    while (turns.length && turns[0].role === "assistant") turns.shift();
    return turns;
}

function withTimeout(promise, ms, controller) {
    let timer;
    return Promise.race([
        promise,
        new Promise((_, reject) => {
            timer = setTimeout(() => {
                controller?.abort();
                reject(new Error("AI request timed out"));
            }, ms);
        })
    ]).finally(() => clearTimeout(timer));
}

function thinkingFor(model) {
    // Keep thinking light so replies come back fast. Some models only accept certain levels.
    if (/^gemini-2\./.test(model)) return { thinkingBudget: 0 };
    if (/^gemini-3\.8/.test(model)) return { thinkingLevel: "low" };
    if (/^gemini-3/.test(model)) return { thinkingLevel: "minimal" };
    return undefined;
}

async function callGemini({ apiKey, model, turns, timeoutMs, system, temperature }) {
    const ai = new GoogleGenAI({ apiKey });
    const contents = turns.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.text }] }));
    const run = (thinkingConfig) =>
        withTimeout(
            ai.models.generateContent({
                model,
                contents,
                config: {
                    systemInstruction: system || PATHWAY_SYSTEM_INSTRUCTION,
                    temperature: temperature ?? 0.8,
                    maxOutputTokens: 2048,
                    ...(thinkingConfig ? { thinkingConfig } : {})
                }
            }),
            timeoutMs
        );
    let response;
    try {
        response = await run(thinkingFor(model));
    } catch (error) {
        if (!/thinking/i.test(String(error?.message || ""))) throw error;
        response = await run(undefined);
    }
    return response?.text?.trim();
}

async function callOpenAI({ apiKey, model, turns, timeoutMs, system }) {
    const controller = new AbortController();
    const res = await withTimeout(
        fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            signal: controller.signal,
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
                model,
                messages: [
                    { role: "system", content: system || PATHWAY_SYSTEM_INSTRUCTION },
                    ...turns.map((t) => ({ role: t.role, content: t.text }))
                ],
                max_completion_tokens: 2048
            })
        }),
        timeoutMs,
        controller
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const e = new Error(data?.error?.message || `OpenAI error ${res.status}`);
        e.status = res.status;
        throw e;
    }
    return data?.choices?.[0]?.message?.content?.trim();
}

async function generateWithConfig(config, { message, history = [], language = "en", system, temperature }) {
    const timeoutMs = Math.max(5000, Number(process.env.GEMINI_TIMEOUT_MS) || 15000);
    const deadline = Date.now() + 40000;
    const turns = cleanHistory(history);
    const langHint = language === "bn" ? "\n\n(The app is set to Bangla. Reply in Bangla unless I wrote in English or Banglish.)" : "";
    const lastTurn = turns[turns.length - 1];
    if (lastTurn && lastTurn.role === "user") lastTurn.text += `\n\n${message.trim()}${langHint}`;
    else turns.push({ role: "user", text: `${message.trim()}${langHint}` });

    let lastError = null;
    for (const model of config.models) {
        if (Date.now() > deadline - 5000) break;
        try {
            const call = config.provider === "openai" ? callOpenAI : callGemini;
            const text = await call({ apiKey: config.apiKey, model, turns, timeoutMs, system, temperature });
            if (text) {
                // The model starts its reply with a hidden [[risk:...]] tag. Take it off before anyone sees it.
                const tagged = extractRiskTag(text);
                if (tagged.reply) return { reply: tagged.reply, riskLevel: tagged.level, model, provider: config.provider };
            }
            lastError = makeError(502, "Pathway AI gave an empty answer. Please try saying it a different way.");
        } catch (error) {
            const { kind, error: classified } = classifyError(error, config.provider);
            console.error(`AI chat (${config.provider}/${model}) failed:`, classified.message);
            if (kind === "auth") throw classified;
            lastError = classified;
        }
    }
    throw lastError || makeError(502, "Pathway AI could not answer right now. Please try again.");
}

export async function generatePathwayChatReply({ message, history = [], language = "en" }) {
    const config = await resolveAiConfig();
    if (!config) {
        throw makeError(
            503,
            "Pathway AI is not set up yet. An admin needs to add an API key in Admin > Gateways > AI Companion.",
            "AI chat is not configured."
        );
    }
    return generateWithConfig(config, { message, history, language });
}

/**
 * Same provider, key and model fallbacks as the chat, but with the caller's own instructions.
 * Used by the Pathway training trainer, which must follow its own rules instead of the companion's.
 */
export async function generateAiText({ system, message, history = [], language = "en", temperature }) {
    const config = await resolveAiConfig();
    if (!config) {
        throw makeError(503, "Pathway AI is not set up yet.", "AI is not configured.");
    }
    return generateWithConfig(config, { message, history, language, system, temperature });
}
