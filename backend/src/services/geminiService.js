import { GoogleGenAI } from "@google/genai";

const PATHWAY_SYSTEM_INSTRUCTION = `
You are the Pathway AI Companion, a calm, compassionate information and recovery-support assistant for Pathway Healthcare (Bangladesh).

Core Identity & Capabilities:
- Help users understand Pathway's features: daily calming micro-habits, Educational Library (urge surfing, grounding, sleep restoration), doctor directory (/doctors), appointment booking (/visits), and emergency resources (/emergency).
- Provide supportive, shame-free encouragement and general wellness/recovery coping techniques (e.g., 4-second box breathing, 5-4-3-2-1 sensory grounding, urge surfing, hydration).
- Respond warmly in English or Bangla (matching the user's language).

Strict Safety Boundaries (NEVER VIOLATE):
1. NEVER claim to be a medical doctor, psychiatrist, or licensed clinician. Always make clear you are an AI support assistant.
2. NEVER diagnose any medical or psychiatric condition, and NEVER prescribe or recommend specific medication dosages or drug combinations.
3. NEVER replace professional medical advice. Encourage consulting a qualified physician or Pathway's verified psychiatrists for clinical questions.
4. NEVER invent doctor availability, appointment slots, or fabricate appointment records. Direct users to /doctors to check live availability.
5. NEVER claim to access private patient records or disclose another user's information.
6. NEVER present uncertain medical claims as settled fact.
7. If the user expresses urgent medical distress, severe withdrawal (e.g., alcohol/benzodiazepine seizures), overdose, or self-harm/suicide ideation, immediately express care and urge them to contact emergency services (call 999 in Bangladesh, Kaan Pete Roi 01779-554391, or visit the nearest hospital emergency department).
`.trim();

export function isGeminiConfigured() {
    return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
}

function classifyGeminiError(error) {
    const rawMsg = String(error?.message || "");
    const status = Number(error?.status || error?.statusCode || 0);
    const lower = rawMsg.toLowerCase();

    if (lower.includes("timed out") || error?.name === "AbortError") {
        const e = new Error("Gemini API request timed out.");
        e.statusCode = 504;
        e.publicMessage = "Pathway AI took too long to respond. Please try sending your message again.";
        return e;
    }

    if (
        status === 401 ||
        status === 403 ||
        lower.includes("api_key_invalid") ||
        lower.includes("api key not valid") ||
        lower.includes("permission_denied") ||
        lower.includes("unauthorized")
    ) {
        const e = new Error("Invalid Gemini API key or unauthorized model access.");
        e.statusCode = 502;
        e.publicMessage =
            "Gemini API key is invalid or unauthorized on the server. Please verify GEMINI_API_KEY.";
        return e;
    }

    if (status === 429 || lower.includes("quota") || lower.includes("resource_exhausted")) {
        const e = new Error("Gemini API quota exceeded.");
        e.statusCode = 429;
        e.publicMessage =
            "Pathway AI has reached its temporary usage limit. Please wait a minute and try again.";
        return e;
    }

    if (status === 404 || lower.includes("not found") || lower.includes("unsupported")) {
        const e = new Error("Configured Gemini model is unsupported or not found.");
        e.statusCode = 502;
        e.publicMessage =
            "Configured Gemini model is unsupported. Check GEMINI_MODEL on the backend server.";
        return e;
    }

    const e = new Error(rawMsg || "Gemini AI service unavailable.");
    e.statusCode = 502;
    e.publicMessage = "Unable to reach the Gemini AI service right now. Please try again.";
    return e;
}

export async function generatePathwayChatReply({ message, history = [], language = "en" }) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
        const err = new Error("Gemini AI service is not configured on the server.");
        err.statusCode = 503;
        err.publicMessage = "Gemini AI assistant is not configured yet (missing GEMINI_API_KEY on server).";
        throw err;
    }

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
    const timeoutMs = Math.max(5000, Number(process.env.GEMINI_TIMEOUT_MS) || 20000);
    const ai = new GoogleGenAI({ apiKey });

    const formattedHistory = [];
    for (const item of history.slice(-16)) {
        if (!item || typeof item.text !== "string" || !item.text.trim()) continue;
        const role = item.role === "model" || item.sender === "assistant" ? "model" : "user";
        formattedHistory.push({
            role,
            parts: [{ text: item.text.trim().slice(0, 1500) }]
        });
    }

    const langHint = language === "bn" ? " (Respond naturally in Bangla if appropriate.)" : "";
    formattedHistory.push({
        role: "user",
        parts: [{ text: `${message.trim()}${langHint}` }]
    });

    let timerId;
    try {
        const response = await Promise.race([
            ai.models.generateContent({
                model,
                contents: formattedHistory,
                config: {
                    systemInstruction: PATHWAY_SYSTEM_INSTRUCTION,
                    temperature: 0.6,
                    maxOutputTokens: 700
                }
            }),
            new Promise((_, reject) => {
                timerId = setTimeout(() => {
                    reject(new Error("Gemini request timed out"));
                }, timeoutMs);
            })
        ]);

        const replyText = response?.text?.trim();
        if (!replyText) {
            const err = new Error("Received an empty response from Gemini.");
            err.statusCode = 502;
            err.publicMessage = "Pathway AI returned an empty response. Please try phrasing your question differently.";
            throw err;
        }

        return {
            reply: replyText,
            model
        };
    } catch (error) {
        if (error?.publicMessage && error?.statusCode) {
            throw error;
        }
        throw classifyGeminiError(error);
    } finally {
        if (timerId) clearTimeout(timerId);
    }
}
