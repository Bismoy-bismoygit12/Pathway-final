import pool from "../config/db.js";
import { logAdminActivity } from "../services/adminLogService.js";

// POST /api/appointments/:id/review
// Only the patient of a completed appointment can review it. Sending it again edits the review.
export const saveAppointmentReview = async (req, res) => {
    try {
        const appointmentId = Number(String(req.params.id).replace("apt-", ""));
        if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid appointment ID." });
        }
        const { rating, comment } = req.body;

        const [rows] = await pool.execute(
            `SELECT id, doctor_id, status FROM appointments WHERE id = ? AND patient_id = ? LIMIT 1`,
            [appointmentId, req.user.id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "Appointment not found." });
        }
        if (rows[0].status !== "completed") {
            return res.status(403).json({
                success: false,
                code: "APPOINTMENT_NOT_COMPLETED",
                message: "You can review a doctor after the session is completed."
            });
        }

        // Editing changes the stars and the words only: a review an admin has hidden stays hidden.
        await pool.execute(
            `INSERT INTO doctor_reviews (appointment_id, doctor_id, patient_id, rating, comment)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
            [appointmentId, rows[0].doctor_id, req.user.id, rating, comment || null]
        );

        return res.status(201).json({
            success: true,
            message: "Thank you. Your review was saved.",
            review: { rating, comment: comment || "" }
        });
    } catch (error) {
        console.error("Save Review Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save your review." });
    }
};

// GET /api/doctors/:id/reviews - public, never includes who wrote a review
export const getDoctorReviews = async (req, res) => {
    try {
        const doctorId = Number(req.params.id);
        if (!Number.isInteger(doctorId) || doctorId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid doctor ID." });
        }
        const [[summary]] = await pool.execute(
            `SELECT COUNT(*) AS count, AVG(rating) AS average
             FROM doctor_reviews WHERE doctor_id = ? AND status = 'published'`,
            [doctorId]
        );
        // Only the month is shown, so a review cannot be matched to the day of someone's visit.
        const [rows] = await pool.execute(
            `SELECT id, rating, comment, DATE_FORMAT(created_at, '%Y-%m') AS month
             FROM doctor_reviews
             WHERE doctor_id = ? AND status = 'published'
             ORDER BY created_at DESC, id DESC
             LIMIT 30`,
            [doctorId]
        );
        const count = Number(summary?.count || 0);
        return res.json({
            success: true,
            summary: { count, average: count ? Math.round(Number(summary.average) * 10) / 10 : null },
            reviews: rows.map((r) => ({ id: String(r.id), rating: Number(r.rating), comment: r.comment || "", month: r.month }))
        });
    } catch (error) {
        console.error("Get Doctor Reviews Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load reviews." });
    }
};

// GET /api/admin/reviews - for moderation. The patient is not shown here either.
export const listReviewsAdmin = async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT r.id, r.rating, r.comment, r.status, r.created_at, r.doctor_id, du.full_name AS doctorName
             FROM doctor_reviews r
             JOIN doctor_profiles dp ON r.doctor_id = dp.id
             JOIN users du ON dp.user_id = du.id
             ORDER BY r.created_at DESC, r.id DESC
             LIMIT 300`
        );
        return res.json({
            success: true,
            reviews: rows.map((r) => ({
                id: String(r.id),
                doctorId: String(r.doctor_id),
                doctorName: r.doctorName,
                rating: Number(r.rating),
                comment: r.comment || "",
                status: r.status,
                createdAt: r.created_at
            }))
        });
    } catch (error) {
        console.error("Admin List Reviews Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load reviews." });
    }
};

// PATCH /api/admin/reviews/:id - hide a review from the public page, or show it again
export const updateReviewStatusAdmin = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: "Invalid review id." });
        }
        const { status } = req.body;
        const [result] = await pool.execute(`UPDATE doctor_reviews SET status = ? WHERE id = ?`, [status, id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Review not found." });
        }
        await logAdminActivity({
            category: "doctor_review",
            action: status === "hidden" ? "Hid Patient Review" : "Published Patient Review",
            target: `Review #${id}`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });
        return res.json({ success: true, message: status === "hidden" ? "Review hidden." : "Review published." });
    } catch (error) {
        console.error("Admin Update Review Error:", error);
        return res.status(500).json({ success: false, message: "Failed to update the review." });
    }
};
