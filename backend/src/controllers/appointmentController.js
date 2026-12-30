import pool from "../config/db.js";
import { closeVideoRoom } from "../services/videoRoomService.js";

function formatDateTime(dt) {
    const d = new Date(dt);
    const dateStr = d.toISOString().split("T")[0];
    let hours = d.getHours();
    const minutes = d.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    const timeStr = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${ampm}`;
    return { date: dateStr, time: timeStr };
}

// POST /api/appointments - Book a visit (patient only)
export const createAppointment = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const patientId = req.user.id;
        const {
            doctorId,
            date,
            time,
            mode = "online",
            concerns = "",
            consentToShareData = 0,
            paymentMethod = "bkash"
        } = req.body;

        if (!doctorId || !date || !time) {
            return res.status(400).json({
                success: false,
                message: "Doctor, date, and time are required to book an appointment."
            });
        }

        // Verify doctor profile exists and is approved
        const [docRows] = await connection.execute(
            `SELECT dp.id, u.full_name, u.profile_image, dp.hospital, dp.designation, dp.consultation_fee, dp.approval_status
             FROM doctor_profiles dp
             JOIN users u ON dp.user_id = u.id
             WHERE dp.id = ? AND u.is_active = TRUE AND dp.approval_status = 'approved'`,
            [doctorId]
        );

        if (docRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Selected doctor is not available."
            });
        }

        const timeMatch = String(time).trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
        if (!timeMatch || !/^\d{4}-\d{2}-\d{2}$/.test(String(date).trim())) {
            return res.status(400).json({
                success: false,
                message: "Invalid date or time format."
            });
        }

        let h = parseInt(timeMatch[1], 10);
        const minutes = timeMatch[2];
        const modifier = timeMatch[3]?.toUpperCase();
        if (modifier === "PM" && h < 12) h += 12;
        if (modifier === "AM" && h === 12) h = 0;
        const scheduledAt = `${date.trim()} ${String(h).padStart(2, "0")}:${minutes}:00`;

        await connection.beginTransaction();

        const [existing] = await connection.execute(
            `SELECT id FROM appointments
             WHERE doctor_id = ? AND scheduled_at = ? AND status IN ('requested', 'pending', 'confirmed')`,
            [doctorId, scheduledAt]
        );

        if (existing.length > 0) {
            await connection.rollback();
            return res.status(409).json({
                success: false,
                message: "This appointment slot has already been booked. Please choose another time."
            });
        }

        const [aptResult] = await connection.execute(
            `INSERT INTO appointments
             (patient_id, doctor_id, scheduled_at, duration_minutes, consultation_mode, concerns, consent_to_share_data, status)
             VALUES (?, ?, ?, 30, ?, ?, ?, 'requested')`,
            [
                patientId,
                doctorId,
                scheduledAt,
                mode === "in_person" ? "in_person" : "online",
                String(concerns || "").trim(),
                consentToShareData ? 1 : 0
            ]
        );

        const appointmentId = aptResult.insertId;
        const finalFee = Number(docRows[0].consultation_fee) || 1500;
        // No payment row is created here. The patient pays afterwards from the payment page
        // (manual TrxID verified by admin, or bKash API), so a booking is never marked "paid" by itself.
        const validPayMethod = ["bkash", "nagad", "card", "cash", "other"].includes(paymentMethod)
            ? paymentMethod
            : "bkash";
        const payStatus = "unpaid";

        await connection.execute(
            `INSERT INTO notifications (user_id, title, message, notification_type, is_read)
             VALUES (?, 'Appointment Requested', ?, 'visits', 0)`,
            [
                patientId,
                `Your appointment request with ${docRows[0].full_name} for ${date} at ${time} has been submitted.`
            ]
        );

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: "Appointment booked successfully.",
            appointment: {
                id: `apt-${appointmentId}`,
                numericId: appointmentId,
                userId: String(patientId),
                doctorId: String(doctorId),
                doctorName: docRows[0].full_name,
                doctorNameBn: docRows[0].full_name,
                doctorTitle: docRows[0].designation || "Consultant Psychiatrist",
                doctorHospital: docRows[0].hospital || "Pathway Clinic",
                doctorPhoto: docRows[0].profile_image || "",
                date,
                time,
                mode,
                status: "requested",
                feeBDT: finalFee,
                paymentMethod: validPayMethod,
                paymentStatus: payStatus,
                reason: concerns,
                concernsList: concerns ? [concerns] : [],
                sharedData: {
                    profile: Boolean(consentToShareData),
                    goals: Boolean(consentToShareData),
                    moods: Boolean(consentToShareData),
                    healthBasics: false,
                    reports: Boolean(consentToShareData)
                },
                createdAt: new Date().toISOString()
            }
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        console.error("Create Appointment Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to book appointment."
        });
    } finally {
        connection.release();
    }
};

// GET /api/appointments/my
export const getMyAppointments = async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        let query = "";
        let params = [];

        if (userRole === "doctor") {
            query = `
                SELECT
                    a.id, a.patient_id, a.doctor_id, a.scheduled_at, a.duration_minutes,
                    a.consultation_mode, a.concerns, a.doctor_note, a.consent_to_share_data, a.status, a.created_at,
                    pu.full_name AS patientName, pu.email AS patientEmail, pu.phone AS patientPhone,
                    du.full_name AS doctorName, du.profile_image AS doctorPhoto,
                    dp.hospital AS doctorHospital, dp.designation AS doctorTitle,
                    COALESCE(p.amount, dp.consultation_fee) AS feeBDT, p.payment_method, p.status AS paymentStatus
                FROM appointments a
                JOIN doctor_profiles dp ON a.doctor_id = dp.id
                JOIN users du ON dp.user_id = du.id
                JOIN users pu ON a.patient_id = pu.id
                LEFT JOIN payments p ON p.id = (
                    SELECT p2.id FROM payments p2
                    WHERE p2.appointment_id = a.id
                    ORDER BY FIELD(p2.status, 'paid', 'pending', 'refunded', 'failed'), p2.id DESC
                    LIMIT 1
                )
                WHERE dp.user_id = ?
                ORDER BY a.scheduled_at DESC
            `;
            params = [userId];
        } else {
            query = `
                SELECT
                    a.id, a.patient_id, a.doctor_id, a.scheduled_at, a.duration_minutes,
                    a.consultation_mode, a.concerns, a.doctor_note, a.consent_to_share_data, a.status, a.created_at,
                    du.full_name AS doctorName, du.profile_image AS doctorPhoto,
                    dp.hospital AS doctorHospital, dp.designation AS doctorTitle,
                    COALESCE(p.amount, dp.consultation_fee) AS feeBDT, p.payment_method, p.status AS paymentStatus,
                    rv.rating AS reviewRating, rv.comment AS reviewComment
                FROM appointments a
                JOIN doctor_profiles dp ON a.doctor_id = dp.id
                JOIN users du ON dp.user_id = du.id
                LEFT JOIN doctor_reviews rv ON rv.appointment_id = a.id
                LEFT JOIN payments p ON p.id = (
                    SELECT p2.id FROM payments p2
                    WHERE p2.appointment_id = a.id
                    ORDER BY FIELD(p2.status, 'paid', 'pending', 'refunded', 'failed'), p2.id DESC
                    LIMIT 1
                )
                WHERE a.patient_id = ?
                ORDER BY a.scheduled_at DESC
            `;
            params = [userId];
        }

        const [rows] = await pool.execute(query, params);

        const appointments = rows.map((r) => {
            const dt = formatDateTime(r.scheduled_at);
            return {
                id: `apt-${r.id}`,
                numericId: r.id,
                userId: String(r.patient_id),
                patientName: r.patientName || null,
                doctorId: String(r.doctor_id),
                doctorName: r.doctorName,
                doctorNameBn: r.doctorName,
                doctorTitle: r.doctorTitle || "Consultant Psychiatrist",
                doctorHospital: r.doctorHospital || "Pathway Clinic",
                doctorPhoto: r.doctorPhoto || "",
                date: dt.date,
                time: dt.time,
                mode: r.consultation_mode,
                status: r.status,
                feeBDT: Number(r.feeBDT) || 0,
                paymentMethod: r.payment_method || "bkash",
                paymentStatus: r.paymentStatus || "unpaid",
                reason: r.concerns || "",
                doctorNote: r.doctor_note || null,
                // The patient's own review. Never sent to the doctor's list.
                rating: r.reviewRating ? Number(r.reviewRating) : undefined,
                feedback: r.reviewComment || undefined,
                concernsList: r.concerns ? [r.concerns] : [],
                sharedData: {
                    profile: Boolean(r.consent_to_share_data),
                    goals: Boolean(r.consent_to_share_data),
                    moods: Boolean(r.consent_to_share_data),
                    healthBasics: false,
                    reports: Boolean(r.consent_to_share_data)
                },
                createdAt: r.created_at
            };
        });

        return res.json({
            success: true,
            appointments
        });
    } catch (error) {
        console.error("Get My Appointments Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve appointments."
        });
    }
};

// PATCH /api/appointments/:id/status
export const updateAppointmentStatus = async (req, res) => {
    try {
        const rawId = Number(String(req.params.id).replace("apt-", ""));
        const { status, reason } = req.body;

        if (!Number.isInteger(rawId) || rawId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid appointment ID." });
        }

        if (!["requested", "pending", "confirmed", "cancelled", "completed", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment status."
            });
        }

        // Patients can only cancel their own appointments; doctors/admins can confirm/complete/reject
        if (req.user.role === "patient" && status !== "cancelled") {
            return res.status(403).json({
                success: false,
                message: "Patients can only cancel their appointments."
            });
        }

        const [result] = await pool.execute(
            `UPDATE appointments
             SET status = ?, cancelled_reason = COALESCE(?, cancelled_reason)
             WHERE id = ? AND (patient_id = ? OR doctor_id IN (SELECT id FROM doctor_profiles WHERE user_id = ?))`,
            [status, reason ? String(reason).trim() : null, rawId, req.user.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found or unauthorized."
            });
        }

        if (["cancelled", "completed", "rejected"].includes(status)) {
            closeVideoRoom(rawId);
        }
        return res.json({
            success: true,
            message: `Appointment status updated to ${status}.`
        });
    } catch (error) {
        console.error("Update Appointment Status Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update appointment status."
        });
    }
};
