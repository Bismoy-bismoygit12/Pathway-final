import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import pool from "../config/db.js";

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
