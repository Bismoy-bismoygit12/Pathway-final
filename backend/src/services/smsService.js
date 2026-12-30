import { loadSetting, saveSetting, mergeSecrets, redactSecrets, isSafePublicHttpsUrl } from "./secureSettingsStore.js";

/**
 * Dynamic SMS gateway, configured from Admin > Payments & Gateways.
 *
 * Providers:
 *  - bulksmsbd   : BulkSMSBD (bulksmsbd.net) HTTP API
 *  - sms_net_bd  : Alpha SMS / sms.net.bd HTTP API
 *  - custom_http : any provider; admin sets URL, method and parameter names
 *  - disabled
 */

export const SMS_GATEWAY_KEY = "sms_gateway";
export const SMS_SECRET_PATHS = ["apiKey"];
export const SMS_PROVIDERS = ["disabled", "bulksmsbd", "sms_net_bd", "custom_http"];

const PROVIDER_DEFAULT_URLS = {
    bulksmsbd: "http://bulksmsbd.net/api/smsapi",
    sms_net_bd: "https://api.sms.net.bd/sendsms"
};

export function defaultSmsConfig() {
    return {
        provider: "disabled",
        apiKey: "",
        senderId: "",
        apiUrl: "",
        custom: {
            method: "POST",
            bodyFormat: "form",
            toParam: "to",
            messageParam: "message",
            apiKeyParam: "api_key",
            senderParam: "sender_id",
            extraParams: "",
            successContains: ""
        },
        events: {
            paymentVerified: true,
            paymentRejected: true,
            appointmentConfirmed: true,
            riskAlert: true
        }
    };
}

function normalize(raw = {}) {
    const def = defaultSmsConfig();
    return {
        ...def,
        ...raw,
        provider: SMS_PROVIDERS.includes(raw.provider) ? raw.provider : "disabled",
        custom: { ...def.custom, ...(raw.custom || {}) },
        events: { ...def.events, ...(raw.events || {}) }
    };
}

export async function loadSmsConfig() {
    const stored = await loadSetting(SMS_GATEWAY_KEY, SMS_SECRET_PATHS);
    return { ...stored, value: normalize(stored.value) };
}

const s = (v, max = 300) => String(v ?? "").trim().slice(0, max);

export async function saveSmsConfig(body = {}, updatedBy) {
    if (body.provider !== undefined && !SMS_PROVIDERS.includes(body.provider)) {
        return { error: `Provider must be one of: ${SMS_PROVIDERS.join(", ")}.` };
    }
    if (body.apiUrl && !isSafePublicHttpsUrl(body.apiUrl)) {
        return { error: "API URL must be a public http(s) URL." };
    }
    if (body.custom?.method && !["GET", "POST"].includes(body.custom.method)) {
        return { error: "Custom method must be GET or POST." };
    }
    if (body.custom?.bodyFormat && !["form", "json"].includes(body.custom.bodyFormat)) {
        return { error: "Custom body format must be form or json." };
    }

    const { value: current } = await loadSmsConfig();
    const next = normalize(current);
    if (body.provider !== undefined) next.provider = body.provider;
    if (body.senderId !== undefined) next.senderId = s(body.senderId, 30);
    if (body.apiUrl !== undefined) next.apiUrl = s(body.apiUrl, 300);
    if (body.custom) {
        for (const k of Object.keys(next.custom)) {
            if (body.custom[k] !== undefined) next.custom[k] = s(body.custom[k], 300);
        }
    }
    if (body.events) {
        for (const k of Object.keys(next.events)) {
            if (body.events[k] !== undefined) next.events[k] = Boolean(body.events[k]);
        }
    }
    mergeSecrets(next, current, body, SMS_SECRET_PATHS);

    if (next.provider === "custom_http" && !next.apiUrl) {
        return { error: "Custom HTTP provider needs an API URL." };
    }
    if (["bulksmsbd", "sms_net_bd"].includes(next.provider) && !next.apiKey) {
        return { error: "Add the API key from your SMS provider." };
    }

    await saveSetting(SMS_GATEWAY_KEY, next, SMS_SECRET_PATHS, updatedBy);
    return { error: null, value: next };
}

export function smsConfigForAdmin(stored) {
    return {
        ...redactSecrets(stored.value, SMS_SECRET_PATHS),
        providerDefaultUrls: PROVIDER_DEFAULT_URLS,
        updatedBy: stored.updatedBy,
        updatedAt: stored.updatedAt
    };
}

/** Convert local numbers to the 8801XXXXXXXXX format most BD gateways expect. */
export function normalizeBdPhone(phone) {
    const digits = String(phone || "").replace(/\D/g, "");
    if (/^01[3-9]\d{8}$/.test(digits)) return `88${digits}`;
    if (/^8801[3-9]\d{8}$/.test(digits)) return digits;
    return "";
}

async function httpSend(url, method, params, bodyFormat) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
        let res;
        if (method === "GET") {
            const u = new URL(url);
            for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
            res = await fetch(u, { method: "GET", signal: controller.signal });
        } else if (bodyFormat === "json") {
            res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(params),
                signal: controller.signal
            });
        } else {
            res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams(params).toString(),
                signal: controller.signal
            });
        }
        const text = await res.text();
        return { ok: res.ok, status: res.status, text: text.slice(0, 500) };
    } finally {
        clearTimeout(timer);
    }
}

function judge(provider, result, successContains) {
    if (!result.ok) return false;
    let json = null;
    try {
        json = JSON.parse(result.text);
    } catch {
        /* not json */
    }
    if (provider === "bulksmsbd") {
        // BulkSMSBD answers {"response_code":202,...} on success.
        return json ? Number(json.response_code) === 202 : /202/.test(result.text);
    }
    if (provider === "sms_net_bd") {
        return json ? Number(json.error) === 0 : false;
    }
    if (successContains) return result.text.includes(successContains);
    return true;
}

/**
 * Send one SMS. Never throws: returns { sent, skipped?, error? } so callers
 * (payments, appointments) keep working if the SMS provider is down.
 */
export async function sendSms(to, message, { config: preloaded } = {}) {
    try {
        const config = preloaded || (await loadSmsConfig()).value;
        if (config.provider === "disabled") return { sent: false, skipped: "disabled" };
        const number = normalizeBdPhone(to);
        if (!number) return { sent: false, skipped: "invalid_number" };
        const msg = String(message || "").slice(0, 600);

        let result;
        if (config.provider === "bulksmsbd") {
            result = await httpSend(config.apiUrl || PROVIDER_DEFAULT_URLS.bulksmsbd, "GET", {
                api_key: config.apiKey,
                type: "text",
                number,
                senderid: config.senderId,
                message: msg
            });
        } else if (config.provider === "sms_net_bd") {
            const params = { api_key: config.apiKey, msg, to: number };
            if (config.senderId) params.sender_id = config.senderId;
            result = await httpSend(config.apiUrl || PROVIDER_DEFAULT_URLS.sms_net_bd, "POST", params, "form");
        } else {
            const c = config.custom;
            const params = {};
            if (c.apiKeyParam && config.apiKey) params[c.apiKeyParam] = config.apiKey;
            if (c.senderParam && config.senderId) params[c.senderParam] = config.senderId;
            params[c.toParam || "to"] = number;
            params[c.messageParam || "message"] = msg;
            for (const pair of String(c.extraParams || "").split("&")) {
                const [k, v] = pair.split("=");
                if (k && v !== undefined) params[decodeURIComponent(k.trim())] = decodeURIComponent(v.trim());
            }
            result = await httpSend(config.apiUrl, c.method || "POST", params, c.bodyFormat || "form");
        }

        const sent = judge(config.provider, result, config.custom?.successContains);
        if (!sent) {
            console.warn(`SMS send failed via ${config.provider}: HTTP ${result.status}`);
        }
        return { sent, status: result.status, providerResponse: result.text };
    } catch (error) {
        console.warn("SMS send error:", error.message);
        return { sent: false, error: error.message };
    }
}

/** Fire an event SMS only when that event is switched on in the admin panel. */
export async function sendEventSms(eventKey, to, message) {
    const { value: config } = await loadSmsConfig();
    if (config.provider === "disabled" || !config.events?.[eventKey]) return { sent: false, skipped: "event_off" };
    return sendSms(to, message, { config });
}
