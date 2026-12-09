import pool from "../config/db.js";
import { encryptSecret, decryptSecret } from "./emailGatewayStore.js";

/**
 * Generic JSON settings stored in platform_settings, with selected fields
 * encrypted at rest (AES-256-GCM, same scheme as the Email Gateway).
 *
 * secretPaths are dot paths such as "methods.bkash.api.appSecret".
 */

function getPath(obj, path) {
    return path.split(".").reduce((acc, key) => (acc && typeof acc === "object" ? acc[key] : undefined), obj);
}

function setPath(obj, path, value) {
    const keys = path.split(".");
    let cur = obj;
    for (let i = 0; i < keys.length - 1; i += 1) {
        if (!cur[keys[i]] || typeof cur[keys[i]] !== "object") cur[keys[i]] = {};
        cur = cur[keys[i]];
    }
    cur[keys[keys.length - 1]] = value;
}

export function maskSecret(secret) {
    const raw = String(secret || "").trim();
    if (!raw) return "";
    if (raw.length <= 6) return "••••••";
    return `${raw.slice(0, 3)}••••${raw.slice(-2)}`;
}

export async function loadSetting(key, secretPaths = []) {
    try {
        const [rows] = await pool.execute(
            `SELECT setting_value, updated_by, updated_at FROM platform_settings WHERE setting_key = ? LIMIT 1`,
            [key]
        );
        if (rows.length === 0) return { exists: false, value: {}, updatedBy: null, updatedAt: null };
        const raw = rows[0].setting_value;
        const value = typeof raw === "string" ? JSON.parse(raw || "{}") : raw || {};
        for (const p of secretPaths) {
            const stored = getPath(value, p);
            if (stored !== undefined) setPath(value, p, decryptSecret(stored));
        }
        return { exists: true, value, updatedBy: rows[0].updated_by || null, updatedAt: rows[0].updated_at || null };
    } catch (error) {
        console.error(`Load setting ${key} failed:`, error.message);
        return { exists: false, value: {}, updatedBy: null, updatedAt: null };
    }
}

export async function saveSetting(key, value, secretPaths = [], updatedBy = "Admin") {
    const copy = JSON.parse(JSON.stringify(value || {}));
    for (const p of secretPaths) {
        const plain = getPath(copy, p);
        if (plain !== undefined) setPath(copy, p, encryptSecret(plain));
    }
    await pool.execute(
        `INSERT INTO platform_settings (setting_key, setting_value, updated_by)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
        [key, JSON.stringify(copy), String(updatedBy || "Admin").slice(0, 150)]
    );
}

/**
 * For each secret path: if the incoming body has a non-empty value use it,
 * if the body sets <path>Clear = true wipe it, otherwise keep the stored one.
 * Admin UIs never receive secrets back, only a masked preview.
 */
export function mergeSecrets(next, current, body, secretPaths) {
    for (const p of secretPaths) {
        const incoming = getPath(body, p);
        const clearFlag = getPath(body, `${p}Clear`);
        if (clearFlag === true) {
            setPath(next, p, "");
        } else if (incoming !== undefined && String(incoming).trim() !== "") {
            setPath(next, p, String(incoming).trim());
        } else {
            setPath(next, p, getPath(current, p) || "");
        }
    }
    return next;
}

/** Replace secrets with { hasX, xPreview } style fields for the admin UI. */
export function redactSecrets(value, secretPaths) {
    const copy = JSON.parse(JSON.stringify(value || {}));
    for (const p of secretPaths) {
        const secret = getPath(copy, p);
        setPath(copy, p, "");
        const parts = p.split(".");
        const leaf = parts.pop();
        const parentPath = parts.join(".");
        const parent = parentPath ? getPath(copy, parentPath) : copy;
        if (parent && typeof parent === "object") {
            parent[`${leaf}Set`] = Boolean(secret);
            parent[`${leaf}Preview`] = maskSecret(secret);
        }
    }
    return copy;
}

export function isSafePublicHttpsUrl(value) {
    let parsed;
    try {
        parsed = new URL(String(value || "").trim());
    } catch {
        return false;
    }
    if (!["https:", "http:"].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (["localhost", "0.0.0.0", "::1", "[::1]"].includes(host)) return false;
    if (/^(127|10)\./.test(host) || /^169\.254\./.test(host) || /^192\.168\./.test(host)) return false;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return false;
    return true;
}
