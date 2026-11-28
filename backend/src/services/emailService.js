import nodemailer from "nodemailer";
import { resolveEffectiveEmailConfig } from "./emailGatewayStore.js";

export async function isEmailProviderConfigured() {
    const cfg = await resolveEffectiveEmailConfig();
    return cfg.configured;
}

function isBrevoApiKey(apiKey) {
    return String(apiKey || "").trim().startsWith("xkeysib-");
}

async function sendViaSmtp({ to, subject, html, text }, cfg) {
    const transporter = nodemailer.createTransport({
        host: cfg.smtpHost,
        port: cfg.smtpPort,
        secure: cfg.smtpSecure,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: {
            user: cfg.smtpUser,
            pass: cfg.smtpPassword
        }
    });

    await transporter.sendMail({
        from: `${cfg.fromName} <${cfg.fromEmail}>`,
        to,
        subject,
        text,
        html
    });
}

async function sendViaApi({ to, subject, html, text }, cfg, forcedProvider = null) {
    const apiKey = cfg.apiKey;
    const useBrevo = forcedProvider === "brevo_api" || (forcedProvider !== "resend" && isBrevoApiKey(apiKey));

    if (useBrevo) {
        const response = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
                "api-key": apiKey,
                "Content-Type": "application/json",
                accept: "application/json"
            },
            body: JSON.stringify({
                sender: { name: cfg.fromName, email: cfg.fromEmail },
                to: [{ email: to }],
                subject,
                htmlContent: html,
                textContent: text
            })
        });

        if (!response.ok) {
            const errBody = await response.text().catch(() => "");
            throw new Error(`Brevo API error (${response.status}): ${errBody.slice(0, 240)}`);
        }
        return;
    }

    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from: `${cfg.fromName} <${cfg.fromEmail}>`,
            to: [to],
            subject,
            html,
            text
        })
    });

    if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        throw new Error(`Resend API error (${response.status}): ${errBody.slice(0, 200)}`);
    }
}

async function sendViaWebhook({ to, subject, html, text }, cfg) {
    const response = await fetch(cfg.webhookUrl, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
        },
        redirect: "follow",
        body: JSON.stringify({
            secret: cfg.webhookSecret || undefined,
            to,
            subject,
            html,
            text,
            fromName: cfg.fromName
        })
    });

    const rawText = await response.text().catch(() => "");
    let parsed = null;
    try {
        parsed = rawText ? JSON.parse(rawText) : null;
    } catch {
        parsed = null;
    }

    if (!response.ok || parsed?.ok === false) {
        const msg = parsed?.error || rawText.slice(0, 200) || `HTTP ${response.status}`;
        throw new Error(`Email webhook error (${response.status}): ${msg}`);
    }
}

export async function sendEmail({ to, subject, html, text }) {
    const cfg = await resolveEffectiveEmailConfig();

    if (cfg.provider === "disabled") {
        return {
            sent: false,
            provider: "disabled",
            error: "Email delivery is currently disabled in Admin Email Gateway settings."
        };
    }

    if (cfg.provider === "webhook") {
        if (!cfg.hasWebhook) {
            return { sent: false, provider: "webhook", error: "Webhook URL is not configured." };
        }
        try {
            await sendViaWebhook({ to, subject, html, text }, cfg);
            return { sent: true, provider: "webhook" };
        } catch (error) {
            console.error("Email webhook delivery error:", error.message);
            return { sent: false, provider: "webhook", error: error.message };
        }
    }

    if (cfg.provider === "smtp") {
        if (!cfg.hasSmtp) {
            return { sent: false, provider: "smtp", error: "SMTP host, user, or password is missing." };
        }
        try {
            await sendViaSmtp({ to, subject, html, text }, cfg);
            return { sent: true, provider: "smtp" };
        } catch (error) {
            console.error("SMTP delivery error:", error.message);
            return { sent: false, provider: "smtp", error: error.message };
        }
    }

    if (cfg.provider === "resend" || cfg.provider === "brevo_api") {
        if (!cfg.hasApi) {
            return { sent: false, provider: cfg.provider, error: "API Key is missing." };
        }
        try {
            await sendViaApi({ to, subject, html, text }, cfg, cfg.provider);
            return { sent: true, provider: cfg.provider };
        } catch (error) {
            console.error("Email API delivery error:", error.message);
            return { sent: false, provider: cfg.provider, error: error.message };
        }
    }

    // "auto" fallback order: webhook -> smtp -> apiKey
    let lastError = null;

    if (cfg.hasWebhook) {
        try {
            await sendViaWebhook({ to, subject, html, text }, cfg);
            return { sent: true, provider: "webhook" };
        } catch (error) {
            lastError = error.message;
            console.error("Email webhook delivery error:", error.message);
            if (!cfg.hasSmtp && !cfg.hasApi) {
                return { sent: false, provider: "webhook", error: error.message };
            }
        }
    }

    if (cfg.hasSmtp) {
        try {
            await sendViaSmtp({ to, subject, html, text }, cfg);
            return { sent: true, provider: "smtp" };
        } catch (error) {
            lastError = error.message;
            console.error("SMTP delivery error:", error.message);
            if (!cfg.hasApi) {
                return { sent: false, provider: "smtp", error: error.message };
            }
        }
    }

    if (cfg.hasApi) {
        const providerName = isBrevoApiKey(cfg.apiKey) ? "brevo_api" : "resend";
        try {
            await sendViaApi({ to, subject, html, text }, cfg);
            return { sent: true, provider: providerName };
        } catch (error) {
            console.error("Email API delivery error:", error.message);
            return { sent: false, provider: providerName, error: error.message || lastError };
        }
    }

    console.warn(`[Email] Not sent to ${to}: SMTP credentials / EMAIL_API_KEY are not configured yet.`);
    return {
        sent: false,
        provider: "none",
        error: "No email provider configured (configure Email Gateway in Admin Settings or env)."
    };
}

export async function sendTestEmail({ to, requestedBy = "Super Admin" }) {
    const subject = "Pathway Healthcare — Email Gateway Test";
    const text = `Hello,\n\nThis test email confirms your Pathway Healthcare Email Gateway is working properly.\n\nTriggered by: ${requestedBy}`;
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a; background: #f8fafc; border-radius: 12px;">
            <h2 style="color: #1d4ed8; margin-top: 0;">Pathway Healthcare</h2>
            <p>Your dynamic Email Gateway configuration delivered this test message successfully.</p>
            <p style="font-size: 12px; color: #64748b;">Triggered by ${String(requestedBy).replace(/[<>&"]/g, "")} via Admin Settings.</p>
        </div>
    `;
    return sendEmail({ to, subject, text, html });
}

export async function sendVerificationEmail({ to, fullName, verifyUrl, role = "patient" }) {
    const safeName = fullName || "Member";
    const roleNote =
        role === "doctor"
            ? "After verifying your email, your professional credentials will be reviewed by our administration team before your profile is listed publicly."
            : "Once verified, you can sign in and access your private Pathway dashboard.";

    const subject = "Verify your email address — Pathway Healthcare";
    const text = `Hello ${safeName},\n\nThank you for registering with Pathway Healthcare.\nPlease verify your email address by opening the link below (valid for 24 hours):\n\n${verifyUrl}\n\n${roleNote}\n\nIf you did not create an account, you can safely ignore this email.`;
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a; background: #f8fafc; border-radius: 12px;">
            <h2 style="color: #1d4ed8; margin-top: 0;">Pathway Healthcare</h2>
            <p>Hello <strong>${safeName.replace(/[<>&"]/g, "")}</strong>,</p>
            <p>Thank you for registering with Pathway Healthcare. Please verify your email address to activate your account.</p>
            <p style="margin: 24px 0;">
                <a href="${verifyUrl}" style="display: inline-block; background: #1d4ed8; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                    Verify Email Address
                </a>
            </p>
            <p style="font-size: 13px; color: #475569;">This single-use link expires in 24 hours. ${roleNote}</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
            <p style="font-size: 12px; color: #64748b;">If you did not request this, please ignore this email.</p>
        </div>
    `;

    return sendEmail({ to, subject, text, html });
}

export async function sendPasswordResetEmail({ to, fullName, resetUrl }) {
    const safeName = fullName || "Member";
    const subject = "Reset your password — Pathway Healthcare";
    const text = `Hello ${safeName},\n\nWe received a request to reset your Pathway Healthcare password. Open the link below within 1 hour to set a new password:\n\n${resetUrl}\n\nIf you did not request a password reset, you can safely ignore this message.`;
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a; background: #f8fafc; border-radius: 12px;">
            <h2 style="color: #1d4ed8; margin-top: 0;">Pathway Password Reset</h2>
            <p>Hello <strong>${safeName.replace(/[<>&"]/g, "")}</strong>,</p>
            <p>We received a request to reset your password. Click below to choose a new password (valid for 1 hour):</p>
            <p style="margin: 24px 0;">
                <a href="${resetUrl}" style="display: inline-block; background: #1d4ed8; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                    Reset Password
                </a>
            </p>
            <p style="font-size: 12px; color: #64748b;">If you did not request this, your password has not been changed.</p>
        </div>
    `;

    return sendEmail({ to, subject, text, html });
}
