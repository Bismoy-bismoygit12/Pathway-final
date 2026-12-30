import pool from "../config/db.js";
import { closeVideoRoom } from "../services/videoRoomService.js";
import { sendEventSms } from "../services/smsService.js";

async function notifyAppointmentConfirmedSms(appointmentId) {
    const [rows] = await pool.execute(
        `SELECT u.phone, a.scheduled_at, du.full_name AS doctorName
         FROM appointments a
         JOIN users u ON a.patient_id = u.id
         JOIN doctor_profiles dp ON a.doctor_id = dp.id
         JOIN users du ON dp.user_id = du.id
         WHERE a.id = ? LIMIT 1`,
        [appointmentId]
    );
    if (!rows[0]?.phone) return;
    const when = new Date(rows[0].scheduled_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });
    await sendEventSms(
        "appointmentConfirmed",
        rows[0].phone,
        `Pathway: your appointment with ${rows[0].doctorName} on ${when} is confirmed.`
    );
}
import { isEmailVerificationBypassed } from "../middleware/authMiddleware.js";
import { readPrivateDocumentStreamInfo, storePrivateDocument, storePublicMedia } from "../services/storageService.js";
import { logAdminActivity } from "../services/adminLogService.js";

const VALID_DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function mapDoctorRow(row, availRows = []) {
    const specialtiesArray = row.specialtiesList
        ? row.specialtiesList.split(", ")
        : ["General Psychiatry"];
    const languagesArray = row.languages
        ? row.languages.split(",").map((l) => l.trim()).filter(Boolean)
        : ["Bangla", "English"];

    const modes =
        row.consultation_type === "online"
            ? ["online"]
            : row.consultation_type === "in_person"
            ? ["in_person"]
            : ["online", "in_person"];

    let nextFreeSlot = "Available by schedule";
    if (availRows.length > 0) {
        const first = availRows[0];
        nextFreeSlot = `${first.day_of_week.charAt(0).toUpperCase() + first.day_of_week.slice(1)}, ${first.start_time.slice(0, 5)}`;
    }

    return {
        id: String(row.id),
        userId: row.user_id,
        name: row.name,
        nameBn: row.name,
        title: row.designation || "Consultant Psychiatrist",
        titleBn: row.designation || "কনসালটেন্ট সাইকিয়াট্রিস্ট",
        qualifications: row.qualifications || "MBBS, FCPS (Psychiatry)",
        subSpecialization: row.sub_specialization || null,
        experienceYears: Number(row.experienceYears) || 0,
        photo:
            row.photo ||
            "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=300&h=300&fit=crop&crop=face",
        gender: row.gender || "male",
        languages: languagesArray,
        languagesBn: languagesArray,
        specialties: specialtiesArray,
        specialtiesBn: specialtiesArray,
        feeBDT: Number(row.feeBDT) || 1500,
        hospital: row.hospital || "Pathway Verified Center",
        hospitalBn: row.hospital || "পাথওয়ে অনুমোদিত কেন্দ্র",
        clinicAddress: row.address || row.city || "Dhaka",
        clinicAddressBn: row.address || row.city || "ঢাকা",
        city: row.city || "Dhaka",
        cityBn: row.city || "ঢাকা",
        consultationModes: modes,
        nextFreeSlot,
        nextFreeSlotBn: nextFreeSlot,
        about: row.bio || "Compassionate and experienced mental health specialist.",
        aboutBn: row.bio || "সহানুভূতিশীল ও অভিজ্ঞ মানসিক স্বাস্থ্য বিশেষজ্ঞ।",
        // Only doctors an admin has checked and approved are ever listed publicly.
        verified: row.approval_status === "approved",
        verifiedAt: row.reviewed_at || null,
        licenseNumber: row.license_number || null,
        reviewCount: Number(row.reviewCount) || 0,
        ratingAverage: Number(row.reviewCount) > 0 ? Math.round(Number(row.ratingAverage) * 10) / 10 : null
    };
}

// GET /api/doctors - Public approved doctors listing
export const getDoctors = async (req, res) => {
    try {
        const { search, specialty, sortBy } = req.query;

        let query = `
            SELECT
                dp.id, dp.user_id, u.full_name AS name, u.profile_image AS photo,
                dp.license_number, dp.qualifications, dp.sub_specialization,
                dp.hospital, dp.designation, dp.city, dp.address, dp.languages,
                dp.bio, dp.experience_years AS experienceYears,
                dp.consultation_fee AS feeBDT, dp.consultation_type, dp.gender,
                dp.approval_status, dp.created_at, dp.reviewed_at,
                (SELECT COUNT(*) FROM doctor_reviews r WHERE r.doctor_id = dp.id AND r.status = 'published') AS reviewCount,
                (SELECT AVG(r.rating) FROM doctor_reviews r WHERE r.doctor_id = dp.id AND r.status = 'published') AS ratingAverage,
                GROUP_CONCAT(DISTINCT s.name SEPARATOR ', ') AS specialtiesList
            FROM doctor_profiles dp
            JOIN users u ON dp.user_id = u.id
            LEFT JOIN doctor_specialties ds ON dp.id = ds.doctor_id
            LEFT JOIN specialties s ON ds.specialty_id = s.id
            WHERE u.is_active = TRUE AND (u.email_verified = 1 OR ?) AND dp.approval_status = 'approved'
        `;

        const params = [isEmailVerificationBypassed() ? 1 : 0];

        if (search && search.trim()) {
            query += ` AND (u.full_name LIKE ? OR dp.bio LIKE ? OR dp.hospital LIKE ? OR s.name LIKE ?)`;
            const searchParam = `%${search.trim()}%`;
            params.push(searchParam, searchParam, searchParam, searchParam);
        }

        query += ` GROUP BY dp.id`;

        if (specialty && specialty !== "all") {
            query += ` HAVING specialtiesList LIKE ?`;
            params.push(`%${specialty.trim()}%`);
        }

        if (sortBy === "lowestFee") {
            query += ` ORDER BY dp.consultation_fee ASC`;
        } else if (sortBy === "experience") {
            query += ` ORDER BY dp.experience_years DESC`;
        } else {
            query += ` ORDER BY dp.id ASC`;
        }

        const [rows] = await pool.execute(query, params);
        const [allAvail] = await pool.query(
            `SELECT doctor_id, day_of_week, TIME_FORMAT(start_time, '%H:%i') AS start_time
             FROM doctor_availability WHERE is_available = 1`
        );

        const availByDoc = new Map();
        for (const a of allAvail) {
            if (!availByDoc.has(a.doctor_id)) availByDoc.set(a.doctor_id, []);
            availByDoc.get(a.doctor_id).push(a);
        }

        const doctors = rows.map((row) => mapDoctorRow(row, availByDoc.get(row.id) || []));

        return res.json({
            success: true,
            count: doctors.length,
            doctors
        });
    } catch (error) {
        console.error("Get Doctors Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve doctors list."
        });
    }
};

// GET /api/doctors/:id - Single approved doctor details
export const getDoctorById = async (req, res) => {
    try {
        const { id } = req.params;

        const [rows] = await pool.execute(
            `SELECT
                dp.id, dp.user_id, u.full_name AS name, u.profile_image AS photo,
                dp.license_number, dp.qualifications, dp.sub_specialization,
                dp.hospital, dp.designation, dp.city, dp.address, dp.languages,
                dp.bio, dp.experience_years AS experienceYears,
                dp.consultation_fee AS feeBDT, dp.consultation_type, dp.gender,
                dp.approval_status, dp.reviewed_at,
                (SELECT COUNT(*) FROM doctor_reviews r WHERE r.doctor_id = dp.id AND r.status = 'published') AS reviewCount,
                (SELECT AVG(r.rating) FROM doctor_reviews r WHERE r.doctor_id = dp.id AND r.status = 'published') AS ratingAverage,
                GROUP_CONCAT(DISTINCT s.name SEPARATOR ', ') AS specialtiesList
            FROM doctor_profiles dp
            JOIN users u ON dp.user_id = u.id
            LEFT JOIN doctor_specialties ds ON dp.id = ds.doctor_id
            LEFT JOIN specialties s ON ds.specialty_id = s.id
            WHERE dp.id = ? AND u.is_active = TRUE AND (u.email_verified = 1 OR ?) AND dp.approval_status = 'approved'
            GROUP BY dp.id`,
            [id, isEmailVerificationBypassed() ? 1 : 0]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found."
            });
        }

        const [availRows] = await pool.execute(
            `SELECT day_of_week, TIME_FORMAT(start_time, '%H:%i') AS start_time,
                    TIME_FORMAT(end_time, '%H:%i') AS end_time, slot_duration_minutes, consultation_mode
             FROM doctor_availability
             WHERE doctor_id = ? AND is_available = 1`,
            [id]
        );

        return res.json({
            success: true,
            doctor: mapDoctorRow(rows[0], availRows),
            availability: availRows
        });
    } catch (error) {
        console.error("Get Doctor By ID Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve doctor details."
        });
    }
};

function formatTime24to12(hhmm) {
    const [hStr, mStr] = hhmm.split(":");
    let h = parseInt(hStr, 10);
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${String(h).padStart(2, "0")}:${mStr} ${ampm}`;
}

// GET /api/doctors/:id/slots - Available appointment slots built from doctor_availability & appointments
export const getDoctorSlots = async (req, res) => {
    try {
        const { id } = req.params;

        const [availRows] = await pool.execute(
            `SELECT day_of_week, TIME_FORMAT(start_time, '%H:%i') AS start_time,
                    TIME_FORMAT(end_time, '%H:%i') AS end_time,
                    slot_duration_minutes, consultation_mode
             FROM doctor_availability
             WHERE doctor_id = ? AND is_available = 1`,
            [id]
        );

        const [booked] = await pool.execute(
            `SELECT DATE_FORMAT(scheduled_at, '%Y-%m-%d %H:%i') AS slot_key
             FROM appointments
             WHERE doctor_id = ? AND scheduled_at >= NOW() AND status IN ('requested', 'pending', 'confirmed')`,
            [id]
        );

        const bookedKeys = new Set(booked.map((b) => b.slot_key));
        const slots = [];
        const today = new Date();

        for (let dayOffset = 1; dayOffset <= 7; dayOffset++) {
            const d = new Date(today);
            d.setDate(today.getDate() + dayOffset);
            const dateStr = d.toISOString().split("T")[0];
            const dayName = VALID_DAYS[d.getDay()];

            const dayRules = availRows.filter((a) => a.day_of_week === dayName);
            if (dayRules.length > 0) {
                for (const rule of dayRules) {
                    const [sh, sm] = rule.start_time.split(":").map(Number);
                    const [eh, em] = rule.end_time.split(":").map(Number);
                    let curMins = sh * 60 + sm;
                    const endMins = eh * 60 + em;
                    const step = Math.max(15, Number(rule.slot_duration_minutes) || 30);

                    while (curMins + step <= endMins) {
                        const hh = String(Math.floor(curMins / 60)).padStart(2, "0");
                        const mm = String(curMins % 60).padStart(2, "0");
                        const hhmm = `${hh}:${mm}`;
                        const slotKey = `${dateStr} ${hhmm}`;
                        slots.push({
                            doctorId: String(id),
                            date: dateStr,
                            time: formatTime24to12(hhmm),
                            mode: rule.consultation_mode === "in_person" ? "in_person" : "online",
                            isBooked: bookedKeys.has(slotKey)
                        });
                        curMins += step;
                    }
                }
            } else if (availRows.length === 0) {
                // Fallback only if doctor hasn't configured weekly slots yet
                for (const hhmm of ["10:00", "16:30", "19:00"]) {
                    const slotKey = `${dateStr} ${hhmm}`;
                    slots.push({
                        doctorId: String(id),
                        date: dateStr,
                        time: formatTime24to12(hhmm),
                        mode: "online",
                        isBooked: bookedKeys.has(slotKey)
                    });
                }
            }
        }

        return res.json({
            success: true,
            slots
        });
    } catch (error) {
        console.error("Get Doctor Slots Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve doctor schedule."
        });
    }
};

// GET /api/doctors/specialties
export const getSpecialties = async (req, res) => {
    try {
        const [rows] = await pool.execute(`SELECT id, name, description FROM specialties ORDER BY name ASC`);
        return res.json({ success: true, specialties: rows });
    } catch (error) {
        console.error("Get Specialties Error:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve specialties." });
    }
};

// ============================================================================
// AUTHENTICATED DOCTOR PORTAL (/api/doctor/me/...)
// ============================================================================

// GET /api/doctor/me/profile
export const getMyDoctorProfile = async (req, res) => {
    try {
        const [rows] = await pool.execute(
            `SELECT dp.*, u.full_name, u.email, u.phone, u.profile_image, u.email_verified, u.account_status
             FROM doctor_profiles dp
             JOIN users u ON dp.user_id = u.id
             WHERE dp.user_id = ?
             LIMIT 1`,
            [req.user.id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "Doctor profile not found." });
        }

        const profile = rows[0];
        const [docs] = await pool.execute(
            `SELECT id, document_type, title, mime_type, file_size_bytes, uploaded_at
             FROM doctor_documents
             WHERE doctor_id = ?
             ORDER BY uploaded_at DESC`,
            [profile.id]
        );
        const [availability] = await pool.execute(
            `SELECT id, day_of_week, TIME_FORMAT(start_time, '%H:%i') AS start_time,
                    TIME_FORMAT(end_time, '%H:%i') AS end_time,
                    slot_duration_minutes, is_available, consultation_mode
             FROM doctor_availability
             WHERE doctor_id = ?`,
            [profile.id]
        );
        const [specialties] = await pool.execute(
            `SELECT s.name FROM doctor_specialties ds
             JOIN specialties s ON s.id = ds.specialty_id
             WHERE ds.doctor_id = ?
             ORDER BY s.name ASC`,
            [profile.id]
        );

        return res.json({
            success: true,
            profile: {
                ...profile,
                specialties: specialties.map((s) => s.name),
                consultation_fee: Number(profile.consultation_fee || 0),
                email_verified: Boolean(profile.email_verified)
            },
            documents: docs,
            availability
        });
    } catch (error) {
        console.error("Get My Doctor Profile Error:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve doctor profile." });
    }
};

// PATCH /api/doctor/me/profile
export const updateMyDoctorProfile = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const {
            full_name,
            phone,
            city,
            hospital,
            designation,
            sub_specialization,
            bio,
            languages,
            experience_years,
            consultation_fee,
            consultation_type,
            specialties,
            address
        } = req.body;

        const [dpRows] = await connection.execute(
            `SELECT id FROM doctor_profiles WHERE user_id = ? LIMIT 1`,
            [req.user.id]
        );
        if (dpRows.length === 0) {
            return res.status(404).json({ success: false, message: "Doctor profile not found." });
        }
        const doctorId = dpRows[0].id;

        await connection.beginTransaction();

        if (full_name !== undefined || phone !== undefined || city !== undefined) {
            const uFields = [];
            const uParams = [];
            if (full_name !== undefined) {
                uFields.push("full_name = ?");
                uParams.push(String(full_name).trim());
            }
            if (phone !== undefined) {
                uFields.push("phone = ?");
                uParams.push(phone ? String(phone).trim() : null);
            }
            if (city !== undefined) {
                uFields.push("city = ?");
                uParams.push(city ? String(city).trim() : null);
            }
            if (uFields.length > 0) {
                uParams.push(req.user.id);
                await connection.execute(`UPDATE users SET ${uFields.join(", ")} WHERE id = ?`, uParams);
            }
        }

        const dpFields = [];
        const dpParams = [];
        for (const [k, v] of Object.entries({ hospital, designation, sub_specialization, bio, languages, city, address })) {
            if (v !== undefined) {
                dpFields.push(`${k} = ?`);
                dpParams.push(v === null ? null : String(v).trim());
            }
        }
        if (experience_years !== undefined) {
            dpFields.push("experience_years = ?");
            dpParams.push(Math.floor(experience_years));
        }
        if (consultation_fee !== undefined) {
            dpFields.push("consultation_fee = ?");
            dpParams.push(Math.max(0, Number(consultation_fee) || 0));
        }
        if (consultation_type !== undefined && ["online", "in_person", "both"].includes(consultation_type)) {
            dpFields.push("consultation_type = ?");
            dpParams.push(consultation_type);
        }

        if (dpFields.length > 0) {
            dpParams.push(doctorId);
            await connection.execute(`UPDATE doctor_profiles SET ${dpFields.join(", ")} WHERE id = ?`, dpParams);
        }

        if (Array.isArray(specialties)) {
            await connection.execute(`DELETE FROM doctor_specialties WHERE doctor_id = ?`, [doctorId]);
            for (const name of specialties) {
                await connection.execute(
                    `INSERT IGNORE INTO doctor_specialties (doctor_id, specialty_id)
                     SELECT ?, id FROM specialties WHERE name = ?`,
                    [doctorId, String(name).trim()]
                );
            }
        }

        await connection.commit();
        return res.json({ success: true, message: "Professional profile updated." });
    } catch (error) {
        await connection.rollback().catch(() => {});
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Phone number is already registered to another account."
            });
        }
        console.error("Update My Doctor Profile Error:", error);
        return res.status(500).json({ success: false, message: "Failed to update profile." });
    } finally {
        connection.release();
    }
};

// POST /api/doctor/me/photo
export const uploadMyDoctorPhoto = async (req, res) => {
    try {
        if (!req.file?.size) {
            return res.status(400).json({ success: false, message: "Photo file is required." });
        }
        const stored = await storePublicMedia(req.file);
        await pool.execute(`UPDATE users SET profile_image = ? WHERE id = ?`, [stored.url, req.user.id]);
        return res.json({ success: true, message: "Profile photo updated.", profile_image: stored.url });
    } catch (error) {
        console.error("Upload Doctor Photo Error:", error);
        return res.status(500).json({ success: false, message: "Failed to upload profile photo." });
    }
};

// PUT /api/doctor/me/availability
export const updateMyAvailability = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const { slots } = req.body;
        if (!Array.isArray(slots)) {
            return res.status(400).json({ success: false, message: "slots array is required." });
        }

        const [dpRows] = await connection.execute(`SELECT id FROM doctor_profiles WHERE user_id = ? LIMIT 1`, [
            req.user.id
        ]);
        if (dpRows.length === 0) {
            return res.status(404).json({ success: false, message: "Doctor profile not found." });
        }
        const doctorId = dpRows[0].id;

        for (const s of slots) {
            if (!VALID_DAYS.includes(String(s.day_of_week || "").toLowerCase())) {
                return res.status(400).json({ success: false, message: `Invalid day: ${s.day_of_week}` });
            }
            if (!/^\d{2}:\d{2}(:\d{2})?$/.test(String(s.start_time || "")) || !/^\d{2}:\d{2}(:\d{2})?$/.test(String(s.end_time || ""))) {
                return res.status(400).json({ success: false, message: "Times must be in HH:MM format." });
            }
        }

        await connection.beginTransaction();
        await connection.execute(`DELETE FROM doctor_availability WHERE doctor_id = ?`, [doctorId]);
        for (const s of slots) {
            const start = s.start_time.length === 5 ? `${s.start_time}:00` : s.start_time;
            const end = s.end_time.length === 5 ? `${s.end_time}:00` : s.end_time;
            const duration = Math.min(120, Math.max(10, Number(s.slot_duration_minutes) || 30));
            const mode = ["online", "in_person", "both"].includes(s.consultation_mode)
                ? s.consultation_mode
                : "both";
            const isAvail = s.is_available === false || s.is_available === 0 ? 0 : 1;

            await connection.execute(
                `INSERT INTO doctor_availability
                 (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, is_available, consultation_mode)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [doctorId, String(s.day_of_week).toLowerCase(), start, end, duration, isAvail, mode]
            );
        }
        await connection.commit();

        await logAdminActivity({
            category: "doctor_review",
            action: "Doctor Updated Own Availability",
            target: `Doctor Profile #${doctorId}`,
            details: `Saved ${slots.length} availability slots.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: "doctor"
        });

        return res.json({ success: true, message: "Availability schedule saved." });
    } catch (error) {
        await connection.rollback().catch(() => {});
        console.error("Update My Availability Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save availability." });
    } finally {
        connection.release();
    }
};

// POST /api/doctor/me/documents
export const uploadMyDoctorDocument = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "Document file is required." });
        }
        const [dpRows] = await pool.execute(`SELECT id FROM doctor_profiles WHERE user_id = ? LIMIT 1`, [
            req.user.id
        ]);
        if (dpRows.length === 0) {
            return res.status(404).json({ success: false, message: "Doctor profile not found." });
        }
        const doctorId = dpRows[0].id;
        const docType = ["registration_certificate", "qualification_degree", "experience_letter", "other"].includes(
            req.body?.document_type
        )
            ? req.body.document_type
            : "other";
        const title = String(req.body?.title || req.file.originalname || "Credential Document").trim();

        const stored = await storePrivateDocument(req.file, `doctor_${doctorId}`);
        const [result] = await pool.execute(
            `INSERT INTO doctor_documents
             (doctor_id, document_type, title, file_url, public_id, storage_provider, mime_type, file_size_bytes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                doctorId,
                docType,
                title,
                stored.storagePath,
                stored.publicId,
                stored.storageProvider === "cloudinary" ? "cloudinary" : "local_asset",
                req.file.mimetype,
                req.file.size || 0
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Credential document uploaded privately.",
            documentId: result.insertId
        });
    } catch (error) {
        console.error("Upload Doctor Document Error:", error);
        return res.status(500).json({ success: false, message: "Failed to upload credential." });
    }
};

// GET /api/doctor/me/appointments (Approved doctors only)
export const getDoctorAssignedAppointments = async (req, res) => {
    try {
        const [rows] = await pool.execute(
            `SELECT a.id, a.patient_id, a.scheduled_at, a.duration_minutes, a.consultation_mode,
                    a.concerns, a.doctor_note, a.consent_to_share_data, a.status, a.created_at,
                    pu.full_name AS patientName, pu.city AS patientCity,
                    p.amount AS feeBDT, p.payment_method, p.status AS paymentStatus
             FROM appointments a
             JOIN users pu ON a.patient_id = pu.id
             LEFT JOIN payments p ON p.id = (
                SELECT p2.id FROM payments p2 WHERE p2.appointment_id = a.id
                ORDER BY FIELD(p2.status, 'paid', 'pending', 'refunded', 'failed'), p2.id DESC LIMIT 1
             )
             WHERE a.doctor_id = ?
             ORDER BY a.scheduled_at DESC`,
            [req.doctorProfileId]
        );

        return res.json({
            success: true,
            appointments: rows.map((r) => ({
                ...r,
                consent_to_share_data: Boolean(r.consent_to_share_data),
                feeBDT: Number(r.feeBDT || 0)
            }))
        });
    } catch (error) {
        console.error("Get Doctor Appointments Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load appointments." });
    }
};

// PATCH /api/doctor/me/appointments/:id/status
export const updateDoctorAppointmentStatus = async (req, res) => {
    try {
        const aptId = Number(req.params.id);
        const { status, doctor_note } = req.body;
        if (!["confirmed", "completed", "cancelled", "rejected"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid status." });
        }

        const [result] = await pool.execute(
            `UPDATE appointments
             SET status = ?, doctor_note = COALESCE(?, doctor_note)
             WHERE id = ? AND doctor_id = ?`,
            [status, doctor_note !== undefined ? String(doctor_note) : null, aptId, req.doctorProfileId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Appointment not found or unauthorized." });
        }

        if (status === "confirmed") {
            notifyAppointmentConfirmedSms(aptId).catch(() => {});
        } else {
            closeVideoRoom(aptId);
        }
        return res.json({ success: true, message: `Appointment marked as ${status}.` });
    } catch (error) {
        console.error("Doctor Update Appointment Error:", error);
        return res.status(500).json({ success: false, message: "Failed to update appointment." });
    }
};

// GET /api/doctor/me/patients/:patientId - Authorized patient record & shared reports ONLY
export const getAuthorizedPatientDetail = async (req, res) => {
    try {
        const patientId = Number(req.params.patientId);
        const doctorId = req.doctorProfileId;

        // Verify patient has an appointment with this doctor
        const [apts] = await pool.execute(
            `SELECT id, scheduled_at, status, consultation_mode, concerns, consent_to_share_data
             FROM appointments
             WHERE doctor_id = ? AND patient_id = ? AND status NOT IN ('rejected', 'cancelled')
             ORDER BY scheduled_at DESC`,
            [doctorId, patientId]
        );

        if (apts.length === 0) {
            return res.status(403).json({
                success: false,
                message: "You are only authorized to view profiles of patients with active or completed appointments with you."
            });
        }

        const [patientRows] = await pool.execute(
            `SELECT id, full_name, city, created_at FROM users WHERE id = ? AND role = 'patient' LIMIT 1`,
            [patientId]
        );
        if (patientRows.length === 0) {
            return res.status(404).json({ success: false, message: "Patient not found." });
        }

        // Only return reports explicitly shared with this doctor
        const [sharedReports] = await pool.execute(
            `SELECT mr.id, mr.report_title, mr.report_type, mr.file_name, mr.mime_type, mr.file_size_bytes, mr.uploaded_at
             FROM medical_reports mr
             JOIN report_doctor_shares rds ON mr.id = rds.report_id
             WHERE mr.user_id = ? AND rds.doctor_id = ?
             ORDER BY mr.uploaded_at DESC`,
            [patientId, doctorId]
        );

        // Return mood/goal progress only if patient consented on at least one appointment
        const hasConsent = apts.some((a) => Boolean(a.consent_to_share_data));
        let progressSummary = null;
        if (hasConsent) {
            const [[goalStats]] = await pool.execute(
                `SELECT COUNT(*) AS assigned, SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END) AS completed
                 FROM user_goals WHERE user_id = ?`,
                [patientId]
            );
            const [recentCheckins] = await pool.execute(
                `SELECT mood, craving_level, created_at FROM mood_checkins WHERE user_id = ? ORDER BY created_at DESC LIMIT 7`,
                [patientId]
            );
            progressSummary = {
                goalsAssigned: Number(goalStats?.assigned || 0),
                goalsCompleted: Number(goalStats?.completed || 0),
                recentCheckins
            };
        }

        return res.json({
            success: true,
            patient: patientRows[0],
            appointments: apts,
            sharedReports,
            progressSummary
        });
    } catch (error) {
        console.error("Get Authorized Patient Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load patient record." });
    }
};

// GET /api/doctor/me/reports/:reportId/file - Securely stream patient report only if explicitly shared
export const streamSharedPatientReport = async (req, res) => {
    try {
        const reportId = Number(req.params.reportId);
        const doctorId = req.doctorProfileId;

        const [rows] = await pool.execute(
            `SELECT mr.id, mr.storage_path, mr.storage_provider, mr.mime_type, mr.file_name
             FROM medical_reports mr
             JOIN report_doctor_shares rds ON mr.id = rds.report_id
             WHERE mr.id = ? AND rds.doctor_id = ?
             LIMIT 1`,
            [reportId, doctorId]
        );

        if (rows.length === 0) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this medical report."
            });
        }

        const report = rows[0];
        const info = await readPrivateDocumentStreamInfo(report.storage_path, report.storage_provider || "local");
        if (info.type === "redirect") {
            return res.redirect(info.url);
        }
        res.setHeader("Content-Type", report.mime_type || "application/octet-stream");
        return res.sendFile(info.filePath);
    } catch (error) {
        console.error("Stream Shared Report Error:", error.message);
        return res.status(404).json({ success: false, message: "Report file unavailable." });
    }
};
