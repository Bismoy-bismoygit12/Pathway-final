import pool from "../config/db.js";

/**
 * Records an administrative or security audit event in admin_activity_logs.
 * Never logs passwords, tokens, or private medical report contents.
 */
export async function logAdminActivity({
    category = "admin_action",
    action,
    target,
    details = "",
    actorUserId = null,
    actorName = "System",
    actorRole = "system"
}) {
    try {
        await pool.execute(
            `INSERT INTO admin_activity_logs
             (category, action, target, details, actor_user_id, actor_name, actor_role)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                category,
                String(action || "").slice(0, 190),
                String(target || "").slice(0, 255),
                String(details || "").slice(0, 2000),
                actorUserId || null,
                String(actorName || "System").slice(0, 150),
                String(actorRole || "system").slice(0, 64)
            ]
        );
    } catch (error) {
        console.error("Failed to write admin activity log:", error.message);
    }
}
