import { generatePathwayChatReply, isGeminiConfigured } from "../services/geminiService.js";
import { assessRiskText, combineRisk, recordRiskEvent } from "../services/riskService.js";

/**
 * Works out the final risk for this message, logs it, texts trusted contacts when the user
 * allowed that, and returns what the chat screen needs to show.
 */
async function handleRisk(req, { message, modelLevel, language }) {
    const keyword = assessRiskText(message);
    const { level, allowSms } = combineRisk(keyword.level, modelLevel);
    const outcome = await recordRiskEvent({
        userId: req.user?.role === "patient" ? req.user.id : null,
        userName: req.user?.full_name || "",
        source: "chat",
        level,
        language,
        allowSms
    });
    return {
        level: outcome.level,
        showHelpline: outcome.showHelpline,
        suggestDoctor: outcome.level !== "none",
        sms: outcome.sms
    };
}

// POST /api/chat/message
export const sendChatMessage = async (req, res) => {
    let risk = null;
    try {
        const { message, history = [], language = "en" } = req.body || {};

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Message cannot be empty."
            });
        }

        if (message.trim().length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Message is too long (maximum 2000 characters)."
            });
        }

        if (!Array.isArray(history) || history.length > 30) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation history format."
            });
        }

        for (const entry of history) {
            if (
                !entry ||
                typeof entry !== "object" ||
                typeof entry.text !== "string" ||
                entry.text.length > 2000
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid message item in conversation context."
                });
            }
        }

        const lang = language === "bn" ? "bn" : "en";

        if (!(await isGeminiConfigured())) {
            // The AI is off, but the keyword check and the safety net still work.
            risk = await handleRisk(req, { message, modelLevel: null, language: lang });
            return res.status(503).json({
                success: false,
                crisisDetected: risk.showHelpline,
                risk,
                message: "Pathway AI is not set up yet. An admin needs to add an API key in Admin > Gateways > AI Companion."
            });
        }

        let result;
        try {
            result = await generatePathwayChatReply({ message: message.trim(), history, language: lang });
        } catch (aiError) {
            // The AI failed to answer. Still act on what the keyword check sees.
            risk = await handleRisk(req, { message, modelLevel: null, language: lang });
            throw aiError;
        }

        risk = await handleRisk(req, { message, modelLevel: result.riskLevel, language: lang });

        return res.json({
            success: true,
            reply: result.reply,
            model: result.model,
            crisisDetected: risk.showHelpline,
            risk
        });
    } catch (error) {
        const statusCode = error.statusCode || 502;
        console.error("Chat Message Error (redacted-safe):", error.message);
        return res.status(statusCode).json({
            success: false,
            ...(risk ? { crisisDetected: risk.showHelpline, risk } : {}),
            message:
                error.publicMessage ||
                (statusCode === 503
                    ? "Pathway AI is not set up yet. An admin needs to add an API key in Admin > Gateways > AI Companion."
                    : "Unable to get a response from the AI assistant right now. Please try again.")
        });
    }
};
