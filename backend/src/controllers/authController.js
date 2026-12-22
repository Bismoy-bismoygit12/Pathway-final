import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import { getJwtSecret, isEmailVerificationBypassed, revokeSessionToken } from "../middleware/authMiddleware.js";
import { logAdminActivity } from "../services/adminLogService.js";
import {
    isEmailProviderConfigured,
    sendAdminActivationCodeEmail,
    sendPasswordResetEmail,
    sendVerificationCodeEmail
} from "../services/emailService.js";
import { consumeOtp, issueOtp, OTP_PURPOSES, OTP_TTL_MINUTES } from "../services/otpService.js";
import { storePrivateDocument, storePublicMedia } from "../services/storageService.js";

function createToken(user) {
    return jwt.sign(
        {
            sub: user.id,
            role: user.role,
            subrole: user.admin_subrole || null
        },
        getJwtSecret(),
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d",
            // Makes every sign-in a separate token, so signing out ends only that session.
            jwtid: crypto.randomUUID()
        }
    );
}

// POST /api/auth/logout  (body: the session token as plain text)
// Plain text lets the browser send it with sendBeacon, which still arrives while Quick Exit leaves the page.
export const logout = async (req, res) => {
    try {
        await revokeSessionToken(typeof req.body === "string" ? req.body.trim() : "");
    } catch (error) {
        // An invalid or expired token is already signed out; anything else is a real failure.
        if (!(error instanceof jwt.JsonWebTokenError)) {
            console.error("Logout error:", error.message);
            return res.status(500).json({ success: false, message: "Could not sign out." });
        }
    }
    return res.json({ success: true });
};

function hashToken(rawToken) {
    return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function getFrontendBaseUrl(req = null) {
    const reqOrigin = req?.headers?.origin?.trim().replace(/\/+$/, "");
    const configured = process.env.FRONTEND_URL?.trim().replace(/\/+$/, "");
    const configuredIsLocal = !configured || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured);

    if (configured && !configuredIsLocal) {
        return configured;
    }
    if (reqOrigin && /^https:\/\/([a-z0-9-]+\.)+vercel\.app$/i.test(reqOrigin)) {
        return reqOrigin;
    }
    if (configured) {
        return configured;
    }
    if (process.env.CLIENT_URL?.trim()) {
        return process.env.CLIENT_URL.trim().replace(/\/+$/, "");
    }
    if (
        process.env.NODE_ENV !== "production" &&
        reqOrigin &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(reqOrigin)
    ) {
        return reqOrigin;
    }
    return "http://localhost:3001";
}

async function getPlatformConfig() {
    try {
        const [rows] = await pool.execute(
            `SELECT setting_value FROM platform_settings WHERE setting_key = 'general_config' LIMIT 1`
        );
        if (rows.length === 0) return {};
        const val = rows[0].setting_value;
        return typeof val === "string" ? JSON.parse(val) : val || {};
    } catch {
        return {};
    }
}

async function sendSignupCode(conn, { userId, email, fullName, role }) {
    const code = await issueOtp(conn, userId, OTP_PURPOSES.EMAIL_VERIFY);
    return { code, send: () => sendVerificationCodeEmail({ to: email, fullName, code, role, expiresInMinutes: OTP_TTL_MINUTES }) };
}

function effectivePlan(row) {
    if (row.plan !== "premium") return { plan: row.plan || "free", renewal: null };
    if (!row.plan_expires_at) return { plan: "premium", renewal: null };
    const expires = new Date(row.plan_expires_at);
    const renewal = Number.isNaN(expires.getTime()) ? null : expires.toISOString().split("T")[0];
    const endOfExpiryDay = new Date(expires.getTime() + 24 * 60 * 60 * 1000);
    return { plan: endOfExpiryDay > new Date() ? "premium" : "free", renewal };
}

function sanitizeUser(row, doctorProfile = null) {
    const { plan, renewal } = effectivePlan(row);
    return {
        id: row.id,
        full_name: row.full_name,
        email: row.email,
        phone: row.phone,
        city: row.city || null,
        role: row.role,
        admin_subrole: row.admin_subrole || null,
        plan,
        plan_expires_at: renewal,
        profile_image: row.profile_image || null,
        email_verified: Boolean(row.email_verified),
        account_status: row.account_status || "active",
        approval_status: doctorProfile?.approval_status || null,
        doctor_profile_id: doctorProfile?.id || null,
        created_at: row.created_at
    };
}

// GET /api/auth/verification-config (Public read-only backend state for auth UI)
export const getVerificationConfig = (req, res) => {
    const bypassed = isEmailVerificationBypassed();
    return res.json({
        success: true,
        emailVerificationRequired: !bypassed
    });
};

// POST /api/auth/register/patient
export const registerPatient = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const cfg = await getPlatformConfig();
        if (cfg.allowNewPatientRegistrations === false) {
            return res.status(403).json({
                success: false,
                message: "New patient registrations are currently paused by the platform administrator."
            });
        }

        const { full_name, email, phone, password, password_confirm, city } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Full name, email, and password are required."
            });
        }

        if (password_confirm !== undefined && password !== password_confirm) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match."
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Invalid email address."
            });
        }

        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters."
            });
        }

        const [existing] = await connection.execute(
            `SELECT id FROM users WHERE email = ?`,
            [normalizedEmail]
        );
        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await connection.beginTransaction();
        const [result] = await connection.execute(
            `INSERT INTO users
             (full_name, email, email_verified, phone, city, password_hash, role, is_active, account_status)
             VALUES (?, ?, 0, ?, ?, ?, 'patient', 1, 'active')`,
            [
                full_name.trim(),
                normalizedEmail,
                phone?.trim() || null,
                city?.trim() || null,
                passwordHash
            ]
        );

        const bypassVerification = isEmailVerificationBypassed();
        let mailResult = { sent: false };

        if (!bypassVerification) {
            const signup = await sendSignupCode(connection, {
                userId: result.insertId,
                email: normalizedEmail,
                fullName: full_name.trim(),
                role: "patient"
            });
            await connection.commit();
            mailResult = await signup.send();
        } else {
            await connection.commit();
        }

        await logAdminActivity({
            category: "user_registration",
            action: "Patient Registered",
            target: normalizedEmail,
            details: bypassVerification
                ? "New patient account created (email verification bypassed in development mode)."
                : `New patient account created (email verification ${mailResult.sent ? "sent" : "pending provider setup"}).`,
            actorUserId: result.insertId,
            actorName: full_name.trim(),
            actorRole: "patient"
        });

        return res.status(201).json({
            success: true,
            requiresEmailVerification: !bypassVerification,
            verificationMethod: "otp",
            email: normalizedEmail,
            verificationBypassed: bypassVerification,
            emailSent: bypassVerification ? false : mailResult.sent,
            emailProviderConfigured: await isEmailProviderConfigured(),
            message: bypassVerification
                ? "Account created successfully! You can sign in right away."
                : mailResult.sent
                ? "Account created! We sent a 6-digit verification code to your email. Enter it to verify your account."
                : (await isEmailProviderConfigured())
                ? `Account created, but the verification code email could not be sent (${mailResult.error || "provider rejected request"}). Once resolved, click Resend Code.`
                : "Account created! Email delivery is not configured on this server yet; please configure Email Gateway in Admin Settings."
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Email or phone number is already registered."
            });
        }
        console.error("Patient Registration Error:", error);
        return res.status(500).json({
            success: false,
            message: "Registration failed."
        });
    } finally {
        connection.release();
    }
};

// POST /api/auth/register/doctor
export const registerDoctor = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const cfg = await getPlatformConfig();
        if (cfg.allowDoctorApplications === false) {
            return res.status(403).json({
                success: false,
                message: "New doctor applications are currently paused by the platform administrator."
            });
        }

        const {
            full_name,
            email,
            phone,
            password,
            password_confirm,
            date_of_birth,
            address,
            city,
            gender,
            license_number,
            qualifications,
            sub_specialization,
            hospital,
            designation,
            bio,
            languages,
            experience_years,
            consultation_fee,
            consultation_type,
            specialties
        } = req.body;

        if (!full_name || !email || !password || !license_number || !qualifications || !hospital) {
            return res.status(400).json({
                success: false,
                message: "Full name, email, password, BMDC/license number, medical degree, and hospital affiliation are required."
            });
        }

        if (password_confirm !== undefined && password !== password_confirm) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match."
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Invalid email address."
            });
        }

        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters."
            });
        }

        const expYears = Number(experience_years ?? 0);
        const fee = Number(consultation_fee ?? 0);
        if (!Number.isFinite(expYears) || expYears < 0 || !Number.isFinite(fee) || fee < 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid experience years or consultation fee."
            });
        }

        const [existing] = await connection.execute(
            `SELECT id FROM users WHERE email = ?
             UNION
             SELECT user_id AS id FROM doctor_profiles WHERE license_number = ?`,
            [normalizedEmail, String(license_number).trim()]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email or medical registration number is already registered."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        // Handle uploaded profile photo (optional)
        let profileImageUrl = null;
        const filesMap = req.files || {};
        const photoFile = Array.isArray(filesMap.profile_photo) ? filesMap.profile_photo[0] : null;
        if (photoFile) {
            if (!["image/jpeg", "image/png", "image/webp"].includes(photoFile.mimetype)) {
                return res.status(400).json({
                    success: false,
                    message: "Profile photo must be JPG, PNG, or WebP."
                });
            }
            const storedPhoto = await storePublicMedia(photoFile);
            profileImageUrl = storedPhoto.url;
        }

        await connection.beginTransaction();

        const [userResult] = await connection.execute(
            `INSERT INTO users
             (full_name, email, email_verified, phone, city, password_hash, role, profile_image, is_active, account_status)
             VALUES (?, ?, 0, ?, ?, ?, 'doctor', ?, 1, 'active')`,
            [
                full_name.trim(),
                normalizedEmail,
                phone?.trim() || null,
                city?.trim() || null,
                passwordHash,
                profileImageUrl
            ]
        );

        const validConsultType = ["online", "in_person", "both"].includes(consultation_type)
            ? consultation_type
            : "both";
        const validGender = ["male", "female", "other"].includes(gender) ? gender : null;

        const [dpResult] = await connection.execute(
            `INSERT INTO doctor_profiles
             (user_id, license_number, qualifications, sub_specialization, hospital, designation,
              city, bio, languages, experience_years, consultation_fee, consultation_type,
              gender, date_of_birth, address, approval_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
            [
                userResult.insertId,
                String(license_number).trim(),
                String(qualifications).trim(),
                sub_specialization?.trim() || null,
                String(hospital).trim(),
                designation?.trim() || "Consultant Psychiatrist",
                city?.trim() || "Dhaka",
                bio?.trim() || null,
                languages?.trim() || "English, Bengali",
                Math.floor(expYears),
                fee,
                validConsultType,
                validGender,
                date_of_birth || null,
                address?.trim() || null
            ]
        );

        const doctorProfileId = dpResult.insertId;

        // Parse specialties array or comma-separated string
        let specList = [];
        if (Array.isArray(specialties)) {
            specList = specialties;
        } else if (typeof specialties === "string" && specialties.trim()) {
            try {
                const parsed = JSON.parse(specialties);
                specList = Array.isArray(parsed) ? parsed : specialties.split(",");
            } catch {
                specList = specialties.split(",");
            }
        }

        for (const rawSpec of specList) {
            const specName = String(rawSpec).trim();
            if (!specName) continue;
            const [specRows] = await connection.execute(
                `SELECT id FROM specialties WHERE name = ? LIMIT 1`,
                [specName]
            );
            if (specRows.length > 0) {
                await connection.execute(
                    `INSERT IGNORE INTO doctor_specialties (doctor_id, specialty_id) VALUES (?, ?)`,
                    [doctorProfileId, specRows[0].id]
                );
            }
        }

        // Store supporting verification documents privately
        const docFields = [
            { field: "registration_certificate", docType: "registration_certificate", title: "BMDC / Medical Registration Certificate" },
            { field: "degree_certificate", docType: "qualification_degree", title: "Medical Degree Certificate" },
            { field: "other_documents", docType: "other", title: "Supporting Credential Document" }
        ];

        for (const item of docFields) {
            const uploadedList = Array.isArray(filesMap[item.field]) ? filesMap[item.field] : [];
            for (const file of uploadedList) {
                const stored = await storePrivateDocument(file, `doctor_${doctorProfileId}`);
                await connection.execute(
                    `INSERT INTO doctor_documents
                     (doctor_id, document_type, title, file_url, public_id, storage_provider, mime_type, file_size_bytes)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        doctorProfileId,
                        item.docType,
                        file.originalname || item.title,
                        stored.storagePath,
                        stored.publicId,
                        stored.storageProvider === "cloudinary" ? "cloudinary" : "local_asset",
                        file.mimetype,
                        file.size || 0
                    ]
                );
            }
        }

        const bypassVerification = isEmailVerificationBypassed();
        let mailResult = { sent: false };

        if (!bypassVerification) {
            const signup = await sendSignupCode(connection, {
                userId: userResult.insertId,
                email: normalizedEmail,
                fullName: full_name.trim(),
                role: "doctor"
            });
            await connection.commit();
            mailResult = await signup.send();
        } else {
            await connection.commit();
        }

        await logAdminActivity({
            category: "doctor_registration",
            action: "Doctor Application Submitted",
            target: `${full_name.trim()} (${String(license_number).trim()})`,
            details: bypassVerification
                ? "Doctor registered (email verification bypassed in development mode); awaiting Super Admin credential approval."
                : "Doctor registered; awaiting email verification and Super Admin credential approval.",
            actorUserId: userResult.insertId,
            actorName: full_name.trim(),
            actorRole: "doctor"
        });

        return res.status(201).json({
            success: true,
            requiresEmailVerification: !bypassVerification,
            verificationMethod: "otp",
            email: normalizedEmail,
            verificationBypassed: bypassVerification,
            approval_status: "pending",
            emailSent: bypassVerification ? false : mailResult.sent,
            emailProviderConfigured: await isEmailProviderConfigured(),
            message: bypassVerification
                ? "Doctor application submitted! You can sign in now to check your status while awaiting Super Admin approval."
                : mailResult.sent
                ? "Doctor application submitted! We sent a 6-digit verification code to your email. Enter it to verify your email; after that our admin team will review your credentials."
                : (await isEmailProviderConfigured())
                ? `Doctor application submitted, but the verification code email could not be sent (${mailResult.error || "provider rejected request"}). Once resolved, click Resend Code.`
                : "Doctor application submitted! Please configure Email Gateway in Admin Settings to deliver verification emails."
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Email, phone, or license number is already registered."
            });
        }
        console.error("Doctor Registration Error:", error);
        return res.status(500).json({
            success: false,
            message: "Doctor registration failed."
        });
    } finally {
        connection.release();
    }
};

// POST/GET /api/auth/verify-email
export const verifyEmail = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const rawToken = String(req.query?.token || req.body?.token || "").trim();
        if (!rawToken || rawToken.length < 32) {
            return res.status(400).json({
                success: false,
                message: "Invalid verification token."
            });
        }

        const tokenHash = hashToken(rawToken);
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT evt.id AS token_id, evt.user_id, evt.expires_at, evt.used_at,
                    u.full_name, u.email, u.role, u.admin_subrole, u.is_active, u.account_status, u.email_verified
             FROM email_verification_tokens evt
             JOIN users u ON evt.user_id = u.id
             WHERE evt.token_hash = ?
             LIMIT 1
             FOR UPDATE`,
            [tokenHash]
        );

        if (rows.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: "Verification link is invalid or has already been used."
            });
        }

        const record = rows[0];
        if (record.used_at) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: "This verification link has already been used."
            });
        }

        if (new Date(record.expires_at).getTime() < Date.now()) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                code: "TOKEN_EXPIRED",
                message: "Verification link has expired. Please request a new verification email."
            });
        }

        await connection.execute(
            `UPDATE email_verification_tokens SET used_at = NOW() WHERE id = ?`,
            [record.token_id]
        );
        await connection.execute(
            `UPDATE users SET email_verified = 1, email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = ?`,
            [record.user_id]
        );

        let doctorProfile = null;
        if (record.role === "doctor") {
            const [dpRows] = await connection.execute(
                `SELECT id, approval_status FROM doctor_profiles WHERE user_id = ? LIMIT 1`,
                [record.user_id]
            );
            doctorProfile = dpRows[0] || null;
        }

        await connection.commit();

        await logAdminActivity({
            category: "account_change",
            action: "Email Verified",
            target: record.email,
            details: `${record.role} email verified via secure token.`,
            actorUserId: record.user_id,
            actorName: record.full_name,
            actorRole: record.role
        });

        const token = createToken({
            id: record.user_id,
            role: record.role,
            admin_subrole: record.admin_subrole
        });

        return res.json({
            success: true,
            message:
                record.role === "doctor"
                    ? "Email verified successfully! Your professional application is pending administrator review."
                    : "Email verified successfully! You can now access your Pathway dashboard.",
            token,
            user: sanitizeUser({ ...record, id: record.user_id, email_verified: 1 }, doctorProfile)
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        console.error("Verify Email Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to verify email."
        });
    } finally {
        connection.release();
    }
};

// POST /api/auth/verify-email-code  { email, code }
// Verifies a patient/doctor email with the 6-digit code sent at signup and signs them in.
export const verifyEmailCode = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const email = String(req.body?.email || "").trim().toLowerCase();
        const code = String(req.body?.code || "").trim();
        const invalid = { success: false, code: "OTP_INVALID", message: "Invalid email or verification code." };

        await connection.beginTransaction();
        const [users] = await connection.execute(
            `SELECT id, full_name, email, phone, city, role, admin_subrole, plan, plan_expires_at,
                    profile_image, is_active, account_status, email_verified, created_at
             FROM users WHERE email = ? LIMIT 1 FOR UPDATE`,
            [email]
        );
        const user = users[0];
        if (!user || user.role === "admin" || !user.is_active) {
            await connection.rollback();
            return res.status(400).json(invalid);
        }
        if (user.email_verified) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                code: "ALREADY_VERIFIED",
                message: "This email is already verified. Please sign in."
            });
        }

        const check = await consumeOtp(connection, user.id, OTP_PURPOSES.EMAIL_VERIFY, code);
        if (!check.ok) {
            await connection.commit(); // keep the failed-attempt counter
            return res.status(400).json({ success: false, code: check.code, message: check.message });
        }

        await connection.execute(
            `UPDATE users SET email_verified = 1, email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = ?`,
            [user.id]
        );

        let doctorProfile = null;
        if (user.role === "doctor") {
            const [dpRows] = await connection.execute(
                `SELECT id, approval_status FROM doctor_profiles WHERE user_id = ? LIMIT 1`,
                [user.id]
            );
            doctorProfile = dpRows[0] || null;
        }
        await connection.commit();

        await logAdminActivity({
            category: "account_change",
            action: "Email Verified",
            target: user.email,
            details: `${user.role} email verified with one-time code.`,
            actorUserId: user.id,
            actorName: user.full_name,
            actorRole: user.role
        });

        return res.json({
            success: true,
            message:
                user.role === "doctor"
                    ? "Email verified successfully! Your professional application is pending administrator review."
                    : "Email verified successfully! You can now access your Pathway dashboard.",
            token: createToken(user),
            user: sanitizeUser({ ...user, email_verified: 1 }, doctorProfile)
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        console.error("Verify Email Code Error:", error);
        return res.status(500).json({ success: false, message: "Failed to verify email." });
    } finally {
        connection.release();
    }
};

// POST /api/auth/resend-verification  { email }
// Sends a fresh 6-digit code. Unverified admins get their admin activation code.
export const resendVerification = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const email = String(req.body?.email || "").trim().toLowerCase();
        const genericResponse = {
            success: true,
            message: "If an unverified account exists for that email, a new verification code has been sent."
        };

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.json(genericResponse);
        }

        const [users] = await connection.execute(
            `SELECT id, full_name, email, role, admin_subrole, email_verified, is_active FROM users WHERE email = ? LIMIT 1`,
            [email]
        );

        if (users.length === 0 || users[0].email_verified || !users[0].is_active) {
            return res.json(genericResponse);
        }

        const user = users[0];
        let mailResult;
        if (user.role === "admin") {
            const code = await issueOtp(connection, user.id, OTP_PURPOSES.ADMIN_ACTIVATION);
            mailResult = await sendAdminActivationCodeEmail({
                to: user.email,
                fullName: user.full_name,
                code,
                adminRole: user.admin_subrole || "admin",
                expiresInMinutes: OTP_TTL_MINUTES
            });
        } else {
            const signup = await sendSignupCode(connection, {
                userId: user.id,
                email: user.email,
                fullName: user.full_name,
                role: user.role
            });
            mailResult = await signup.send();
        }

        if (!mailResult.sent) {
            return res.status(502).json({
                success: false,
                message: (await isEmailProviderConfigured())
                    ? `Verification code email could not be sent (${mailResult.error || "email provider error"}).`
                    : "Email delivery is not configured on this server yet."
            });
        }

        return res.json(genericResponse);
    } catch (error) {
        console.error("Resend Verification Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to process verification request."
        });
    } finally {
        connection.release();
    }
};

// POST /api/auth/login (Patient & Doctor login)
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();

        const [rows] = await pool.execute(
            `SELECT id, full_name, email, phone, city, password_hash, role, admin_subrole,
                    plan, plan_expires_at, profile_image, is_active, account_status, email_verified, created_at
             FROM users
             WHERE email = ?
             LIMIT 1`,
            [normalizedEmail]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const user = rows[0];

        // Admins must authenticate via the private /admin login endpoint
        if (user.role === "admin") {
            return res.status(403).json({
                success: false,
                message: "Administrative accounts must sign in through the private admin portal."
            });
        }

        const passwordMatch = await bcrypt.compare(password, user.password_hash);
        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        if (user.account_status === "suspended") {
            return res.status(403).json({
                success: false,
                code: "ACCOUNT_SUSPENDED",
                message: "Your account has been suspended. Please contact support."
            });
        }

        if (!user.is_active || ["inactive", "locked"].includes(user.account_status)) {
            return res.status(403).json({
                success: false,
                message: "Your account is currently inactive or locked. Please contact support."
            });
        }

        if (!user.email_verified && !isEmailVerificationBypassed()) {
            return res.status(403).json({
                success: false,
                code: "EMAIL_NOT_VERIFIED",
                message: "Please verify your email address before signing in."
            });
        }

        let doctorProfile = null;
        if (user.role === "doctor") {
            const [doctorRows] = await pool.execute(
                `SELECT id, approval_status, review_notes, correction_notes FROM doctor_profiles WHERE user_id = ? LIMIT 1`,
                [user.id]
            );
            if (doctorRows.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: "Doctor profile not found."
                });
            }
            doctorProfile = doctorRows[0];
        }

        await pool.execute(`UPDATE users SET last_login_at = NOW() WHERE id = ?`, [user.id]);

        const token = createToken(user);

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: sanitizeUser(user, doctorProfile)
        });
    } catch (error) {
        console.error("Login Error:", error);
        return res.status(500).json({
            success: false,
            message: "Login failed."
        });
    }
};

// POST /api/auth/admin/login (Private Super Admin / Admin login)
export const loginAdmin = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();

        const [rows] = await pool.execute(
            `SELECT id, full_name, email, phone, password_hash, role, admin_subrole,
                    profile_image, is_active, account_status, email_verified, created_at
             FROM users
             WHERE email = ? AND role = 'admin'
             LIMIT 1`,
            [normalizedEmail]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid administrator credentials."
            });
        }

        const admin = rows[0];
        const passwordMatch = await bcrypt.compare(password, admin.password_hash);
        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid administrator credentials."
            });
        }

        if (!admin.is_active || admin.account_status !== "active") {
            return res.status(403).json({
                success: false,
                message: "This administrator account is disabled."
            });
        }

        if (!admin.email_verified && !isEmailVerificationBypassed()) {
            return res.status(403).json({
                success: false,
                code: "ADMIN_EMAIL_NOT_VERIFIED",
                message: "Enter the 6-digit verification code sent to your email to activate your admin account."
            });
        }

        await pool.execute(`UPDATE users SET last_login_at = NOW() WHERE id = ?`, [admin.id]);

        await logAdminActivity({
            category: "admin_action",
            action: "Admin Login",
            target: admin.email,
            details: `Authenticated into Admin Portal as ${admin.admin_subrole || "admin"}.`,
            actorUserId: admin.id,
            actorName: admin.full_name,
            actorRole: admin.admin_subrole || "admin"
        });

        const token = createToken(admin);

        return res.status(200).json({
            success: true,
            message: "Administrator login successful.",
            token,
            user: sanitizeUser(admin)
        });
    } catch (error) {
        console.error("Admin Login Error:", error);
        return res.status(500).json({
            success: false,
            message: "Administrator login failed."
        });
    }
};

// POST /api/auth/admin/verify-code  { email, password, code }
// A newly added admin activates the account with the code emailed by the Super Admin's invite.
export const verifyAdminCode = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const email = String(req.body?.email || "").trim().toLowerCase();
        const { password, code } = req.body;
        const badCreds = { success: false, message: "Invalid administrator credentials." };

        await connection.beginTransaction();
        const [rows] = await connection.execute(
            `SELECT id, full_name, email, phone, password_hash, role, admin_subrole,
                    profile_image, is_active, account_status, email_verified, created_at
             FROM users
             WHERE email = ? AND role = 'admin'
             LIMIT 1
             FOR UPDATE`,
            [email]
        );
        const admin = rows[0];
        if (!admin || !(await bcrypt.compare(String(password || ""), admin.password_hash))) {
            await connection.rollback();
            return res.status(401).json(badCreds);
        }
        if (!admin.is_active || admin.account_status !== "active") {
            await connection.rollback();
            return res.status(403).json({ success: false, message: "This administrator account is disabled." });
        }
        if (admin.email_verified) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                code: "ALREADY_VERIFIED",
                message: "This admin account is already verified. Please sign in."
            });
        }

        const check = await consumeOtp(connection, admin.id, OTP_PURPOSES.ADMIN_ACTIVATION, code);
        if (!check.ok) {
            await connection.commit(); // keep the failed-attempt counter
            return res.status(400).json({ success: false, code: check.code, message: check.message });
        }

        await connection.execute(
            `UPDATE users SET email_verified = 1, email_verified_at = COALESCE(email_verified_at, NOW()), last_login_at = NOW() WHERE id = ?`,
            [admin.id]
        );
        await connection.commit();

        await logAdminActivity({
            category: "admin_action",
            action: "Admin Email Verified",
            target: admin.email,
            details: `New ${admin.admin_subrole || "admin"} verified their email with the activation code and signed in.`,
            actorUserId: admin.id,
            actorName: admin.full_name,
            actorRole: admin.admin_subrole || "admin"
        });

        return res.json({
            success: true,
            message: "Admin account verified. Welcome to the Pathway Admin Portal.",
            token: createToken(admin),
            user: sanitizeUser({ ...admin, email_verified: 1 })
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        console.error("Verify Admin Code Error:", error);
        return res.status(500).json({ success: false, message: "Failed to verify admin code." });
    } finally {
        connection.release();
    }
};

// POST /api/auth/forgot-password
export const forgotPassword = async (req, res) => {
    try {
        const email = String(req.body?.email || "").trim().toLowerCase();
        const generic = {
            success: true,
            message: "If an account exists for that email address, a password reset link has been sent."
        };

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.json(generic);
        }

        const [rows] = await pool.execute(
            `SELECT id, full_name, email, role, is_active FROM users WHERE email = ? LIMIT 1`,
            [email]
        );
        if (rows.length === 0 || !rows[0].is_active || rows[0].role === "admin") {
            return res.json(generic);
        }

        const user = rows[0];
        const rawToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = hashToken(rawToken);

        await pool.execute(
            `UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL`,
            [user.id]
        );
        await pool.execute(
            `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
             VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))`,
            [user.id, tokenHash]
        );

        const resetUrl = `${getFrontendBaseUrl(req)}/reset-password?token=${rawToken}`;
        await sendPasswordResetEmail({
            to: user.email,
            fullName: user.full_name,
            resetUrl
        });

        return res.json(generic);
    } catch (error) {
        console.error("Forgot Password Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to process password reset request."
        });
    }
};

// POST /api/auth/reset-password
export const resetPassword = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const { token, password, password_confirm } = req.body;
        if (!token || !password || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Valid token and a new password (min 8 characters) are required."
            });
        }
        if (password_confirm !== undefined && password !== password_confirm) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match."
            });
        }

        const tokenHash = hashToken(String(token).trim());
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT prt.id, prt.user_id, prt.expires_at, prt.used_at, u.email, u.full_name, u.role
             FROM password_reset_tokens prt
             JOIN users u ON prt.user_id = u.id
             WHERE prt.token_hash = ?
             LIMIT 1
             FOR UPDATE`,
            [tokenHash]
        );

        if (rows.length === 0 || rows[0].used_at || new Date(rows[0].expires_at).getTime() < Date.now()) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: "Password reset link is invalid or has expired."
            });
        }

        const newHash = await bcrypt.hash(password, 12);
        await connection.execute(`UPDATE users SET password_hash = ? WHERE id = ?`, [newHash, rows[0].user_id]);
        await connection.execute(`UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?`, [rows[0].id]);
        await connection.commit();

        return res.json({
            success: true,
            message: "Password updated successfully. You can now sign in with your new password."
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        console.error("Reset Password Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to reset password."
        });
    } finally {
        connection.release();
    }
};

// GET /api/auth/me
export const getCurrentUser = async (req, res) => {
    try {
        const [rows] = await pool.execute(
            `SELECT id, full_name, email, phone, city, role, admin_subrole,
                    plan, plan_expires_at, profile_image, is_active, account_status, email_verified, created_at
             FROM users
             WHERE id = ? AND is_active = TRUE
             LIMIT 1`,
            [req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const user = rows[0];
        let doctorProfile = null;
        if (user.role === "doctor") {
            const [dpRows] = await pool.execute(
                `SELECT id, license_number, qualifications, sub_specialization, hospital, designation,
                        city, bio, languages, experience_years, consultation_fee, consultation_type,
                        approval_status, review_notes, correction_notes
                 FROM doctor_profiles
                 WHERE user_id = ?
                 LIMIT 1`,
                [user.id]
            );
            doctorProfile = dpRows[0] || null;
        }

        return res.status(200).json({
            success: true,
            user: sanitizeUser(user, doctorProfile),
            doctorProfile
        });
    } catch (error) {
        console.error("Current User Error:", error);
        return res.status(500).json({
            success: false,
            message: "Could not retrieve user."
        });
    }
};
