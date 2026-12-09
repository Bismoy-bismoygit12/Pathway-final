import { loadSetting, saveSetting, mergeSecrets, redactSecrets, isSafePublicHttpsUrl } from "./secureSettingsStore.js";

export const PAYMENT_GATEWAY_KEY = "payment_gateway";
export const PAYMENT_SECRET_PATHS = ["methods.bkash.api.appSecret", "methods.bkash.api.password"];

export const BKASH_DEFAULT_URLS = {
    sandbox: "https://tokenized.sandbox.bka.sh/v1.2.0-beta",
    live: "https://tokenized.pay.bka.sh/v1.2.0-beta"
};

const ACCOUNT_TYPES = ["personal", "agent", "merchant"];
const PHONE_RX = /^01[3-9]\d{8}$/;

export const DEFAULT_SUBSCRIPTION_PLANS = [
    { id: "monthly", months: 1, priceBdt: 50, labelEn: "1 Month", labelBn: "১ মাস", badge: "" },
    { id: "3month", months: 3, priceBdt: 135, labelEn: "3 Months", labelBn: "৩ মাস", badge: "10% OFF" },
    { id: "yearly", months: 12, priceBdt: 480, labelEn: "1 Year", labelBn: "১ বছর", badge: "20% OFF" }
];

function defaultMethod(name) {
    return {
        enabled: false,
        mode: "manual",
        accountType: "personal",
        merchantNumber: "",
        displayName: name,
        instructionsEn: "",
        instructionsBn: "",
        ...(name === "bKash"
            ? { api: { sandbox: true, baseUrl: "", appKey: "", appSecret: "", username: "", password: "" } }
            : {})
    };
}

export function defaultPaymentConfig() {
    return {
        currency: "BDT",
        methods: {
            bkash: defaultMethod("bKash"),
            nagad: defaultMethod("Nagad"),
            cash: { enabled: false, displayName: "Pay at clinic", instructionsEn: "", instructionsBn: "" }
        },
        subscriptionPlans: DEFAULT_SUBSCRIPTION_PLANS
    };
}

function normalize(raw = {}) {
    const def = defaultPaymentConfig();
    const m = raw.methods || {};
    const pickMethod = (key) => {
        const src = m[key] || {};
        const base = def.methods[key];
        const out = { ...base, ...src };
        if (base.api) out.api = { ...base.api, ...(src.api || {}) };
        return out;
    };
    const plans = Array.isArray(raw.subscriptionPlans) && raw.subscriptionPlans.length > 0
        ? raw.subscriptionPlans
        : def.subscriptionPlans;
    return {
        currency: "BDT",
        methods: { bkash: pickMethod("bkash"), nagad: pickMethod("nagad"), cash: pickMethod("cash") },
        subscriptionPlans: plans
    };
}

export async function loadPaymentConfig() {
    const stored = await loadSetting(PAYMENT_GATEWAY_KEY, PAYMENT_SECRET_PATHS);
    return { ...stored, value: normalize(stored.value) };
}

function str(v, max = 500) {
    return String(v ?? "").trim().slice(0, max);
}

export function validatePaymentConfig(body = {}) {
    const methods = body.methods || {};
    for (const key of ["bkash", "nagad"]) {
        const mth = methods[key];
        if (!mth) continue;
        if (mth.mode !== undefined && !["manual", "api"].includes(mth.mode)) {
            return `${key}: mode must be manual or api.`;
        }
        if (key === "nagad" && mth.mode === "api") {
            return "Nagad automatic API is not supported yet. Use manual mode with your Nagad number.";
        }
        if (mth.accountType !== undefined && !ACCOUNT_TYPES.includes(mth.accountType)) {
            return `${key}: account type must be personal, agent or merchant.`;
        }
        const number = str(mth.merchantNumber, 20).replace(/[\s-]/g, "");
        if (number && !PHONE_RX.test(number)) {
            return `${key}: number must be an 11 digit Bangladeshi mobile number (01XXXXXXXXX).`;
        }
        if (mth.enabled && (mth.mode || "manual") === "manual" && !number) {
            return `${key}: add the number customers should send money to before enabling it.`;
        }
        if (key === "bkash" && mth.api?.baseUrl && !isSafePublicHttpsUrl(mth.api.baseUrl)) {
            return "bKash API base URL must be a public https URL.";
        }
    }
    if (body.subscriptionPlans !== undefined) {
        if (!Array.isArray(body.subscriptionPlans) || body.subscriptionPlans.length === 0 || body.subscriptionPlans.length > 6) {
            return "Add between 1 and 6 subscription plans.";
        }
        const ids = new Set();
        for (const p of body.subscriptionPlans) {
            const id = str(p?.id, 30);
            if (!/^[a-z0-9_-]{2,30}$/i.test(id) || ids.has(id)) return "Each plan needs a unique id (letters, numbers, - or _).";
            ids.add(id);
            const months = Number(p.months);
            const price = Number(p.priceBdt);
            if (!Number.isInteger(months) || months < 1 || months > 36) return "Plan months must be between 1 and 36.";
            if (!Number.isFinite(price) || price < 1 || price > 1000000) return "Plan price must be a positive amount.";
        }
    }
    return null;
}

export async function savePaymentConfig(body = {}, updatedBy) {
    const error = validatePaymentConfig(body);
    if (error) return { error };

    const { value: current } = await loadPaymentConfig();
    const incoming = body.methods || {};
    const next = normalize(current);

    for (const key of ["bkash", "nagad", "cash"]) {
        const src = incoming[key];
        if (!src) continue;
        const dst = next.methods[key];
        if (src.enabled !== undefined) dst.enabled = Boolean(src.enabled);
        if (src.displayName !== undefined) dst.displayName = str(src.displayName, 60) || dst.displayName;
        if (src.instructionsEn !== undefined) dst.instructionsEn = str(src.instructionsEn, 1000);
        if (src.instructionsBn !== undefined) dst.instructionsBn = str(src.instructionsBn, 1000);
        if (key !== "cash") {
            if (src.mode !== undefined) dst.mode = src.mode;
            if (src.accountType !== undefined) dst.accountType = src.accountType;
            if (src.merchantNumber !== undefined) dst.merchantNumber = str(src.merchantNumber, 20).replace(/[\s-]/g, "");
        }
        if (key === "bkash" && src.api) {
            if (src.api.sandbox !== undefined) dst.api.sandbox = Boolean(src.api.sandbox);
            if (src.api.baseUrl !== undefined) dst.api.baseUrl = str(src.api.baseUrl, 300).replace(/\/+$/, "");
            if (src.api.appKey !== undefined) dst.api.appKey = str(src.api.appKey, 200);
            if (src.api.username !== undefined) dst.api.username = str(src.api.username, 200);
        }
    }

    mergeSecrets(next, current, body, PAYMENT_SECRET_PATHS);

    const bk = next.methods.bkash;
    if (bk.enabled && bk.mode === "api" && !(bk.api.appKey && bk.api.appSecret && bk.api.username && bk.api.password)) {
        return { error: "bKash API mode needs App Key, App Secret, Username and Password from your bKash merchant account." };
    }

    if (body.subscriptionPlans !== undefined) {
        next.subscriptionPlans = body.subscriptionPlans.map((p) => ({
            id: str(p.id, 30),
            months: Number(p.months),
            priceBdt: Math.round(Number(p.priceBdt) * 100) / 100,
            labelEn: str(p.labelEn, 40) || `${p.months} Month(s)`,
            labelBn: str(p.labelBn, 40) || `${p.months} মাস`,
            badge: str(p.badge, 20)
        }));
    }

    await saveSetting(PAYMENT_GATEWAY_KEY, next, PAYMENT_SECRET_PATHS, updatedBy);
    return { error: null, value: next };
}

export function paymentConfigForAdmin(stored) {
    return {
        ...redactSecrets(stored.value, PAYMENT_SECRET_PATHS),
        bkashDefaultUrls: BKASH_DEFAULT_URLS,
        updatedBy: stored.updatedBy,
        updatedAt: stored.updatedAt
    };
}

/** What patients see: only enabled methods, never any API credentials. */
export function paymentConfigForPublic(config) {
    const methods = [];
    for (const key of ["bkash", "nagad", "cash"]) {
        const mth = config.methods[key];
        if (!mth?.enabled) continue;
        methods.push({
            id: key,
            displayName: mth.displayName,
            mode: key === "cash" ? "manual" : mth.mode,
            accountType: mth.accountType || null,
            merchantNumber: key === "cash" || mth.mode === "api" ? "" : mth.merchantNumber,
            instructionsEn: mth.instructionsEn,
            instructionsBn: mth.instructionsBn
        });
    }
    return { currency: "BDT", methods, subscriptionPlans: config.subscriptionPlans };
}

export function bkashBaseUrl(bk) {
    if (bk.api.baseUrl) return bk.api.baseUrl;
    return bk.api.sandbox ? BKASH_DEFAULT_URLS.sandbox : BKASH_DEFAULT_URLS.live;
}
