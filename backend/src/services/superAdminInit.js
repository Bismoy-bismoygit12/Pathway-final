import pool from "../config/db.js";
import { logAdminActivity } from "./adminLogService.js";

/**
 * Securely initializes the Super Admin account from backend-only environment variables
 * (SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD_HASH).
 * - Never overwrites an existing account's password hash on normal startup.
 * - Never hardcodes credentials.
 */
export async function initializeSuperAdmin() {
    const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
    const passwordHash = process.env.SUPER_ADMIN_PASSWORD_HASH?.trim();

    if (!email || !passwordHash) {
        return { initialized: false, reason: "env_not_configured" };
    }

    if (!/^\$2[aby]\$\d{2}\$.{53}$/.test(passwordHash)) {
        console.warn("SUPER_ADMIN_PASSWORD_HASH is not a valid bcrypt hash; skipping Super Admin bootstrap.");
        return { initialized: false, reason: "invalid_hash" };
    }

    const [existing] = await pool.execute(
        `SELECT id, role, admin_subrole, is_active FROM users WHERE email = ? LIMIT 1`,
        [email]
    );

    if (existing.length > 0) {
        const user = existing[0];
        if (user.role !== "admin" || user.admin_subrole !== "super_admin") {
            console.warn("Existing user matches SUPER_ADMIN_EMAIL without super_admin role; leaving existing account unchanged.");
        }
        return { initialized: true, created: false, userId: user.id };
    }

    const [result] = await pool.execute(
        `INSERT INTO users
         (full_name, email, email_verified, email_verified_at, password_hash, role, admin_subrole, is_active, account_status)
         VALUES ('Pathway Super Admin', ?, 1, NOW(), ?, 'admin', 'super_admin', 1, 'active')`,
        [email, passwordHash]
    );

    await logAdminActivity({
        category: "admin_action",
        action: "Super Admin Initialized",
        target: email,
        details: "Initialized Super Admin account from environment configuration.",
        actorUserId: result.insertId,
        actorName: "System Bootstrap",
        actorRole: "system"
    });

    return { initialized: true, created: true, userId: result.insertId };
}
