import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { deletePrivateDocument } from "../services/storageService.js";
import { logAdminActivity } from "../services/adminLogService.js";

// PATCH /api/users/profile - Update personal profile
export const updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { full_name, phone, city, profile_image } = req.body;

        const updates = [];
        const params = [];

        if (full_name !== undefined) {
            const trimmed = String(full_name).trim();
            if (!trimmed) {
                return res.status(400).json({ success: false, message: "Full name cannot be empty." });
            }
            updates.push("full_name = ?");
            params.push(trimmed);
        }

        if (phone !== undefined) {
            updates.push("phone = ?");
            params.push(phone ? String(phone).trim() : null);
        }

        if (city !== undefined) {
            updates.push("city = ?");
            params.push(city ? String(city).trim() : null);
        }

        if (profile_image !== undefined) {
            updates.push("profile_image = ?");
            params.push(profile_image ? String(profile_image).trim() : null);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No fields provided to update."
            });
        }

        params.push(userId);

        await pool.execute(
            `UPDATE users SET ${updates.join(", ")} WHERE id = ?`,
            params
        );

        const [rows] = await pool.execute(
            `SELECT id, full_name, email, phone, city, role, plan, profile_image, email_verified, account_status, created_at
             FROM users WHERE id = ?`,
            [userId]
        );

        return res.json({
            success: true,
            message: "Profile updated successfully.",
            user: rows[0]
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Phone number is already registered to another account."
            });
        }
        console.error("Update Profile Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update profile."
        });
    }
};

// PATCH /api/users/password - Change user password
export const changePassword = async (req, res) => {
    try {
        const userId = req.user.id;
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Current password and new password are required."
            });
        }

        if (String(newPassword).length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 8 characters long."
            });
        }

        const [rows] = await pool.execute(
            `SELECT password_hash FROM users WHERE id = ?`,
            [userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const match = await bcrypt.compare(currentPassword, rows[0].password_hash);
        if (!match) {
            return res.status(401).json({
                success: false,
                message: "Current password does not match."
            });
        }

        const newHash = await bcrypt.hash(newPassword, 12);

        await pool.execute(
            `UPDATE users SET password_hash = ? WHERE id = ?`,
            [newHash, userId]
        );

        return res.json({
            success: true,
            message: "Password changed successfully."
        });
    } catch (error) {
        console.error("Change Password Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to change password."
        });
    }
};

// GET /api/users/device-key
// Returns the signed-in user's own key for the private data kept in their browser.
// The key is created once and never changes: replacing it would make saved answers unreadable.
export const getDeviceKey = async (req, res) => {
    try {
        const userId = req.user.id;
        await pool.execute(
            `INSERT IGNORE INTO user_device_keys (user_id, key_material) VALUES (?, ?)`,
            [userId, crypto.randomBytes(32).toString("base64")]
        );
        const [rows] = await pool.execute(
            `SELECT key_material FROM user_device_keys WHERE user_id = ?`,
            [userId]
        );
        res.set("Cache-Control", "no-store");
        return res.json({ success: true, key: rows[0].key_material });
    } catch (error) {
        console.error("Get Device Key Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load the device key." });
    }
};

// ---------- Trusted contacts ("Message my trusted contact") ----------
const MAX_TRUSTED_CONTACTS = 3;

const mapTrustedContact = (row) => ({
    id: String(row.id),
    name: row.name,
    relationship: row.relationship || "",
    phone: row.phone,
    notifyOnRisk: Boolean(row.notify_on_risk),
    created_at: row.created_at
});

// GET /api/users/trusted-contacts
export const listTrustedContacts = async (req, res) => {
    try {
        const [rows] = await pool.execute(
            `SELECT id, name, relationship, phone, notify_on_risk, created_at
             FROM trusted_contacts WHERE user_id = ? ORDER BY id ASC`,
            [req.user.id]
        );
        return res.json({ success: true, contacts: rows.map(mapTrustedContact) });
    } catch (error) {
        console.error("List Trusted Contacts Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load trusted contacts." });
    }
};

// POST /api/users/trusted-contacts
export const addTrustedContact = async (req, res) => {
    try {
        const userId = req.user.id;
        const { name, relationship, phone } = req.body;
        // Texting this person when the AI notices risk is off unless the user ticked it themselves.
        const notifyOnRisk = req.body.notifyOnRisk === true;

        const [[{ cnt }]] = await pool.execute(
            `SELECT COUNT(*) AS cnt FROM trusted_contacts WHERE user_id = ?`,
            [userId]
        );
        if (Number(cnt) >= MAX_TRUSTED_CONTACTS) {
            return res.status(400).json({
                success: false,
                message: `You can save up to ${MAX_TRUSTED_CONTACTS} trusted contacts. Remove one to add another.`
            });
        }

        const [result] = await pool.execute(
            `INSERT INTO trusted_contacts (user_id, name, relationship, phone, notify_on_risk, risk_consent_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [userId, name, relationship || null, phone, notifyOnRisk ? 1 : 0, notifyOnRisk ? new Date() : null]
        );
        const [rows] = await pool.execute(
            `SELECT id, name, relationship, phone, notify_on_risk, created_at FROM trusted_contacts WHERE id = ?`,
            [result.insertId]
        );
        return res.status(201).json({
            success: true,
            message: "Trusted contact saved.",
            contact: mapTrustedContact(rows[0])
        });
    } catch (error) {
        console.error("Add Trusted Contact Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save trusted contact." });
    }
};

// PATCH /api/users/trusted-contacts/:id  { notifyOnRisk }
// The user's own switch for "text this person if the AI notices I may be in danger".
export const setTrustedContactAlert = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: "Invalid contact id." });
        }
        const on = req.body.notifyOnRisk === true;
        const [result] = await pool.execute(
            `UPDATE trusted_contacts SET notify_on_risk = ?, risk_consent_at = ? WHERE id = ? AND user_id = ?`,
            [on ? 1 : 0, on ? new Date() : null, id, req.user.id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Trusted contact not found." });
        }
        const [rows] = await pool.execute(
            `SELECT id, name, relationship, phone, notify_on_risk, created_at FROM trusted_contacts WHERE id = ?`,
            [id]
        );
        return res.json({
            success: true,
            message: on ? "Safety alert turned on for this contact." : "Safety alert turned off for this contact.",
            contact: mapTrustedContact(rows[0])
        });
    } catch (error) {
        console.error("Set Trusted Contact Alert Error:", error);
        return res.status(500).json({ success: false, message: "Failed to update trusted contact." });
    }
};

// DELETE /api/users/trusted-contacts/:id
export const deleteTrustedContact = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: "Invalid contact id." });
        }
        const [result] = await pool.execute(
            `DELETE FROM trusted_contacts WHERE id = ? AND user_id = ?`,
            [id, req.user.id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Trusted contact not found." });
        }
        return res.json({ success: true, message: "Trusted contact removed." });
    } catch (error) {
        console.error("Delete Trusted Contact Error:", error);
        return res.status(500).json({ success: false, message: "Failed to remove trusted contact." });
    }
};

// ---------- My data: download and delete ----------

// GET /api/users/me/export
// Everything the server holds about the signed-in user, as one JSON document.
// Private notes kept only in the browser (CBT answers, daily check-ins, reasons) are added by the app itself.
export const exportMyData = async (req, res) => {
    try {
        const userId = req.user.id;
        const own = async (sql) => (await pool.execute(sql, [userId]))[0];

        const [profile] = await own(
            `SELECT id, full_name, email, email_verified, phone, city, role, plan, plan_expires_at,
                    profile_image, account_status, last_login_at, created_at
             FROM users WHERE id = ?`
        );
        const data = {
            exportedAt: new Date().toISOString(),
            profile,
            trustedContacts: await own(
                `SELECT name, relationship, phone, created_at FROM trusted_contacts WHERE user_id = ? ORDER BY id`
            ),
            appointments: await own(
                `SELECT a.id, du.full_name AS doctor_name, a.scheduled_at, a.duration_minutes, a.consultation_mode,
                        a.concerns, a.doctor_note, a.consent_to_share_data, a.status, a.cancelled_reason, a.created_at
                 FROM appointments a
                 JOIN doctor_profiles dp ON a.doctor_id = dp.id
                 JOIN users du ON dp.user_id = du.id
                 WHERE a.patient_id = ? ORDER BY a.scheduled_at`
            ),
            payments: (
                await pool.execute(
                    `SELECT p.id, p.appointment_id, p.purpose, p.plan_months, p.amount, p.currency, p.payment_method,
                            p.payer_number, p.transaction_reference, p.status, p.paid_at, p.created_at
                     FROM payments p
                     LEFT JOIN appointments a ON p.appointment_id = a.id
                     WHERE p.user_id = ? OR a.patient_id = ? ORDER BY p.id`,
                    [userId, userId]
                )
            )[0],
            dailyGoals: await own(
                `SELECT gt.title, ug.assigned_date, ug.is_completed, ug.completed_at
                 FROM user_goals ug JOIN goal_templates gt ON ug.goal_template_id = gt.id
                 WHERE ug.user_id = ? ORDER BY ug.assigned_date, ug.id`
            ),
            moodCheckins: await own(
                `SELECT mood, craving_level, triggers_json, notes, created_at
                 FROM mood_checkins WHERE user_id = ? ORDER BY created_at`
            ),
            training: await own(
                `SELECT track_key, status, experience, minutes_per_day, consent_at, started_at, paused_at
                 FROM training_enrollments WHERE user_id = ?`
            ),
            trainingLessons: await own(
                `SELECT track_key, day_no, task_answer, task_feedback, task_submitted_at, quiz_tries, completed_at
                 FROM training_day_progress WHERE user_id = ? ORDER BY track_key, day_no`
            ),
            trainingSharedWithDoctors: await own(
                `SELECT du.full_name AS doctor_name, tda.granted_at, tda.revoked_at
                 FROM training_doctor_access tda
                 JOIN doctor_profiles dp ON tda.doctor_id = dp.id
                 JOIN users du ON dp.user_id = du.id
                 WHERE tda.user_id = ? ORDER BY tda.granted_at`
            ),
            trainingCertificates: await own(
                `SELECT track_key, code, holder_name, issued_at FROM training_certificates WHERE user_id = ? ORDER BY issued_at`
            ),
            screeningResults: await own(
                `SELECT instrument, score, DATE_FORMAT(taken_on, '%Y-%m-%d') AS taken_on
                 FROM user_assessments WHERE user_id = ? ORDER BY taken_on, id`
            ),
            doctorReviews: await own(
                `SELECT du.full_name AS doctor_name, r.rating, r.comment, r.status, r.created_at
                 FROM doctor_reviews r
                 JOIN doctor_profiles dp ON r.doctor_id = dp.id
                 JOIN users du ON dp.user_id = du.id
                 WHERE r.patient_id = ? ORDER BY r.created_at`
            ),
            // The uploaded files themselves can be downloaded one by one from Medical Reports.
            medicalReports: await own(
                `SELECT report_title, report_type, file_name, mime_type, file_size_bytes, notes, uploaded_at
                 FROM medical_reports WHERE user_id = ? ORDER BY uploaded_at`
            ),
            notifications: await own(
                `SELECT title, message, notification_type, is_read, created_at
                 FROM notifications WHERE user_id = ? ORDER BY created_at`
            ),
            activeDays: (
                await own(
                    `SELECT DATE_FORMAT(activity_date, '%Y-%m-%d') AS day FROM user_activity_days
                     WHERE user_id = ? ORDER BY activity_date`
                )
            ).map((r) => r.day)
        };

        res.set("Cache-Control", "no-store");
        return res.json({ success: true, data });
    } catch (error) {
        console.error("Export My Data Error:", error);
        return res.status(500).json({ success: false, message: "Failed to prepare your data." });
    }
};

// POST /api/users/me/delete
// Permanently deletes the signed-in patient's account and everything stored for it.
// The password is asked again so a phone left unlocked cannot be used to do this.
export const deleteMyAccount = async (req, res) => {
    if (req.user.role !== "patient") {
        return res.status(403).json({
            success: false,
            code: "SELF_DELETE_PATIENTS_ONLY",
            message: "Please contact Pathway support to close this account."
        });
    }

    const userId = req.user.id;
    let connection;
    try {
        const [rows] = await pool.execute(`SELECT password_hash FROM users WHERE id = ?`, [userId]);
        if (rows.length === 0 || !(await bcrypt.compare(String(req.body.password), rows[0].password_hash))) {
            // 403, not 401: the app treats 401 as "signed out", and a typing mistake must not sign anyone out.
            return res.status(403).json({
                success: false,
                code: "WRONG_PASSWORD",
                message: "The password is not correct. Nothing was deleted."
            });
        }

        const [files] = await pool.execute(
            `SELECT storage_path, storage_provider FROM medical_reports WHERE user_id = ?`,
            [userId]
        );

        connection = await pool.getConnection();
        await connection.beginTransaction();
        // Appointments and payments do not cascade from the user row, so they go first.
        await connection.execute(
            `DELETE FROM payments WHERE appointment_id IN (SELECT id FROM (SELECT id FROM appointments WHERE patient_id = ?) AS a)`,
            [userId]
        );
        await connection.execute(`DELETE FROM payments WHERE user_id = ?`, [userId]);
        await connection.execute(`DELETE FROM appointments WHERE patient_id = ?`, [userId]);
        // Everything else (goals, check-ins, results, reviews, reports, contacts, keys) cascades.
        await connection.execute(`DELETE FROM users WHERE id = ? AND role = 'patient'`, [userId]);
        await connection.commit();

        for (const file of files) {
            await deletePrivateDocument(file.storage_path, file.storage_provider || "local");
        }

        // The log keeps the fact, not the person.
        await logAdminActivity({
            category: "account_change",
            action: "Patient Deleted Own Account",
            target: `User #${userId}`,
            actorName: "Account owner",
            actorRole: "patient"
        });

        return res.json({ success: true, message: "Your account and data were deleted." });
    } catch (error) {
        if (connection) {
            try { await connection.rollback(); } catch { /* ignore */ }
        }
        console.error("Delete My Account Error:", error);
        return res.status(500).json({ success: false, message: "Failed to delete your account. Nothing was deleted." });
    } finally {
        if (connection) connection.release();
    }
};
