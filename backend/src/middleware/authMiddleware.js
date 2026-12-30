import crypto from "crypto";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import { recordActiveDay } from "../services/activityService.js";

/**
 * Development-only email verification bypass.
 * Enforces BOTH conditions strictly on the backend:
 * 1) NODE_ENV === "development"
 * 2) SKIP_EMAIL_VERIFICATION === "true"
 * In production (or any non-development NODE_ENV), email verification is ALWAYS mandatory.
 */
export function isEmailVerificationBypassed() {
    return (
        String(process.env.NODE_ENV || "").trim().toLowerCase() === "development" &&
        String(process.env.SKIP_EMAIL_VERIFICATION || "").trim().toLowerCase() === "true"
    );
}

export function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        if (process.env.NODE_ENV === "production") {
            throw new Error("JWT_SECRET environment variable must be configured in production.");
        }
        return "pathway_dev_only_fallback_secret_change_me";
    }
    return secret;
}

const ADMIN_PERMISSIONS = {
    super_admin: new Set([
        "dashboard:read",
        "analytics:read",
        "users:read",
        "users:write",
        "doctors:read",
        "doctors:write",
        "appointments:read",
        "appointments:write",
        "cms:read",
        "cms:write",
        "media:read",
        "media:write",
        "admins:read",
        "admins:write",
        "logs:read",
        "settings:read",
        "settings:write",
        "payments:read",
        "payments:write",
        "messages:read",
        "messages:write"
    ]),
    admin: new Set([
        "dashboard:read",
        "analytics:read",
        "users:read",
        "users:write",
        "doctors:read",
        "doctors:write",
        "appointments:read",
        "appointments:write",
        "cms:read",
        "cms:write",
        "media:read",
        "media:write",
        "logs:read",
        "settings:read",
        "payments:read",
        "payments:write",
        "messages:read",
        "messages:write"
    ]),
    content_manager: new Set([
        "dashboard:read",
        "cms:read",
        "cms:write",
        "media:read",
        "media:write"
    ]),
    doctor_manager: new Set([
        "dashboard:read",
        "doctors:read",
        "doctors:write",
        "appointments:read"
    ])
};

const hashSessionToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

/** Ends one session: the token stops working even if someone kept a copy. Throws if it is not a valid token. */
export async function revokeSessionToken(token) {
    const { exp } = jwt.verify(token, getJwtSecret());
    await pool.execute(
        `INSERT IGNORE INTO revoked_tokens (token_hash, expires_at) VALUES (?, FROM_UNIXTIME(?))`,
        [hashSessionToken(token), exp]
    );
    // Expired tokens are refused anyway, so their rows are no longer needed.
    await pool.execute(`DELETE FROM revoked_tokens WHERE expires_at < NOW()`);
}

async function loadUserFromToken(token) {
    const decoded = jwt.verify(token, getJwtSecret());
    const [rows] = await pool.execute(
        `SELECT id, full_name, email, role, admin_subrole, is_active, account_status, email_verified
         FROM users
         WHERE id = ?
           AND NOT EXISTS (SELECT 1 FROM revoked_tokens WHERE token_hash = ?)
         LIMIT 1`,
        [decoded.sub, hashSessionToken(token)]
    );

    if (rows.length === 0) return null;
    const user = rows[0];
    if (user.account_status === "suspended") {
        return { suspended: true };
    }
    if (!user.is_active || ["inactive", "locked"].includes(user.account_status)) {
        return null;
    }
    if (user.role !== decoded.role) {
        return null;
    }
    return user;
}

export const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        let token = null;

        if (authHeader && authHeader.startsWith("Bearer ")) {
            token = authHeader.split(" ")[1];
        } else if (req.query?.token && typeof req.query.token === "string") {
            // Only for authorized file download links when header cannot be set
            token = req.query.token;
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        const user = await loadUserFromToken(token);
        if (user?.suspended) {
            return res.status(403).json({
                success: false,
                code: "ACCOUNT_SUSPENDED",
                message: "Your account has been suspended. Please contact support."
            });
        }
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid or inactive account."
            });
        }

        req.user = {
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            role: user.role,
            admin_subrole: user.admin_subrole,
            account_status: user.account_status,
            email_verified: Boolean(user.email_verified)
        };

        if (user.role === "patient") recordActiveDay(user.id);

        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token."
        });
    }
};

export const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith("Bearer ")) {
            const token = authHeader.split(" ")[1];
            const user = await loadUserFromToken(token);
            if (user && !user.suspended) {
                req.user = {
                    id: user.id,
                    full_name: user.full_name,
                    email: user.email,
                    role: user.role,
                    admin_subrole: user.admin_subrole,
                    email_verified: Boolean(user.email_verified)
                };
            }
        }
    } catch {
        // Ignore invalid optional token
    }
    next();
};

export const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission."
            });
        }
        next();
    };
};

export const requireVerifiedEmail = (req, res, next) => {
    if (!req.user?.email_verified && req.user?.role !== "admin" && !isEmailVerificationBypassed()) {
        return res.status(403).json({
            success: false,
            code: "EMAIL_NOT_VERIFIED",
            message: "Please verify your email address before accessing this resource."
        });
    }
    next();
};

export const requireApprovedDoctor = async (req, res, next) => {
    try {
        if (!req.user || req.user.role !== "doctor") {
            return res.status(403).json({
                success: false,
                message: "Doctor access required."
            });
        }

        const [rows] = await pool.execute(
            `SELECT id, approval_status FROM doctor_profiles WHERE user_id = ? LIMIT 1`,
            [req.user.id]
        );

        if (rows.length === 0) {
            return res.status(403).json({
                success: false,
                message: "Doctor profile not found."
            });
        }

        if (rows[0].approval_status !== "approved") {
            return res.status(403).json({
                success: false,
                code: "DOCTOR_NOT_APPROVED",
                approvalStatus: rows[0].approval_status,
                message: `Your doctor account status is "${rows[0].approval_status}". Full access requires Super Admin approval.`
            });
        }

        req.doctorProfileId = rows[0].id;
        next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to verify doctor approval status."
        });
    }
};

export const requireAdminPermission = (permission) => {
    return (req, res, next) => {
        if (!req.user || req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Administrator access required."
            });
        }

        const subrole = req.user.admin_subrole || "admin";
        const perms = ADMIN_PERMISSIONS[subrole];
        if (!perms || !perms.has(permission)) {
            return res.status(403).json({
                success: false,
                message: "Insufficient administrative permissions."
            });
        }

        next();
    };
};
