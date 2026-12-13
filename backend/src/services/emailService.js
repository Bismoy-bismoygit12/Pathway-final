import nodemailer from "nodemailer";
import { isGmailHost, normalizeSmtpSecure, resolveEffectiveEmailConfig } from "./emailGatewayStore.js";

export async function isEmailProviderConfigured() {
    const cfg = await resolveEffectiveEmailConfig();
    return cfg.configured;
}

function isBrevoApiKey(apiKey) {
    return String(apiKey || "").trim().startsWith("xkeysib-");
}

// Turn raw nodemailer errors into a message an admin can act on.
export function friendlySmtpError(error, cfg = {}) {
    const code = String(error?.code || "");
    const raw = String(error?.message || "SMTP error");
    const gmail = isGmailHost(cfg.smtpHost);
    if (code === "EAUTH" || /535|534|Invalid login|Username and Password not accepted/i.test(raw)) {
        return gmail
            ? "Gmail login failed. Use a 16-character Gmail App Password (Google Account > Security > 2-Step Verification > App passwords), not your normal Gmail password. Username must be the full Gmail address."
            : `SMTP login failed: check username and password. (${raw.slice(0, 160)})`;
    }
    if (["ETIMEDOUT", "ECONNREFUSED", "ESOCKET", "ECONNECTION", "EDNS", "ENOTFOUND"].includes(code) || /timeout/i.test(raw)) {
        return `Could not connect to ${cfg.smtpHost}:${cfg.smtpPort}. Check host/port (Gmail: 465 with SSL, or 587 without SSL). Your hosting may block this outgoing port; try the other port. (${raw.slice(0, 120)})`;
    }
    if (/wrong version number|ssl3_get_record|self[- ]signed|certificate/i.test(raw)) {
        return `TLS mismatch on port ${cfg.smtpPort}: use port 465 with SSL on, or port 587 with SSL off. (${raw.slice(0, 120)})`;
    }
    return raw;
}

async function sendViaSmtp({ to, subject, html, text }, cfg) {
    const port = Number(cfg.smtpPort) || 587;
    const secure = normalizeSmtpSecure(port, cfg.smtpSecure);
    const gmail = isGmailHost(cfg.smtpHost);
    // Gmail only sends "from" the signed-in account (or a verified alias).
    const fromEmail = gmail && !cfg.fromEmail ? cfg.smtpUser : cfg.fromEmail || cfg.smtpUser;
    const transporter = nodemailer.createTransport({
        host: cfg.smtpHost,
        port,
        secure,
        requireTLS: !secure && port !== 25,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: {
            user: cfg.smtpUser,
            pass: cfg.smtpPassword
        }
    });

    try {
        await transporter.sendMail({
            from: { name: cfg.fromName, address: fromEmail },
            to,
            subject,
            text,
            html
        });
    } catch (error) {
        throw new Error(friendlySmtpError(error, { ...cfg, smtpPort: port }));
    } finally {
        transporter.close();
    }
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

function escapeHtml(value) {
    return String(value ?? "").replace(/[<>&"]/g, "");
}

function codeBlockHtml(code) {
    return `
            <p style="margin: 24px 0; text-align: center;">
                <span style="display: inline-block; background: #ffffff; border: 1px solid #cbd5e1; color: #1d4ed8; padding: 14px 28px; border-radius: 10px; font-size: 30px; font-weight: bold; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                    ${escapeHtml(code)}
                </span>
            </p>`;
}

// Signup email verification: sends a one-time numeric code (OTP), not a link.
export async function sendVerificationCodeEmail({ to, fullName, code, role = "patient", expiresInMinutes = 10 }) {
    const safeName = fullName || "Member";
    const roleNote =
        role === "doctor"
            ? "After verifying your email, your professional credentials will be reviewed by our administration team before your profile is listed publicly."
            : "Once verified, you can sign in and access your private Pathway dashboard.";

    const subject = `${code} is your Pathway verification code`;
    const text = `Hello ${safeName},\n\nThank you for registering with Pathway Healthcare.\nYour email verification code is: ${code}\n\nEnter this code in the Pathway app. It expires in ${expiresInMinutes} minutes and can be used once.\n\n${roleNote}\n\nIf you did not create an account, you can safely ignore this email. Never share this code with anyone.`;
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a; background: #f8fafc; border-radius: 12px;">
            <h2 style="color: #1d4ed8; margin-top: 0;">Pathway Healthcare</h2>
            <p>Hello <strong>${escapeHtml(safeName)}</strong>,</p>
            <p>Thank you for registering with Pathway Healthcare. Enter this code in the app to verify your email address:</p>
            ${codeBlockHtml(code)}
            <p style="font-size: 13px; color: #475569;">This code expires in ${expiresInMinutes} minutes and can be used once. ${roleNote}</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
            <p style="font-size: 12px; color: #64748b;">If you did not request this, please ignore this email. Never share this code with anyone.</p>
        </div>
    `;

    return sendEmail({ to, subject, text, html });
}

// New admin account: the Super Admin adds an admin, and this code goes to the new admin's email.
export async function sendAdminActivationCodeEmail({ to, fullName, code, adminRole = "admin", invitedBy = "Super Admin", expiresInMinutes = 10 }) {
    const safeName = fullName || "Administrator";
    const roleLabel = String(adminRole).replace(/_/g, " ");
    const subject = `${code} is your Pathway admin verification code`;
    const text = `Hello ${safeName},\n\n${invitedBy} added you as a Pathway Healthcare administrator (${roleLabel}).\nYour admin verification code is: ${code}\n\nSign in at the Pathway Admin Portal with the email and password you were given, then enter this code to activate your account. It expires in ${expiresInMinutes} minutes and can be used once.\n\nIf you were not expecting this, please ignore this email. Never share this code with anyone.`;
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a; background: #f8fafc; border-radius: 12px;">
            <h2 style="color: #1d4ed8; margin-top: 0;">Pathway Admin Portal</h2>
            <p>Hello <strong>${escapeHtml(safeName)}</strong>,</p>
            <p><strong>${escapeHtml(invitedBy)}</strong> added you as a Pathway Healthcare administrator (<strong>${escapeHtml(roleLabel)}</strong>).</p>
            <p>Sign in to the Admin Portal with the email and password you were given, then enter this verification code:</p>
            ${codeBlockHtml(code)}
            <p style="font-size: 13px; color: #475569;">This code expires in ${expiresInMinutes} minutes and can be used once.</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
            <p style="font-size: 12px; color: #64748b;">If you were not expecting this, please ignore this email. Never share this code with anyone.</p>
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
