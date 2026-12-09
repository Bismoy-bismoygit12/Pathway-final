import { bkashBaseUrl } from "./paymentGatewayStore.js";

/**
 * bKash Tokenized Checkout (mode 0011, no agreement).
 * Flow: grant token -> create payment (returns bkashURL) -> customer approves in bKash
 * -> bKash redirects to our callback -> execute payment -> trxID.
 * Credentials come from the admin Payment Gateway settings.
 */

let tokenCache = { key: "", token: "", expiresAt: 0 };

async function bkashFetch(url, { headers = {}, body }) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
            body: JSON.stringify(body || {}),
            signal: controller.signal
        });
        const data = await res.json().catch(() => ({}));
        return { ok: res.ok, status: res.status, data };
    } finally {
        clearTimeout(timer);
    }
}

export async function grantToken(bk) {
    const base = bkashBaseUrl(bk);
    const cacheKey = `${base}|${bk.api.appKey}|${bk.api.username}`;
    if (tokenCache.key === cacheKey && tokenCache.expiresAt > Date.now() + 60000) {
        return tokenCache.token;
    }
    const { data } = await bkashFetch(`${base}/tokenized/checkout/token/grant`, {
        headers: { username: bk.api.username, password: bk.api.password },
        body: { app_key: bk.api.appKey, app_secret: bk.api.appSecret }
    });
    if (!data?.id_token) {
        throw new Error(data?.statusMessage || data?.msg || "bKash token grant failed. Check the bKash API credentials.");
    }
    const ttl = Number(data.expires_in) || 3600;
    tokenCache = { key: cacheKey, token: data.id_token, expiresAt: Date.now() + ttl * 1000 };
    return data.id_token;
}

function authHeaders(bk, token) {
    return { Authorization: token, "X-APP-Key": bk.api.appKey };
}

export async function createBkashPayment(bk, { amount, invoice, payerReference, callbackURL }) {
    const token = await grantToken(bk);
    const { data } = await bkashFetch(`${bkashBaseUrl(bk)}/tokenized/checkout/create`, {
        headers: authHeaders(bk, token),
        body: {
            mode: "0011",
            payerReference: String(payerReference || "pathway").slice(0, 50),
            callbackURL,
            amount: Number(amount).toFixed(2),
            currency: "BDT",
            intent: "sale",
            merchantInvoiceNumber: String(invoice).slice(0, 50)
        }
    });
    if (!data?.bkashURL || !data?.paymentID) {
        throw new Error(data?.statusMessage || "bKash could not start the payment.");
    }
    return { paymentID: data.paymentID, bkashURL: data.bkashURL };
}

export async function executeBkashPayment(bk, paymentID) {
    const token = await grantToken(bk);
    const { data } = await bkashFetch(`${bkashBaseUrl(bk)}/tokenized/checkout/execute`, {
        headers: authHeaders(bk, token),
        body: { paymentID }
    });
    if (data?.statusCode === "0000" && data?.transactionStatus === "Completed") {
        return { success: true, trxID: data.trxID, amount: Number(data.amount), raw: data };
    }
    // Execute can time out after the money moved; confirm with a status query.
    const status = await queryBkashPayment(bk, paymentID).catch(() => null);
    if (status?.transactionStatus === "Completed") {
        return { success: true, trxID: status.trxID, amount: Number(status.amount), raw: status };
    }
    return { success: false, message: data?.statusMessage || status?.statusMessage || "bKash payment was not completed." };
}

export async function queryBkashPayment(bk, paymentID) {
    const token = await grantToken(bk);
    const { data } = await bkashFetch(`${bkashBaseUrl(bk)}/tokenized/checkout/payment/status`, {
        headers: authHeaders(bk, token),
        body: { paymentID }
    });
    return data;
}

export async function testBkashCredentials(bk) {
    tokenCache = { key: "", token: "", expiresAt: 0 };
    await grantToken(bk);
    return true;
}
