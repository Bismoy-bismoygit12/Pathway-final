import pool from "../config/db.js";
import { normalizeBdPhone } from "../validation/common.js";
import { sendEmail } from "../services/emailService.js";
import { logAdminActivity } from "../services/adminLogService.js";

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Who gets the "new contact message" email: every active Super Admin,
// plus an optional extra address from CONTACT_NOTIFY_EMAIL.
async function getNotificationRecipients() {
    const recipients = new Set();
    try {
        const [rows] = await pool.execute(
            `SELECT email FROM users
             WHERE role = 'admin' AND admin_subrole = 'super_admin'
               AND is_active = 1 AND (account_status IS NULL OR account_status = 'active')`
        );
        for (const r of rows) if (r.email) recipients.add(String(r.email).trim().toLowerCase());
    } catch (error) {
        console.error("Contact notify: could not load admin emails:", error.message);
    }
    for (const extra of String(process.env.CONTACT_NOTIFY_EMAIL || "").split(",")) {
        if (extra.trim()) recipients.add(extra.trim().toLowerCase());
    }
    return [...recipients];
}

async function notifyAdminsOfMessage(msg) {
    const recipients = await getNotificationRecipients();
    if (recipients.length === 0) return;
    const adminUrl = `${String(process.env.FRONTEND_URL || "").replace(/\/+$/, "")}/admin/messages`;
    const who = msg.name ? `${msg.name} (${msg.contactInfo})` : msg.contactInfo;
    const subject = `New contact message from ${msg.name || msg.contactInfo}`.slice(0, 150);
    const text = `New message from the Pathway Contact Us form.\n\nFrom: ${who}\n\n${msg.message}\n\nView all messages: ${adminUrl}`;
    const html = `
        <div style="font-family:Arial,sans-serif;font-size:14px;color:#1e293b">
            <h2 style="margin:0 0 12px">New Contact Us message</h2>
            <p><strong>Name:</strong> ${escapeHtml(msg.name || "(not given)")}<br/>
               <strong>Email / Mobile:</strong> ${escapeHtml(msg.contactInfo)}</p>
            <div style="white-space:pre-wrap;background:#f1f5f9;border-radius:8px;padding:12px">${escapeHtml(msg.message)}</div>
            ${process.env.FRONTEND_URL ? `<p><a href="${escapeHtml(adminUrl)}">Open Contact Messages in the admin panel</a></p>` : ""}
        </div>`;
    for (const to of recipients) {
        const result = await sendEmail({ to, subject, html, text });
        if (!result?.sent) {
            console.warn(`Contact notify email to admin not sent: ${result?.error || "unknown error"}`);
        }
    }
}

// POST /api/contact (public)
export async function submitContactMessage(req, res) {
    try {
        const { name, contactInfo, message, website } = req.body;

        // Honeypot filled in: pretend success so bots learn nothing.
        if (website && String(website).trim()) {
            return res.status(201).json({ success: true, message: "Message received." });
        }

        const cleanContact = contactInfo.includes("@")
            ? contactInfo.trim().toLowerCase()
            : normalizeBdPhone(contactInfo);
        const cleanName = name ? String(name).trim() || null : null;

        const [result] = await pool.execute(
            `INSERT INTO contact_messages (name, contact_info, message, ip_address, user_agent)
             VALUES (?, ?, ?, ?, ?)`,
            [
                cleanName,
                cleanContact,
                message,
                String(req.ip || "").slice(0, 64) || null,
                String(req.get("user-agent") || "").slice(0, 255) || null
            ]
        );

        // Email the admins in the background; the visitor should not wait on SMTP.
        notifyAdminsOfMessage({ name: cleanName, contactInfo: cleanContact, message }).catch((error) =>
            console.error("Contact notify email error:", error.message)
        );

        return res.status(201).json({
            success: true,
            message: "Message received.",
            data: { id: result.insertId }
        });
    } catch (error) {
        console.error("Submit contact message error:", error.message);
        return res.status(500).json({ success: false, message: "Could not send your message. Please try again." });
    }
}

// GET /api/admin/contact-messages?status=all|unread|read&search=&page=1&limit=50
export async function listContactMessages(req, res) {
    try {
        const status = ["unread", "read"].includes(req.query.status) ? req.query.status : "all";
        const search = String(req.query.search || "").trim().slice(0, 100);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const offset = (page - 1) * limit;

        const where = [];
        const params = [];
        if (status === "unread") where.push("is_read = 0");
        if (status === "read") where.push("is_read = 1");
        if (search) {
            where.push("(name LIKE ? OR contact_info LIKE ? OR message LIKE ?)");
            const like = `%${search}%`;
            params.push(like, like, like);
        }
        const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

        const [rows] = await pool.query(
            `SELECT id, name, contact_info, message, is_read, created_at, read_at
             FROM contact_messages ${whereSql}
             ORDER BY created_at DESC, id DESC
             LIMIT ${limit} OFFSET ${offset}`,
            params
        );
        const [[{ total }]] = await pool.query(
            `SELECT COUNT(*) AS total FROM contact_messages ${whereSql}`,
            params
        );
        const [[{ unread }]] = await pool.query(
            `SELECT COUNT(*) AS unread FROM contact_messages WHERE is_read = 0`
        );

        return res.json({
            success: true,
            data: {
                messages: rows.map((r) => ({ ...r, is_read: Boolean(r.is_read) })),
                total: Number(total),
                unread: Number(unread),
                page,
                limit
            }
        });
    } catch (error) {
        console.error("List contact messages error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to load contact messages." });
    }
}

// PATCH /api/admin/contact-messages/:id  { is_read: boolean }
export async function updateContactMessage(req, res) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: "Invalid message id." });
        }
        const isRead = req.body.is_read === true;
        const [result] = await pool.execute(
            `UPDATE contact_messages SET is_read = ?, read_at = ${isRead ? "NOW()" : "NULL"} WHERE id = ?`,
            [isRead ? 1 : 0, id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Message not found." });
        }
        return res.json({ success: true, message: isRead ? "Marked as read." : "Marked as unread." });
    } catch (error) {
        console.error("Update contact message error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to update message." });
    }
}

// DELETE /api/admin/contact-messages/:id
export async function deleteContactMessage(req, res) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: "Invalid message id." });
        }
        const [rows] = await pool.execute(`SELECT contact_info FROM contact_messages WHERE id = ?`, [id]);
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "Message not found." });
        }
        await pool.execute(`DELETE FROM contact_messages WHERE id = ?`, [id]);
        await logAdminActivity({
            category: "admin_action",
            action: "Deleted contact message",
            target: `Contact message #${id}`,
            actorUserId: req.user?.id,
            actorName: req.user?.full_name,
            actorRole: req.user?.admin_subrole || "admin"
        });
        return res.json({ success: true, message: "Message deleted." });
    } catch (error) {
        console.error("Delete contact message error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to delete message." });
    }
}
