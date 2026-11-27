import pool from "../config/db.js";
import { readPrivateDocumentStreamInfo, storePrivateDocument } from "../services/storageService.js";

// GET /api/reports - Get authenticated patient's medical reports
export const getMyReports = async (req, res) => {
    try {
        const userId = req.user.id;

        const [rows] = await pool.execute(
            `SELECT mr.id, mr.user_id, mr.report_title, mr.report_type, mr.file_name,
                    mr.mime_type, mr.file_size_bytes, mr.notes, mr.uploaded_at,
                    GROUP_CONCAT(rds.doctor_id) AS sharedDoctorIds
             FROM medical_reports mr
             LEFT JOIN report_doctor_shares rds ON mr.id = rds.report_id
             WHERE mr.user_id = ?
             GROUP BY mr.id
             ORDER BY mr.uploaded_at DESC`,
            [userId]
        );

        const reports = rows.map((r) => ({
            id: `rep-${r.id}`,
            numericId: r.id,
            userId: String(r.user_id),
            title: r.report_title,
            reportType: r.report_type || "Medical Report",
            fileName: r.file_name,
            mimeType: r.mime_type || "application/pdf",
            fileSize: r.file_size_bytes
                ? `${(Number(r.file_size_bytes) / (1024 * 1024)).toFixed(2)} MB`
                : "Stored securely",
            notes: r.notes || "",
            uploadedAt: new Date(r.uploaded_at).toISOString().split("T")[0],
            sharedWithDoctorIds: r.sharedDoctorIds
                ? String(r.sharedDoctorIds).split(",").filter(Boolean)
                : []
        }));

        return res.json({
            success: true,
            reports
        });
    } catch (error) {
        console.error("Get Reports Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve medical reports."
        });
    }
};

// POST /api/reports - Upload & store a real private medical report
export const createReport = async (req, res) => {
    try {
        const userId = req.user.id;
        const title = String(req.body?.title || "").trim();
        const reportType = String(req.body?.reportType || "Medical Report").trim();
        const notes = String(req.body?.notes || "").trim();

        if (!title) {
            return res.status(400).json({
                success: false,
                message: "Report title is required."
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please attach a valid PDF, JPG, or PNG report file."
            });
        }

        const stored = await storePrivateDocument(req.file, `patient_${userId}`);

        const [result] = await pool.execute(
            `INSERT INTO medical_reports
             (user_id, report_title, report_type, file_name, storage_path, file_url, public_id, storage_provider, mime_type, file_size_bytes, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                userId,
                title,
                reportType,
                req.file.originalname,
                stored.storagePath,
                stored.fileUrl,
                stored.publicId,
                stored.storageProvider === "cloudinary" ? "cloudinary" : "local",
                req.file.mimetype,
                req.file.size || 0,
                notes || null
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Medical report uploaded and stored securely.",
            report: {
                id: `rep-${result.insertId}`,
                numericId: result.insertId,
                userId: String(userId),
                title,
                reportType,
                fileName: req.file.originalname,
                mimeType: req.file.mimetype,
                fileSize: `${((req.file.size || 0) / (1024 * 1024)).toFixed(2)} MB`,
                notes,
                uploadedAt: new Date().toISOString().split("T")[0],
                sharedWithDoctorIds: []
            }
        });
    } catch (error) {
        console.error("Create Report Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to save medical report."
        });
    }
};

// GET /api/reports/:id/file - Authorized download/view of patient's own private medical report
export const streamMyReportFile = async (req, res) => {
    try {
        const userId = req.user.id;
        const rawId = Number(String(req.params.id).replace("rep-", ""));
        if (!Number.isInteger(rawId) || rawId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid report ID." });
        }

        const [rows] = await pool.execute(
            `SELECT id, storage_path, storage_provider, mime_type, file_name
             FROM medical_reports
             WHERE id = ? AND user_id = ?
             LIMIT 1`,
            [rawId, userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "Report not found or unauthorized." });
        }

        const report = rows[0];
        const info = await readPrivateDocumentStreamInfo(report.storage_path, report.storage_provider || "local");
        if (info.type === "redirect") {
            return res.redirect(info.url);
        }
        res.setHeader("Content-Type", report.mime_type || "application/octet-stream");
        res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(report.file_name)}"`);
        return res.sendFile(info.filePath);
    } catch (error) {
        console.error("Stream Report File Error:", error.message);
        return res.status(404).json({
            success: false,
            message: "Stored report file is unavailable on disk."
        });
    }
};

// PATCH /api/reports/:id/share - Toggle sharing a report with a specific approved doctor
export const toggleShareReportWithDoctor = async (req, res) => {
    try {
        const userId = req.user.id;
        const rawId = Number(String(req.params.id).replace("rep-", ""));
        const doctorId = Number(req.body?.doctorId);

        if (!Number.isInteger(rawId) || !Number.isInteger(doctorId) || doctorId <= 0) {
            return res.status(400).json({ success: false, message: "Valid report and doctor IDs are required." });
        }

        const [own] = await pool.execute(
            `SELECT id FROM medical_reports WHERE id = ? AND user_id = ? LIMIT 1`,
            [rawId, userId]
        );
        if (own.length === 0) {
            return res.status(404).json({ success: false, message: "Report not found or unauthorized." });
        }

        const [docExists] = await pool.execute(
            `SELECT id FROM doctor_profiles WHERE id = ? AND approval_status = 'approved' LIMIT 1`,
            [doctorId]
        );
        if (docExists.length === 0) {
            return res.status(404).json({ success: false, message: "Approved doctor not found." });
        }

        const [existing] = await pool.execute(
            `SELECT report_id FROM report_doctor_shares WHERE report_id = ? AND doctor_id = ?`,
            [rawId, doctorId]
        );

        let shared = false;
        if (existing.length > 0) {
            await pool.execute(
                `DELETE FROM report_doctor_shares WHERE report_id = ? AND doctor_id = ?`,
                [rawId, doctorId]
            );
            shared = false;
        } else {
            await pool.execute(
                `INSERT INTO report_doctor_shares (report_id, doctor_id) VALUES (?, ?)`,
                [rawId, doctorId]
            );
            shared = true;
        }

        return res.json({
            success: true,
            shared,
            message: shared ? "Report shared with doctor." : "Doctor access revoked."
        });
    } catch (error) {
        console.error("Toggle Report Share Error:", error);
        return res.status(500).json({ success: false, message: "Failed to update report sharing." });
    }
};

// DELETE /api/reports/:id
export const deleteReport = async (req, res) => {
    try {
        const userId = req.user.id;
        const rawId = Number(String(req.params.id).replace("rep-", ""));

        const [result] = await pool.execute(
            `DELETE FROM medical_reports WHERE id = ? AND user_id = ?`,
            [rawId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Report not found or unauthorized."
            });
        }

        return res.json({
            success: true,
            message: "Report removed successfully."
        });
    } catch (error) {
        console.error("Delete Report Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete report."
        });
    }
};
