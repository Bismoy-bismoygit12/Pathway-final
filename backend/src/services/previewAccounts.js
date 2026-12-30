import bcrypt from "bcryptjs";
import pool from "../config/db.js";

/**
 * Sample accounts for a test backend, so a preview can be tried without real users.
 *
 * Runs only when BOTH are set: PREVIEW_DEMO_ACCOUNTS=true and PREVIEW_DEMO_PASSWORD (12+ characters).
 * Never set these on the live backend. It only ever creates its own three @pathway.test accounts
 * and one visit between them, and does nothing once they exist.
 */
const PATIENT = "demo.patient@pathway.test";
const DOCTOR = "demo.doctor@pathway.test";
const ADMIN = "demo.admin@pathway.test";

export async function ensurePreviewAccounts() {
    if (String(process.env.PREVIEW_DEMO_ACCOUNTS || "").trim().toLowerCase() !== "true") return;
    const password = process.env.PREVIEW_DEMO_PASSWORD || "";
    if (password.length < 12) {
        console.warn("Preview accounts skipped: PREVIEW_DEMO_PASSWORD must be at least 12 characters.");
        return;
    }
    const [existing] = await pool.execute(`SELECT id FROM users WHERE email = ? LIMIT 1`, [PATIENT]);
    if (existing.length > 0) return;

    const hash = await bcrypt.hash(password, 10);
    const add = async (name, email, role, subrole = null) => {
        const [r] = await pool.execute(
            `INSERT INTO users (full_name, email, email_verified, email_verified_at, password_hash, role, admin_subrole, is_active, account_status)
             VALUES (?, ?, 1, NOW(), ?, ?, ?, 1, 'active')`,
            [name, email, hash, role, subrole]
        );
        return r.insertId;
    };
    const patientId = await add("Demo Patient", PATIENT, "patient");
    const doctorUserId = await add("Dr. Demo Doctor", DOCTOR, "doctor");
    await add("Demo Admin", ADMIN, "admin", "super_admin");
    const [profile] = await pool.execute(
        `INSERT INTO doctor_profiles (user_id, license_number, qualifications, hospital, consultation_fee, approval_status)
         VALUES (?, 'DEMO-0001', 'MBBS', 'Demo Hospital', 500, 'approved')`,
        [doctorUserId]
    );
    await pool.execute(
        `INSERT INTO appointments (patient_id, doctor_id, scheduled_at, consultation_mode, status)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 3 DAY), 'online', 'confirmed')`,
        [patientId, profile.insertId]
    );
    console.log("Preview accounts created: demo.patient, demo.doctor and demo.admin @pathway.test");
}
