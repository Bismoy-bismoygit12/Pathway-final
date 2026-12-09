import { generatePathwayChatReply, isGeminiConfigured } from "../services/geminiService.js";

const CRISIS_PATTERNS = [
    /suicide/i,
    /kill myself/i,
    /want to die/i,
    /end my life/i,
    /self[- ]?harm/i,
    /cut myself/i,
    /overdose/i,
    /মরে যেতে চাই/,
    /বাঁচতে ইচ্ছা করে না/,
    /আত্মহত্যা/
];

function isCrisisMessage(text) {
    return CRISIS_PATTERNS.some((rx) => rx.test(text));
}

// POST /api/chat/message
export const sendChatMessage = async (req, res) => {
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

        const crisisDetected = isCrisisMessage(message);

        if (!(await isGeminiConfigured())) {
            return res.status(503).json({
                success: false,
                crisisDetected,
                message: "Pathway AI is not set up yet. An admin needs to add an API key in Admin > Gateways > AI Companion."
            });
        }

        const result = await generatePathwayChatReply({
            message: message.trim(),
            history,
            language: language === "bn" ? "bn" : "en"
        });

        return res.json({
            success: true,
            reply: result.reply,
            model: result.model,
            crisisDetected
        });
    } catch (error) {
        const statusCode = error.statusCode || 502;
        console.error("Chat Message Error (redacted-safe):", error.message);
        return res.status(statusCode).json({
            success: false,
            message:
                error.publicMessage ||
                (statusCode === 503
                    ? "Pathway AI is not set up yet. An admin needs to add an API key in Admin > Gateways > AI Companion."
                    : "Unable to get a response from the AI assistant right now. Please try again.")
        });
    }
};
