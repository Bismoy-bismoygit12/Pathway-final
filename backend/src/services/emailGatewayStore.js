import crypto from "crypto";
import pool from "../config/db.js";
import { getJwtSecret } from "../middleware/authMiddleware.js";

export const EMAIL_GATEWAY_SETTING_KEY = "email_gateway";

export const VALID_EMAIL_PROVIDERS = [
    "auto",
    "webhook",
    "resend",
    "brevo_api",
    "smtp",
    "disabled"
];

function deriveEncryptionKey() {
    return crypto
        .createHash("sha256")
        .update(`${getJwtSecret()}:pathway-email-gateway-v1`)
        .digest();
}

export function encryptSecret(plainText) {
    const val = String(plainText || "");
    if (!val) return "";
    if (val.startsWith("enc:v1:")) return val;

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", deriveEncryptionKey(), iv);
    const encrypted = Buffer.concat([cipher.update(val, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `enc:v1:${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(stored) {
    const val = String(stored || "");
    if (!val) return "";
    if (!val.startsWith("enc:v1:")) return val;

    try {
        const [, , ivHex, tagHex, cipherHex] = val.split(":");
        if (!ivHex || !tagHex || !cipherHex) return "";
        const decipher = crypto.createDecipheriv(
            "aes-256-gcm",
            deriveEncryptionKey(),
            Buffer.from(ivHex, "hex")
        );
        decipher.setAuthTag(Buffer.from(tagHex, "hex"));
        const decrypted = Buffer.concat([
            decipher.update(Buffer.from(cipherHex, "hex")),
            decipher.final()
        ]);
        return decrypted.toString("utf8");
    } catch {
        return "";
    }
}

function maskPreview(secret) {
    const raw = String(secret || "").trim();
    if (!raw) return "";
    // Never reveal the start of a secret; only the last 2 characters.
    if (raw.length <= 6) return "••••••";
    return `••••••••${raw.slice(-2)}`;
}

function isDisallowedWebhookHost(hostname) {
    const host = String(hostname || "").toLowerCase();
    if (!host) return true;
    if (["localhost", "0.0.0.0", "::1", "[::1]"].includes(host)) return true;
    if (/^127\./.test(host)) return true;
    if (/^10\./.test(host)) return true;
    if (/^169\.254\./.test(host)) return true;
    if (/^192\.168\./.test(host)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return true;
    return false;
}

export function isGmailHost(host) {
    const h = String(host || "").trim().toLowerCase();
    return h === "smtp.gmail.com" || h === "smtp.googlemail.com";
}

// Gmail shows app passwords as "abcd efgh ijkl mnop"; SMTP needs them without spaces.
export function normalizeSmtpPassword(password, host) {
    const raw = String(password || "").trim();
    if (!raw) return "";
    if (isGmailHost(host)) return raw.replace(/\s+/g, "");
    return raw;
}

// Port 465 always uses implicit TLS; 587/25 use STARTTLS (secure=false).
export function normalizeSmtpSecure(port, secure) {
    const p = Number(port);
    if (p === 465) return true;
    if (p === 587 || p === 25) return false;
    return Boolean(secure);
}

export function validateEmailGatewayInput(body = {}) {
    const provider = body.provider !== undefined ? String(body.provider).trim() : undefined;
    if (provider !== undefined && !VALID_EMAIL_PROVIDERS.includes(provider)) {
        return { error: `provider must be one of: ${VALID_EMAIL_PROVIDERS.join(", ")}.` };
    }

    if (body.fromEmail !== undefined && String(body.fromEmail).trim() !== "") {
        const fromEmail = String(body.fromEmail).trim().toLowerCase();
        if (fromEmail.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) {
            return { error: "Invalid Sender (From) Email address." };
        }
    }

    if (body.fromName !== undefined && String(body.fromName).trim().length > 100) {
        return { error: "From Name must be 100 characters or less." };
    }

    if (body.smtpPort !== undefined && body.smtpPort !== "") {
        const portNum = Number(body.smtpPort);
        if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
            return { error: "SMTP Port must be an integer between 1 and 65535." };
        }
    }

    if (body.smtpSecure !== undefined && typeof body.smtpSecure !== "boolean") {
        return { error: "smtpSecure must be a boolean." };
    }

    if (body.webhookUrl !== undefined && String(body.webhookUrl).trim() !== "") {
        let parsed;
        try {
            parsed = new URL(String(body.webhookUrl).trim());
        } catch {
            return { error: "Webhook URL must be a valid https:// URL." };
        }
        if (parsed.protocol !== "https:") {
            return { error: "Webhook URL must use HTTPS." };
        }
        if (isDisallowedWebhookHost(parsed.hostname)) {
            return { error: "Webhook URL hostname is not allowed." };
        }
    }

    return { error: null };
}

export async function loadStoredEmailGateway() {
    try {
        const [rows] = await pool.execute(
            `SELECT setting_value, updated_by, updated_at
             FROM platform_settings
             WHERE setting_key = ?
             LIMIT 1`,
            [EMAIL_GATEWAY_SETTING_KEY]
        );
        if (rows.length === 0) {
            return { exists: false, config: {}, updatedBy: null, updatedAt: null };
        }
        const raw = rows[0].setting_value;
        const parsed = typeof raw === "string" ? JSON.parse(raw) : raw || {};
        return {
            exists: true,
            config: {
                provider: VALID_EMAIL_PROVIDERS.includes(parsed.provider) ? parsed.provider : "auto",
                fromEmail: String(parsed.fromEmail || "").trim(),
                fromName: String(parsed.fromName || "").trim(),
                smtpHost: String(parsed.smtpHost || "").trim(),
                smtpPort: Number(parsed.smtpPort) || 587,
                smtpSecure: Boolean(parsed.smtpSecure),
                smtpUser: String(parsed.smtpUser || "").trim(),
                smtpPassword: decryptSecret(parsed.smtpPassword),
                apiKey: decryptSecret(parsed.apiKey),
                webhookUrl: String(parsed.webhookUrl || "").trim(),
                webhookSecret: decryptSecret(parsed.webhookSecret)
            },
            updatedBy: rows[0].updated_by || null,
            updatedAt: rows[0].updated_at || null
        };
    } catch {
        return { exists: false, config: {}, updatedBy: null, updatedAt: null };
    }
}

export async function saveStoredEmailGateway(body = {}, updatedBy = "Super Admin") {
    const validation = validateEmailGatewayInput(body);
    if (validation.error) {
        return { error: validation.error, status: 400 };
    }

    const { config: current } = await loadStoredEmailGateway();

    const nextConfig = {
        provider: body.provider !== undefined ? String(body.provider).trim() : current.provider || "auto",
        fromEmail:
            body.fromEmail !== undefined
                ? String(body.fromEmail).trim().toLowerCase()
                : current.fromEmail || "",
        fromName:
            body.fromName !== undefined ? String(body.fromName).trim() : current.fromName || "",
        smtpHost:
            body.smtpHost !== undefined ? String(body.smtpHost).trim() : current.smtpHost || "",
        smtpPort:
            body.smtpPort !== undefined && body.smtpPort !== ""
                ? Number(body.smtpPort)
                : current.smtpPort || 587,
        smtpSecure:
            body.smtpSecure !== undefined ? Boolean(body.smtpSecure) : Boolean(current.smtpSecure),
        smtpUser:
            body.smtpUser !== undefined ? String(body.smtpUser).trim() : current.smtpUser || "",
        webhookUrl:
            body.webhookUrl !== undefined ? String(body.webhookUrl).trim() : current.webhookUrl || "",
        smtpPassword: body.clearSmtpPassword
            ? ""
            : body.smtpPassword !== undefined && String(body.smtpPassword).trim() !== ""
            ? String(body.smtpPassword).trim()
            : current.smtpPassword || "",
        apiKey: body.clearApiKey
            ? ""
            : body.apiKey !== undefined && String(body.apiKey).trim() !== ""
            ? String(body.apiKey).trim()
            : current.apiKey || "",
        webhookSecret: body.clearWebhookSecret
            ? ""
            : body.webhookSecret !== undefined && String(body.webhookSecret).trim() !== ""
            ? String(body.webhookSecret).trim()
            : current.webhookSecret || ""
    };

    nextConfig.smtpPassword = normalizeSmtpPassword(nextConfig.smtpPassword, nextConfig.smtpHost);
    nextConfig.smtpSecure = normalizeSmtpSecure(nextConfig.smtpPort, nextConfig.smtpSecure);

    if (nextConfig.provider === "smtp") {
        if (!nextConfig.smtpHost || !nextConfig.smtpUser || !nextConfig.smtpPassword) {
            return {
                error: "Custom SMTP needs Host, Username and Password (Gmail app password).",
                status: 400
            };
        }
    }

    const persistedPayload = {
        ...nextConfig,
        smtpPassword: encryptSecret(nextConfig.smtpPassword),
        apiKey: encryptSecret(nextConfig.apiKey),
        webhookSecret: encryptSecret(nextConfig.webhookSecret)
    };

    await pool.execute(
        `INSERT INTO platform_settings (setting_key, setting_value, updated_by)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
        [EMAIL_GATEWAY_SETTING_KEY, JSON.stringify(persistedPayload), updatedBy]
    );

    const saved = await loadStoredEmailGateway();
    return {
        error: null,
        stored: saved
    };
}

export function getEnvEmailConfig() {
    const port = Number(process.env.SMTP_PORT) || 587;
    const secureFlag =
        process.env.SMTP_SECURE !== undefined && String(process.env.SMTP_SECURE).trim() !== ""
            ? String(process.env.SMTP_SECURE).trim().toLowerCase() === "true"
            : port === 465;

    return {
        fromEmail: (
            process.env.SMTP_FROM_EMAIL ||
            process.env.EMAIL_FROM ||
            process.env.SMTP_USER ||
            "no-reply@pathway.health"
        ).trim(),
        fromName: (process.env.SMTP_FROM_NAME || "Pathway Healthcare").trim(),
        smtpHost: String(process.env.SMTP_HOST || "").trim(),
        smtpPort: port,
        smtpSecure: secureFlag,
        smtpUser: String(process.env.SMTP_USER || "").trim(),
        smtpPassword: String(process.env.SMTP_PASSWORD || process.env.SMTP_PASS || "").trim(),
        apiKey: String(process.env.EMAIL_API_KEY || process.env.RESEND_API_KEY || "").trim(),
        webhookUrl: String(process.env.EMAIL_WEBHOOK_URL || "").trim(),
        webhookSecret: String(process.env.EMAIL_WEBHOOK_SECRET || "").trim()
    };
}

export async function resolveEffectiveEmailConfig() {
    const { config: db } = await loadStoredEmailGateway();
    const env = getEnvEmailConfig();
    const provider = db.provider || "auto";

    const useDbOnly = provider !== "auto";
    const pick = (dbVal, envVal) => {
        if (dbVal !== undefined && String(dbVal).trim() !== "") return String(dbVal).trim();
        return useDbOnly ? "" : String(envVal || "").trim();
    };

    const apiKey = pick(db.apiKey, env.apiKey);
    const smtpHost = pick(db.smtpHost, env.smtpHost);
    const smtpUser = pick(db.smtpUser, env.smtpUser);
    const smtpPassword = normalizeSmtpPassword(pick(db.smtpPassword, env.smtpPassword), smtpHost);
    const smtpPort = db.smtpHost ? Number(db.smtpPort) || 587 : env.smtpPort;
    const smtpSecure = normalizeSmtpSecure(smtpPort, db.smtpHost ? Boolean(db.smtpSecure) : env.smtpSecure);
    const webhookUrl = pick(db.webhookUrl, env.webhookUrl);
    const webhookSecret = pick(db.webhookSecret, env.webhookSecret);

    const fromEmail =
        (db.fromEmail || "").trim() ||
        (smtpUser && provider === "smtp" ? smtpUser : env.fromEmail) ||
        "no-reply@pathway.health";
    const fromName = (db.fromName || "").trim() || env.fromName || "Pathway Healthcare";

    const hasWebhook = Boolean(webhookUrl);
    const hasSmtp = Boolean(smtpHost && smtpUser && smtpPassword);
    const hasApi = Boolean(apiKey);

    let configured = false;
    if (provider === "disabled") {
        configured = false;
    } else if (provider === "webhook") {
        configured = hasWebhook;
    } else if (provider === "smtp") {
        configured = hasSmtp;
    } else if (provider === "resend" || provider === "brevo_api") {
        configured = hasApi;
    } else {
        configured = hasWebhook || hasSmtp || hasApi;
    }

    return {
        provider,
        configured,
        fromEmail,
        fromName,
        smtpHost,
        smtpPort,
        smtpSecure,
        smtpUser,
        smtpPassword,
        apiKey,
        webhookUrl,
        webhookSecret,
        hasWebhook,
        hasSmtp,
        hasApi
    };
}

export function sanitizeEmailGatewayForAdmin(storedResult) {
    const { config: db, updatedBy, updatedAt } = storedResult;
    const env = getEnvEmailConfig();

    const envActiveProvider = env.webhookUrl
        ? "webhook"
        : env.smtpHost && env.smtpUser && env.smtpPassword
        ? "smtp"
        : env.apiKey
        ? env.apiKey.startsWith("xkeysib-")
            ? "brevo_api"
            : "resend"
        : "none";

    return {
        provider: db.provider || "auto",
        fromEmail: db.fromEmail || "",
        fromName: db.fromName || "Pathway Healthcare",
        smtpHost: db.smtpHost || "",
        smtpPort: db.smtpPort || 587,
        smtpSecure: Boolean(db.smtpSecure),
        smtpUser: db.smtpUser || "",
        webhookUrl: db.webhookUrl || "",
        hasSmtpPassword: Boolean(db.smtpPassword),
        hasApiKey: Boolean(db.apiKey),
        hasWebhookSecret: Boolean(db.webhookSecret),
        apiKeyPreview: maskPreview(db.apiKey),
        smtpPasswordPreview: maskPreview(db.smtpPassword),
        webhookSecretPreview: maskPreview(db.webhookSecret),
        envFallbackProvider: envActiveProvider,
        envFromEmail: env.fromEmail,
        updatedBy: updatedBy || null,
        updatedAt: updatedAt || null
    };
}
