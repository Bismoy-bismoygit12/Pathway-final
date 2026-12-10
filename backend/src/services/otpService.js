import crypto from "crypto";

// One-time numeric codes sent by email (signup verification, new admin activation).
// Codes are never stored in plain text: only a SHA-256 of user id + purpose + code.

export const OTP_LENGTH = 6;
export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;

export const OTP_PURPOSES = Object.freeze({
    EMAIL_VERIFY: "email_verify",
    ADMIN_ACTIVATION: "admin_activation"
});

function hashCode(userId, purpose, code) {
    return crypto
        .createHash("sha256")
        .update(`${userId}:${purpose}:${String(code).trim()}`)
        .digest("hex");
}

export function generateOtpCode() {
    return String(crypto.randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");
}

// Invalidates any earlier unused code for this user + purpose and stores a fresh one.
// `conn` may be the pool or a transaction connection.
export async function issueOtp(conn, userId, purpose) {
    const code = generateOtpCode();
    await conn.execute(
        `UPDATE email_otp_codes SET used_at = NOW() WHERE user_id = ? AND purpose = ? AND used_at IS NULL`,
        [userId, purpose]
    );
    await conn.execute(
        `INSERT INTO email_otp_codes (user_id, purpose, code_hash, expires_at)
         VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ${OTP_TTL_MINUTES} MINUTE))`,
        [userId, purpose, hashCode(userId, purpose, code)]
    );
    return code;
}

// Checks a code against the latest unused one. Consumes it on success.
// Returns { ok: true } or { ok: false, code, message }.
export async function consumeOtp(conn, userId, purpose, code) {
    const clean = String(code || "").trim();
    if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(clean)) {
        return { ok: false, code: "OTP_INVALID", message: `Enter the ${OTP_LENGTH}-digit code from your email.` };
    }

    const [rows] = await conn.execute(
        `SELECT id, code_hash, attempts, expires_at
         FROM email_otp_codes
         WHERE user_id = ? AND purpose = ? AND used_at IS NULL
         ORDER BY id DESC
         LIMIT 1
         FOR UPDATE`,
        [userId, purpose]
    );
    const row = rows[0];
    if (!row) {
        return { ok: false, code: "OTP_NOT_FOUND", message: "No active code found. Please request a new code." };
    }
    if (new Date(row.expires_at).getTime() < Date.now()) {
        return { ok: false, code: "OTP_EXPIRED", message: "This code has expired. Please request a new code." };
    }
    if (row.attempts >= OTP_MAX_ATTEMPTS) {
        return { ok: false, code: "OTP_LOCKED", message: "Too many wrong attempts. Please request a new code." };
    }

    const expected = Buffer.from(row.code_hash, "hex");
    const given = Buffer.from(hashCode(userId, purpose, clean), "hex");
    if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
        await conn.execute(`UPDATE email_otp_codes SET attempts = attempts + 1 WHERE id = ?`, [row.id]);
        const left = OTP_MAX_ATTEMPTS - (row.attempts + 1);
        return {
            ok: false,
            code: left <= 0 ? "OTP_LOCKED" : "OTP_INVALID",
            message: left <= 0
                ? "Too many wrong attempts. Please request a new code."
                : `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`
        };
    }

    await conn.execute(`UPDATE email_otp_codes SET used_at = NOW() WHERE id = ?`, [row.id]);
    return { ok: true };
}
