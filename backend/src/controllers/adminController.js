import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { logAdminActivity } from "../services/adminLogService.js";
import { readPrivateDocumentStreamInfo } from "../services/storageService.js";
import {
    loadStoredEmailGateway,
    sanitizeEmailGatewayForAdmin,
    saveStoredEmailGateway
} from "../services/emailGatewayStore.js";
import { isEmailProviderConfigured, sendAdminActivationCodeEmail, sendTestEmail } from "../services/emailService.js";
import { issueOtp, OTP_PURPOSES, OTP_TTL_MINUTES } from "../services/otpService.js";
import { isEmailVerificationBypassed } from "../middleware/authMiddleware.js";

const VALID_DAYS = new Set([
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday"
]);

// GET /api/admin/dashboard/summary
export const getDashboardSummary = async (req, res) => {
    try {
        const [[userCounts]] = await pool.query(`
            SELECT
                COUNT(*) AS totalUsers,
                SUM(CASE WHEN role = 'patient' THEN 1 ELSE 0 END) AS totalPatients,
                SUM(CASE WHEN role = 'doctor' THEN 1 ELSE 0 END) AS totalDoctorAccounts,
                SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS newRegistrations7d,
                SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) AS newRegistrations30d
            FROM users
            WHERE role IN ('patient', 'doctor')
        `);

        const [[doctorCounts]] = await pool.query(`
            SELECT
                COUNT(*) AS totalDoctors,
                SUM(CASE WHEN approval_status = 'approved' THEN 1 ELSE 0 END) AS approvedDoctors,
                SUM(CASE WHEN approval_status = 'pending' THEN 1 ELSE 0 END) AS pendingDoctors,
                SUM(CASE WHEN approval_status = 'rejected' THEN 1 ELSE 0 END) AS rejectedDoctors,
                SUM(CASE WHEN approval_status = 'suspended' THEN 1 ELSE 0 END) AS suspendedDoctors
            FROM doctor_profiles dp
            JOIN users u ON dp.user_id = u.id
            WHERE NOT ${ARCHIVED_DOCTOR_SQL}
        `);

        const [[aptCounts]] = await pool.query(`
            SELECT
                COUNT(*) AS totalAppointments,
                SUM(CASE WHEN status IN ('requested', 'pending') THEN 1 ELSE 0 END) AS pendingAppointments,
                SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmedAppointments,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedAppointments,
                SUM(CASE WHEN status IN ('cancelled', 'rejected') THEN 1 ELSE 0 END) AS cancelledAppointments
            FROM appointments
        `);

        const [[paymentStats]] = await pool.query(`
            SELECT
                COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) AS totalRevenueBDT,
                COUNT(CASE WHEN status = 'paid' THEN 1 END) AS paidTransactions
            FROM payments
        `);

        const [recentLogs] = await pool.query(`
            SELECT id, category, action, target, details, actor_name, actor_role, created_at
            FROM admin_activity_logs
            ORDER BY created_at DESC, id DESC
            LIMIT 10
        `);

        return res.json({
            success: true,
            summary: {
                totalUsers: Number(userCounts?.totalUsers || 0),
                totalPatients: Number(userCounts?.totalPatients || 0),
                newRegistrations7d: Number(userCounts?.newRegistrations7d || 0),
                newRegistrations30d: Number(userCounts?.newRegistrations30d || 0),
                totalDoctors: Number(doctorCounts?.totalDoctors || 0),
                approvedDoctors: Number(doctorCounts?.approvedDoctors || 0),
                pendingDoctors: Number(doctorCounts?.pendingDoctors || 0),
                rejectedDoctors: Number(doctorCounts?.rejectedDoctors || 0),
                suspendedDoctors: Number(doctorCounts?.suspendedDoctors || 0),
                totalAppointments: Number(aptCounts?.totalAppointments || 0),
                pendingAppointments: Number(aptCounts?.pendingAppointments || 0),
                confirmedAppointments: Number(aptCounts?.confirmedAppointments || 0),
                completedAppointments: Number(aptCounts?.completedAppointments || 0),
                cancelledAppointments: Number(aptCounts?.cancelledAppointments || 0),
                totalRevenueBDT: Number(paymentStats?.totalRevenueBDT || 0),
                paidTransactions: Number(paymentStats?.paidTransactions || 0)
            },
            recentActivities: recentLogs
        });
    } catch (error) {
        console.error("Admin Dashboard Summary Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to load dashboard metrics."
        });
    }
};

// GET /api/admin/analytics/growth
export const getAnalyticsGrowth = async (req, res) => {
    try {
        const [monthlyUsers] = await pool.query(`
            SELECT
                DATE_FORMAT(created_at, '%Y-%m') AS month,
                SUM(CASE WHEN role = 'patient' THEN 1 ELSE 0 END) AS patients,
                SUM(CASE WHEN role = 'doctor' THEN 1 ELSE 0 END) AS doctors
            FROM users
            WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
              AND role IN ('patient', 'doctor')
            GROUP BY DATE_FORMAT(created_at, '%Y-%m')
            ORDER BY month ASC
        `);

        const [monthlyAppointments] = await pool.query(`
            SELECT
                DATE_FORMAT(created_at, '%Y-%m') AS month,
                COUNT(*) AS appointments,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed
            FROM appointments
            WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
            GROUP BY DATE_FORMAT(created_at, '%Y-%m')
            ORDER BY month ASC
        `);

        const [monthlyRevenue] = await pool.query(`
            SELECT
                DATE_FORMAT(COALESCE(paid_at, created_at), '%Y-%m') AS month,
                COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) AS revenueBDT
            FROM payments
            WHERE COALESCE(paid_at, created_at) >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
            GROUP BY DATE_FORMAT(COALESCE(paid_at, created_at), '%Y-%m')
            ORDER BY month ASC
        `);

        const [appointmentsByStatus] = await pool.query(`
            SELECT status, COUNT(*) AS count
            FROM appointments
            GROUP BY status
        `);

        const [doctorsByStatus] = await pool.query(`
            SELECT approval_status AS status, COUNT(*) AS count
            FROM doctor_profiles dp
            JOIN users u ON dp.user_id = u.id
            WHERE NOT ${ARCHIVED_DOCTOR_SQL}
            GROUP BY approval_status
        `);

        // Merge monthly series cleanly by month key
        const monthMap = new Map();
        const ensureMonth = (m) => {
            if (!monthMap.has(m)) {
                monthMap.set(m, {
                    month: m,
                    patients: 0,
                    doctors: 0,
                    appointments: 0,
                    completedAppointments: 0,
                    revenueBDT: 0
                });
            }
            return monthMap.get(m);
        };

        for (const r of monthlyUsers) {
            const entry = ensureMonth(r.month);
            entry.patients = Number(r.patients || 0);
            entry.doctors = Number(r.doctors || 0);
        }
        for (const r of monthlyAppointments) {
            const entry = ensureMonth(r.month);
            entry.appointments = Number(r.appointments || 0);
            entry.completedAppointments = Number(r.completed || 0);
        }
        for (const r of monthlyRevenue) {
            const entry = ensureMonth(r.month);
            entry.revenueBDT = Number(r.revenueBDT || 0);
        }

        const monthlySeries = Array.from(monthMap.values()).sort((a, b) =>
            a.month.localeCompare(b.month)
        );

        return res.json({
            success: true,
            analytics: {
                monthlySeries,
                appointmentsByStatus: appointmentsByStatus.map((r) => ({
                    status: r.status,
                    count: Number(r.count || 0)
                })),
                doctorsByStatus: doctorsByStatus.map((r) => ({
                    status: r.status,
                    count: Number(r.count || 0)
                }))
            }
        });
    } catch (error) {
        console.error("Analytics Growth Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to load database analytics."
        });
    }
};

// Figures about fewer people than this are held back, so no single patient can be picked out.
const MIN_GROUP_SIZE = 5;

// GET /api/admin/analytics/engagement
// Totals only: how many patients are active, how many come back, and whether screening scores
// move. Nothing here names a patient or shows one person's answers.
export const getAnalyticsEngagement = async (req, res) => {
    try {
        const [[active]] = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM users WHERE role = 'patient') AS totalPatients,
                COUNT(DISTINCT CASE WHEN activity_date = CURDATE() THEN user_id END) AS activeToday,
                COUNT(DISTINCT CASE WHEN activity_date > DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN user_id END) AS active7d,
                COUNT(DISTINCT user_id) AS active30d
            FROM user_activity_days
            WHERE activity_date > DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        `);

        const [dailyRows] = await pool.query(`
            SELECT DATE_FORMAT(activity_date, '%Y-%m-%d') AS day, COUNT(*) AS activeUsers
            FROM user_activity_days
            WHERE activity_date > DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            GROUP BY activity_date
        `);
        const byDay = new Map(dailyRows.map((r) => [r.day, Number(r.activeUsers)]));
        const [[{ today }]] = await pool.query(`SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today`);
        const dailyActive = [];
        for (let i = 29; i >= 0; i--) {
            const d = new Date(`${today}T00:00:00Z`);
            d.setUTCDate(d.getUTCDate() - i);
            const day = d.toISOString().slice(0, 10);
            dailyActive.push({ day, activeUsers: byDay.get(day) || 0 });
        }

        // Of the patients who joined N to N+30 days ago, how many used the app again N or more days after joining.
        const retention = async (days) => {
            const [[row]] = await pool.query(
                `SELECT COUNT(*) AS cohort,
                        COALESCE(SUM(EXISTS (
                            SELECT 1 FROM user_activity_days d
                            WHERE d.user_id = u.id AND d.activity_date >= DATE_ADD(DATE(u.created_at), INTERVAL ? DAY)
                        )), 0) AS retained
                 FROM users u
                 WHERE u.role = 'patient'
                   AND DATE(u.created_at) <= DATE_SUB(CURDATE(), INTERVAL ? DAY)
                   AND DATE(u.created_at) > DATE_SUB(CURDATE(), INTERVAL ? DAY)`,
                [days, days, days + 30]
            );
            const cohort = Number(row.cohort || 0);
            const retained = Number(row.retained || 0);
            return { days, cohort, retained, rate: cohort ? Math.round((retained / cohort) * 1000) / 10 : null };
        };

        const [testedRows] = await pool.query(`
            SELECT instrument, COUNT(DISTINCT user_id) AS usersTested, COUNT(*) AS testsTaken
            FROM user_assessments GROUP BY instrument
        `);
        // First result against latest result, for patients who took the same questionnaire on two different days.
        const [changeRows] = await pool.query(`
            SELECT a.instrument,
                   COUNT(*) AS usersWithFollowUp,
                   AVG(f.score) AS avgFirst,
                   AVG(l.score) AS avgLatest,
                   SUM(l.score < f.score) AS improved
            FROM (
                SELECT user_id, instrument, MIN(taken_on) AS first_on, MAX(taken_on) AS last_on
                FROM user_assessments GROUP BY user_id, instrument
                HAVING MIN(taken_on) < MAX(taken_on)
            ) a
            JOIN user_assessments f ON f.user_id = a.user_id AND f.instrument = a.instrument AND f.taken_on = a.first_on
            JOIN user_assessments l ON l.user_id = a.user_id AND l.instrument = a.instrument AND l.taken_on = a.last_on
            GROUP BY a.instrument
        `);
        const changeBy = new Map(changeRows.map((r) => [r.instrument, r]));
        const testedBy = new Map(testedRows.map((r) => [r.instrument, r]));
        const round1 = (n) => Math.round(Number(n) * 10) / 10;
        const outcomes = ["phq9", "gad7", "audit"].map((instrument) => {
            const tested = testedBy.get(instrument);
            const change = changeBy.get(instrument);
            const followUps = Number(change?.usersWithFollowUp || 0);
            const enough = followUps >= MIN_GROUP_SIZE;
            return {
                instrument,
                usersTested: Number(tested?.usersTested || 0),
                testsTaken: Number(tested?.testsTaken || 0),
                usersWithFollowUp: followUps,
                avgFirst: enough ? round1(change.avgFirst) : null,
                avgLatest: enough ? round1(change.avgLatest) : null,
                improvedPercent: enough ? round1((Number(change.improved) / followUps) * 100) : null
            };
        });

        const [[since]] = await pool.query(
            `SELECT DATE_FORMAT(MIN(activity_date), '%Y-%m-%d') AS firstDay FROM user_activity_days`
        );

        return res.json({
            success: true,
            engagement: {
                totalPatients: Number(active?.totalPatients || 0),
                activeToday: Number(active?.activeToday || 0),
                active7d: Number(active?.active7d || 0),
                active30d: Number(active?.active30d || 0),
                dailyActive,
                retention7: await retention(7),
                retention30: await retention(30),
                outcomes,
                minGroupSize: MIN_GROUP_SIZE,
                trackingSince: since?.firstDay || null
            }
        });
    } catch (error) {
        console.error("Analytics Engagement Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load engagement figures." });
    }
};

// GET /api/admin/users
export const getUsers = async (req, res) => {
    try {
        const search = String(req.query.search || "").trim();
        const status = String(req.query.status || "all").trim();
        const role = String(req.query.role || "patient").trim();

        let query = `
            SELECT u.id, u.full_name, u.email, u.phone, u.city, u.role, u.plan,
                   u.email_verified, u.is_active, u.account_status, u.last_login_at, u.created_at,
                   COUNT(DISTINCT a.id) AS appointmentCount,
                   COUNT(DISTINCT mr.id) AS reportCount
            FROM users u
            LEFT JOIN appointments a ON u.id = a.patient_id
            LEFT JOIN medical_reports mr ON u.id = mr.user_id
            WHERE 1 = 1
        `;
        const params = [];

        if (role !== "all") {
            query += ` AND u.role = ?`;
            params.push(role);
        } else {
            query += ` AND u.role IN ('patient', 'doctor')`;
        }

        if (status !== "all") {
            query += ` AND u.account_status = ?`;
            params.push(status);
        }

        if (search) {
            query += ` AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)`;
            const like = `%${search}%`;
            params.push(like, like, like);
        }

        query += ` GROUP BY u.id ORDER BY u.created_at DESC`;

        const [rows] = await pool.execute(query, params);
        return res.json({
            success: true,
            users: rows.map((r) => ({
                ...r,
                email_verified: Boolean(r.email_verified),
                is_active: Boolean(r.is_active),
                appointmentCount: Number(r.appointmentCount || 0),
                reportCount: Number(r.reportCount || 0)
            }))
        });
    } catch (error) {
        console.error("Admin Get Users Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load users." });
    }
};

// GET /api/admin/users/:id
export const getUserDetail = async (req, res) => {
    try {
        const userId = Number(req.params.id);
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid user ID." });
        }

        const [rows] = await pool.execute(
            `SELECT id, full_name, email, phone, city, role, plan, profile_image,
                    email_verified, email_verified_at, is_active, account_status,
                    last_login_at, created_at
             FROM users
             WHERE id = ? AND role != 'admin'
             LIMIT 1`,
            [userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        const [appointments] = await pool.execute(
            `SELECT a.id, a.scheduled_at, a.consultation_mode, a.status, du.full_name AS doctorName
             FROM appointments a
             JOIN doctor_profiles dp ON a.doctor_id = dp.id
             JOIN users du ON dp.user_id = du.id
             WHERE a.patient_id = ?
             ORDER BY a.scheduled_at DESC
             LIMIT 10`,
            [userId]
        );

        const [[goalStats]] = await pool.execute(
            `SELECT
                COUNT(*) AS totalAssigned,
                SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END) AS completedCount
             FROM user_goals
             WHERE user_id = ?`,
            [userId]
        );

        const [[reportStats]] = await pool.execute(
            `SELECT COUNT(*) AS reportCount FROM medical_reports WHERE user_id = ?`,
            [userId]
        );

        return res.json({
            success: true,
            user: {
                ...rows[0],
                email_verified: Boolean(rows[0].email_verified),
                is_active: Boolean(rows[0].is_active)
            },
            metrics: {
                appointmentsCount: appointments.length,
                goalsAssigned: Number(goalStats?.totalAssigned || 0),
                goalsCompleted: Number(goalStats?.completedCount || 0),
                reportsUploaded: Number(reportStats?.reportCount || 0)
            },
            recentAppointments: appointments
        });
    } catch (error) {
        console.error("Admin Get User Detail Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load user details." });
    }
};

// PATCH /api/admin/users/:id/status
export const updateUserStatus = async (req, res) => {
    try {
        const userId = Number(req.params.id);
        const { account_status } = req.body;
        if (!["active", "paused", "locked", "suspended", "inactive"].includes(account_status)) {
            return res.status(400).json({ success: false, message: "Invalid account status." });
        }

        const isActive = account_status === "active" || account_status === "paused" ? 1 : 0;
        const [result] = await pool.execute(
            `UPDATE users SET account_status = ?, is_active = ? WHERE id = ? AND role != 'admin'`,
            [account_status, isActive, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        await logAdminActivity({
            category: "account_change",
            action: `User status set to ${account_status.toUpperCase()}`,
            target: `User #${userId}`,
            details: `Administrator updated account status to ${account_status}.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.json({
            success: true,
            message: `User account status updated to ${account_status}.`
        });
    } catch (error) {
        console.error("Update User Status Error:", error);
        return res.status(500).json({ success: false, message: "Failed to update user status." });
    }
};

// DELETE /api/admin/users/:id
// Permanently removes a patient/doctor account together with its appointments and payments.
export const deleteUser = async (req, res) => {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ success: false, message: "Invalid user id." });
    }
    if (userId === req.user.id) {
        return res.status(400).json({ success: false, message: "You cannot remove your own account." });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT id, email, full_name, role FROM users WHERE id = ? LIMIT 1 FOR UPDATE`,
            [userId]
        );
        const target = rows[0];
        if (!target || target.role === "admin") {
            await connection.rollback();
            return res.status(404).json({ success: false, message: "User not found." });
        }

        // Appointments (and their payments) do not cascade, so clear them first.
        const [dpRows] = await connection.execute(`SELECT id FROM doctor_profiles WHERE user_id = ?`, [userId]);
        const doctorIds = dpRows.map((r) => r.id);
        const aptWhere = doctorIds.length
            ? `patient_id = ? OR doctor_id IN (${doctorIds.map(() => "?").join(",")})`
            : `patient_id = ?`;
        const aptParams = [userId, ...doctorIds];

        await connection.execute(
            `DELETE FROM payments WHERE appointment_id IN (SELECT id FROM (SELECT id FROM appointments WHERE ${aptWhere}) AS a)`,
            aptParams
        );
        await connection.execute(`DELETE FROM payments WHERE user_id = ?`, [userId]);
        await connection.execute(`DELETE FROM appointments WHERE ${aptWhere}`, aptParams);
        await connection.execute(`DELETE FROM users WHERE id = ? AND role != 'admin'`, [userId]);

        await connection.commit();

        await logAdminActivity({
            category: "account_change",
            action: "Removed User Account",
            target: target.email,
            details: `Permanently removed ${target.full_name} (${target.role}).`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.json({ success: true, message: "User account removed permanently." });
    } catch (error) {
        if (connection) {
            try { await connection.rollback(); } catch { /* ignore */ }
        }
        console.error("Delete User Error:", error);
        return res.status(500).json({ success: false, message: "Failed to remove user." });
    } finally {
        if (connection) connection.release();
    }
};

// A doctor removed by an admin while still having appointments is archived, not deleted:
// the profile is suspended and the user account is set to inactive (see deleteOrArchiveDoctor).
const ARCHIVED_DOCTOR_SQL = `(dp.approval_status = 'suspended' AND u.account_status = 'inactive')`;

// GET /api/admin/doctors
export const getAdminDoctors = async (req, res) => {
    try {
        const status = String(req.query.status || "all").trim();
        const search = String(req.query.search || "").trim();

        let query = `
            SELECT dp.*, u.full_name, u.email, u.phone, u.profile_image,
                   u.email_verified, u.is_active, u.account_status, u.created_at AS user_created_at,
                   GROUP_CONCAT(DISTINCT s.name SEPARATOR ', ') AS specialtiesList,
                   COUNT(DISTINCT dd.id) AS documentCount
            FROM doctor_profiles dp
            JOIN users u ON dp.user_id = u.id
            LEFT JOIN doctor_specialties ds ON dp.id = ds.doctor_id
            LEFT JOIN specialties s ON ds.specialty_id = s.id
            LEFT JOIN doctor_documents dd ON dp.id = dd.doctor_id
            WHERE 1 = 1
        `;
        const params = [];

        if (status === "archived") {
            query += ` AND ${ARCHIVED_DOCTOR_SQL}`;
        } else {
            query += ` AND NOT ${ARCHIVED_DOCTOR_SQL}`;
            if (status !== "all") {
                query += ` AND dp.approval_status = ?`;
                params.push(status);
            }
        }
        if (search) {
            query += ` AND (u.full_name LIKE ? OR u.email LIKE ? OR dp.license_number LIKE ? OR dp.hospital LIKE ?)`;
            const like = `%${search}%`;
            params.push(like, like, like, like);
        }

        query += ` GROUP BY dp.id ORDER BY FIELD(dp.approval_status, 'pending', 'approved', 'suspended', 'rejected'), dp.created_at DESC`;

        const [rows] = await pool.execute(query, params);
        return res.json({
            success: true,
            doctors: rows.map((r) => ({
                ...r,
                email_verified: Boolean(r.email_verified),
                is_active: Boolean(r.is_active),
                consultation_fee: Number(r.consultation_fee || 0),
                experience_years: Number(r.experience_years || 0),
                documentCount: Number(r.documentCount || 0),
                specialties: r.specialtiesList ? r.specialtiesList.split(", ") : []
            }))
        });
    } catch (error) {
        console.error("Admin Get Doctors Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load doctors." });
    }
};

// GET /api/admin/doctors/:id
export const getAdminDoctorDetail = async (req, res) => {
    try {
        const doctorId = Number(req.params.id);
        const [rows] = await pool.execute(
            `SELECT dp.*, u.full_name, u.email, u.phone, u.profile_image,
                    u.email_verified, u.is_active, u.account_status
             FROM doctor_profiles dp
             JOIN users u ON dp.user_id = u.id
             WHERE dp.id = ?
             LIMIT 1`,
            [doctorId]
        );
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "Doctor not found." });
        }

        const [specialties] = await pool.execute(
            `SELECT s.id, s.name
             FROM doctor_specialties ds
             JOIN specialties s ON ds.specialty_id = s.id
             WHERE ds.doctor_id = ?`,
            [doctorId]
        );

        const [documents] = await pool.execute(
            `SELECT id, doctor_id, document_type, title, storage_provider, mime_type, file_size_bytes, uploaded_at
             FROM doctor_documents
             WHERE doctor_id = ?
             ORDER BY uploaded_at DESC`,
            [doctorId]
        );

        const [availability] = await pool.execute(
            `SELECT id, day_of_week, TIME_FORMAT(start_time, '%H:%i') AS start_time,
                    TIME_FORMAT(end_time, '%H:%i') AS end_time,
                    slot_duration_minutes, is_available, consultation_mode
             FROM doctor_availability
             WHERE doctor_id = ?
             ORDER BY FIELD(day_of_week, 'saturday','sunday','monday','tuesday','wednesday','thursday','friday'), start_time`,
            [doctorId]
        );

        return res.json({
            success: true,
            doctor: {
                ...rows[0],
                email_verified: Boolean(rows[0].email_verified),
                is_active: Boolean(rows[0].is_active),
                consultation_fee: Number(rows[0].consultation_fee || 0),
                specialties: specialties.map((s) => s.name)
            },
            documents,
            availability
        });
    } catch (error) {
        console.error("Admin Get Doctor Detail Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load doctor details." });
    }
};

// GET /api/admin/doctors/:doctorId/documents/:docId/file
export const streamDoctorDocument = async (req, res) => {
    try {
        const doctorId = Number(req.params.doctorId);
        const docId = Number(req.params.docId);

        const [rows] = await pool.execute(
            `SELECT id, doctor_id, title, file_url, public_id, storage_provider, mime_type
             FROM doctor_documents
             WHERE id = ? AND doctor_id = ?
             LIMIT 1`,
            [docId, doctorId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "Document not found." });
        }

        const doc = rows[0];
        if (doc.file_url && /^https?:\/\//i.test(doc.file_url)) {
            return res.redirect(doc.file_url);
        }

        const info = await readPrivateDocumentStreamInfo(
            doc.file_url,
            doc.storage_provider === "cloudinary" ? "cloudinary" : "local"
        );
        if (info.type === "redirect") {
            return res.redirect(info.url);
        }
        res.setHeader("Content-Type", doc.mime_type || "application/octet-stream");
        return res.sendFile(info.filePath);
    } catch (error) {
        console.error("Stream Doctor Document Error:", error.message);
        return res.status(404).json({ success: false, message: "Document file unavailable." });
    }
};

// POST /api/admin/doctors - Manually create an authorized doctor account
export const createDoctorByAdmin = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const {
            full_name,
            email,
            phone,
            password,
            license_number,
            qualifications,
            sub_specialization,
            hospital,
            designation,
            city,
            bio,
            languages,
            experience_years = 0,
            consultation_fee = 1500,
            consultation_type = "both",
            gender = null,
            approval_status = "approved",
            specialties = []
        } = req.body;

        if (!full_name || !email || !password || !license_number) {
            return res.status(400).json({
                success: false,
                message: "Full name, email, password, and license number are required."
            });
        }
        if (String(password).length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters."
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const passwordHash = await bcrypt.hash(password, 12);

        await connection.beginTransaction();

        const [userRes] = await connection.execute(
            `INSERT INTO users
             (full_name, email, email_verified, email_verified_at, phone, city, password_hash, role, is_active, account_status)
             VALUES (?, ?, 1, NOW(), ?, ?, ?, 'doctor', 1, 'active')`,
            [full_name.trim(), normalizedEmail, phone?.trim() || null, city?.trim() || "Dhaka", passwordHash]
        );

        const validApproval = ["pending", "approved", "rejected", "suspended"].includes(approval_status)
            ? approval_status
            : "approved";

        const [dpRes] = await connection.execute(
            `INSERT INTO doctor_profiles
             (user_id, license_number, qualifications, sub_specialization, hospital, designation,
              city, bio, languages, experience_years, consultation_fee, consultation_type, gender,
              approval_status, reviewed_by, reviewed_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
            [
                userRes.insertId,
                license_number.trim(),
                qualifications?.trim() || "MBBS",
                sub_specialization?.trim() || null,
                hospital?.trim() || "Pathway Clinic",
                designation?.trim() || "Consultant Psychiatrist",
                city?.trim() || "Dhaka",
                bio?.trim() || null,
                languages?.trim() || "English, Bengali",
                Number(experience_years) || 0,
                Number(consultation_fee) || 1500,
                ["online", "in_person", "both"].includes(consultation_type) ? consultation_type : "both",
                ["male", "female", "other"].includes(gender) ? gender : null,
                validApproval,
                req.user.id
            ]
        );

        for (const sName of Array.isArray(specialties) ? specialties : []) {
            const [sRows] = await connection.execute(`SELECT id FROM specialties WHERE name = ? LIMIT 1`, [
                String(sName).trim()
            ]);
            if (sRows.length > 0) {
                await connection.execute(
                    `INSERT IGNORE INTO doctor_specialties (doctor_id, specialty_id) VALUES (?, ?)`,
                    [dpRes.insertId, sRows[0].id]
                );
            }
        }

        await connection.commit();

        await logAdminActivity({
            category: "doctor_review",
            action: "Admin Created Doctor",
            target: `${full_name.trim()} (${license_number.trim()})`,
            details: `Created doctor account with status ${validApproval}.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.status(201).json({
            success: true,
            message: "Doctor account created successfully.",
            doctorId: dpRes.insertId
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Email, phone, or license number already exists."
            });
        }
        console.error("Create Doctor By Admin Error:", error);
        return res.status(500).json({ success: false, message: "Failed to create doctor." });
    } finally {
        connection.release();
    }
};

// PATCH /api/admin/doctors/:id
export const updateDoctorByAdmin = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const doctorId = Number(req.params.id);
        const {
            full_name,
            phone,
            city,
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

        const [dpRows] = await connection.execute(
            `SELECT id, user_id FROM doctor_profiles WHERE id = ? LIMIT 1`,
            [doctorId]
        );
        if (dpRows.length === 0) {
            return res.status(404).json({ success: false, message: "Doctor profile not found." });
        }
        const userId = dpRows[0].user_id;

        await connection.beginTransaction();

        const userFields = [];
        const userParams = [];
        if (full_name !== undefined) {
            userFields.push("full_name = ?");
            userParams.push(String(full_name).trim());
        }
        if (phone !== undefined) {
            userFields.push("phone = ?");
            userParams.push(phone ? String(phone).trim() : null);
        }
        if (city !== undefined) {
            userFields.push("city = ?");
            userParams.push(city ? String(city).trim() : null);
        }
        if (userFields.length > 0) {
            userParams.push(userId);
            await connection.execute(`UPDATE users SET ${userFields.join(", ")} WHERE id = ?`, userParams);
        }

        const dpFields = [];
        const dpParams = [];
        const allowedDp = {
            license_number,
            qualifications,
            sub_specialization,
            hospital,
            designation,
            city,
            bio,
            languages
        };
        for (const [col, val] of Object.entries(allowedDp)) {
            if (val !== undefined) {
                dpFields.push(`${col} = ?`);
                dpParams.push(val === null ? null : String(val).trim());
            }
        }
        if (experience_years !== undefined) {
            dpFields.push("experience_years = ?");
            dpParams.push(Math.max(0, Number(experience_years) || 0));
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
            for (const sName of specialties) {
                const [sRows] = await connection.execute(`SELECT id FROM specialties WHERE name = ? LIMIT 1`, [
                    String(sName).trim()
                ]);
                if (sRows.length > 0) {
                    await connection.execute(
                        `INSERT IGNORE INTO doctor_specialties (doctor_id, specialty_id) VALUES (?, ?)`,
                        [doctorId, sRows[0].id]
                    );
                }
            }
        }

        await connection.commit();

        await logAdminActivity({
            category: "doctor_review",
            action: "Updated Doctor Profile",
            target: `Doctor Profile #${doctorId}`,
            details: `Administrator updated doctor profile details.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.json({ success: true, message: "Doctor profile updated successfully." });
    } catch (error) {
        await connection.rollback().catch(() => {});
        console.error("Update Doctor By Admin Error:", error);
        return res.status(500).json({ success: false, message: "Failed to update doctor profile." });
    } finally {
        connection.release();
    }
};

// PATCH /api/admin/doctors/:id/review
export const reviewDoctor = async (req, res) => {
    try {
        const doctorId = Number(req.params.id);
        const { approval_status, review_notes = "", correction_notes = null } = req.body;

        if (!["approved", "rejected", "suspended", "pending"].includes(approval_status)) {
            return res.status(400).json({ success: false, message: "Invalid approval status." });
        }

        const [rows] = await pool.execute(
            `SELECT dp.id, dp.user_id, u.full_name, u.email
             FROM doctor_profiles dp
             JOIN users u ON dp.user_id = u.id
             WHERE dp.id = ? LIMIT 1`,
            [doctorId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "Doctor not found." });
        }

        await pool.execute(
            `UPDATE doctor_profiles
             SET approval_status = ?, review_notes = ?, correction_notes = ?, reviewed_by = ?, reviewed_at = NOW()
             WHERE id = ?`,
            [approval_status, review_notes, correction_notes, req.user.id, doctorId]
        );

        // If reactivated/approved, ensure user is active; if suspended, keep user active so they can see notice or block public listing
        if (approval_status === "approved") {
            await pool.execute(`UPDATE users SET is_active = 1, account_status = 'active' WHERE id = ?`, [
                rows[0].user_id
            ]);
        }

        await logAdminActivity({
            category: "doctor_review",
            action: `Doctor status set to ${approval_status.toUpperCase()}`,
            target: `Doctor Profile #${doctorId} (${rows[0].full_name})`,
            details: review_notes || `Status changed to ${approval_status}.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.json({
            success: true,
            message: `Doctor application status updated to ${approval_status}.`
        });
    } catch (error) {
        console.error("Review Doctor Error:", error);
        return res.status(500).json({ success: false, message: "Failed to review doctor." });
    }
};

// DELETE /api/admin/doctors/:id - Archive or delete doctor safely
export const deleteOrArchiveDoctor = async (req, res) => {
    try {
        const doctorId = Number(req.params.id);
        const [dpRows] = await pool.execute(
            `SELECT dp.id, dp.user_id, u.full_name FROM doctor_profiles dp JOIN users u ON dp.user_id = u.id WHERE dp.id = ?`,
            [doctorId]
        );
        if (dpRows.length === 0) {
            return res.status(404).json({ success: false, message: "Doctor not found." });
        }

        const [[aptCount]] = await pool.execute(
            `SELECT COUNT(*) AS cnt FROM appointments WHERE doctor_id = ?`,
            [doctorId]
        );

        if (Number(aptCount.cnt) > 0) {
            // Preserve appointment referential integrity by archiving/suspending
            await pool.execute(
                `UPDATE doctor_profiles SET approval_status = 'suspended', review_notes = 'Archived by administrator' WHERE id = ?`,
                [doctorId]
            );
            await pool.execute(
                `UPDATE users SET is_active = 0, account_status = 'inactive' WHERE id = ?`,
                [dpRows[0].user_id]
            );

            await logAdminActivity({
                category: "doctor_review",
                action: "Archived Doctor Account",
                target: `Doctor Profile #${doctorId} (${dpRows[0].full_name})`,
                details: "Archived due to existing appointment records.",
                actorUserId: req.user.id,
                actorName: req.user.full_name,
                actorRole: req.user.admin_subrole || "admin"
            });

            return res.json({
                success: true,
                archived: true,
                message: "Doctor removed. Their appointment records are kept, and you can restore the doctor from the Archived filter."
            });
        }

        await pool.execute(`DELETE FROM users WHERE id = ?`, [dpRows[0].user_id]);

        await logAdminActivity({
            category: "doctor_review",
            action: "Deleted Doctor Account",
            target: `Doctor Profile #${doctorId} (${dpRows[0].full_name})`,
            details: "Removed doctor account with no existing appointments.",
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.json({
            success: true,
            archived: false,
            message: "Doctor account removed."
        });
    } catch (error) {
        console.error("Delete/Archive Doctor Error:", error);
        return res.status(500).json({ success: false, message: "Failed to remove doctor." });
    }
};

// PUT /api/admin/doctors/:id/availability - Persists doctor availability slots in MySQL
export const updateDoctorAvailability = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const doctorId = Number(req.params.id);
        const { slots } = req.body;

        if (!Array.isArray(slots)) {
            return res.status(400).json({ success: false, message: "slots array is required." });
        }

        const [dpRows] = await connection.execute(`SELECT id FROM doctor_profiles WHERE id = ?`, [doctorId]);
        if (dpRows.length === 0) {
            return res.status(404).json({ success: false, message: "Doctor profile not found." });
        }

        for (const s of slots) {
            if (!VALID_DAYS.has(String(s.day_of_week || "").toLowerCase())) {
                return res.status(400).json({ success: false, message: `Invalid day_of_week: ${s.day_of_week}` });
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
            action: "Updated doctor availability slots in MySQL",
            target: `Doctor Profile #${doctorId}`,
            details: `Saved ${slots.length} weekly availability schedule entries.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.json({
            success: true,
            message: "Doctor availability schedule persisted successfully."
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        console.error("Update Doctor Availability Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save doctor availability." });
    } finally {
        connection.release();
    }
};

// GET /api/admin/appointments
export const getAdminAppointments = async (req, res) => {
    try {
        const status = String(req.query.status || "all").trim();
        let query = `
            SELECT a.id, a.patient_id, a.doctor_id, a.scheduled_at, a.duration_minutes,
                   a.consultation_mode, a.concerns, a.status, a.created_at,
                   pu.full_name AS patientName, pu.email AS patientEmail,
                   du.full_name AS doctorName, dp.hospital AS doctorHospital,
                   p.amount AS feeBDT, p.payment_method, p.status AS paymentStatus
            FROM appointments a
            JOIN users pu ON a.patient_id = pu.id
            JOIN doctor_profiles dp ON a.doctor_id = dp.id
            JOIN users du ON dp.user_id = du.id
            LEFT JOIN payments p ON p.id = (
                SELECT p2.id FROM payments p2 WHERE p2.appointment_id = a.id
                ORDER BY FIELD(p2.status, 'paid', 'pending', 'refunded', 'failed'), p2.id DESC LIMIT 1
             )
            WHERE 1 = 1
        `;
        const params = [];
        if (status !== "all") {
            query += ` AND a.status = ?`;
            params.push(status);
        }
        query += ` ORDER BY a.scheduled_at DESC`;

        const [rows] = await pool.execute(query, params);
        return res.json({
            success: true,
            appointments: rows.map((r) => ({
                ...r,
                feeBDT: Number(r.feeBDT || 0)
            }))
        });
    } catch (error) {
        console.error("Admin Get Appointments Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load appointments." });
    }
};

// PATCH /api/admin/appointments/:id/status
export const updateAdminAppointmentStatus = async (req, res) => {
    try {
        const aptId = Number(req.params.id);
        const { status } = req.body;
        if (!["requested", "pending", "confirmed", "completed", "cancelled", "rejected"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid appointment status." });
        }

        const [result] = await pool.execute(`UPDATE appointments SET status = ? WHERE id = ?`, [
            status,
            aptId
        ]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Appointment not found." });
        }

        await logAdminActivity({
            category: "appointment",
            action: `Appointment status updated to ${status}`,
            target: `Appointment #${aptId}`,
            details: `Administrator updated appointment status to ${status}.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "admin"
        });

        return res.json({ success: true, message: `Appointment updated to ${status}.` });
    } catch (error) {
        console.error("Admin Update Appointment Error:", error);
        return res.status(500).json({ success: false, message: "Failed to update appointment." });
    }
};

// GET /api/admin/admins
export const getAdmins = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT id, full_name, email, admin_subrole, is_active, account_status, email_verified, last_login_at, created_at
            FROM users
            WHERE role = 'admin'
            ORDER BY FIELD(admin_subrole, 'super_admin', 'admin', 'doctor_manager', 'content_manager'), id ASC
        `);
        return res.json({
            success: true,
            admins: rows.map((r) => ({ ...r, is_active: Boolean(r.is_active), email_verified: Boolean(r.email_verified) }))
        });
    } catch (error) {
        console.error("Get Admins Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load administrators." });
    }
};

async function emailAdminActivationCode(conn, { adminId, email, fullName, adminSubrole, invitedBy }) {
    const code = await issueOtp(conn, adminId, OTP_PURPOSES.ADMIN_ACTIVATION);
    return sendAdminActivationCodeEmail({
        to: email,
        fullName,
        code,
        adminRole: adminSubrole,
        invitedBy: invitedBy || "Super Admin",
        expiresInMinutes: OTP_TTL_MINUTES
    });
}

async function mailFailureReason(mailResult) {
    return (await isEmailProviderConfigured())
        ? mailResult.error || "email provider rejected the request"
        : "Email Gateway is not configured in Admin Settings";
}

// POST /api/admin/admins (Super Admin only)
// The new admin starts unverified: a 6-digit code goes to their email, and they must
// enter it (with their password) at the Admin Portal before they can use the account.
export const createAdmin = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const { full_name, email, password, admin_subrole = "admin" } = req.body;
        if (!full_name || !email || !password || String(password).length < 8) {
            return res.status(400).json({
                success: false,
                message: "Full name, email, and password (min 8 chars) are required."
            });
        }
        if (!["admin", "content_manager", "doctor_manager"].includes(admin_subrole)) {
            return res.status(400).json({
                success: false,
                message: "New admin role must be admin, content_manager, or doctor_manager."
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const passwordHash = await bcrypt.hash(password, 12);
        const bypassVerification = isEmailVerificationBypassed();

        await connection.beginTransaction();
        const [result] = await connection.execute(
            `INSERT INTO users
             (full_name, email, email_verified, email_verified_at, password_hash, role, admin_subrole, is_active, account_status)
             VALUES (?, ?, ?, ${bypassVerification ? "NOW()" : "NULL"}, ?, 'admin', ?, 1, 'active')`,
            [full_name.trim(), normalizedEmail, bypassVerification ? 1 : 0, passwordHash, admin_subrole]
        );

        let mailResult = { sent: false };
        if (!bypassVerification) {
            const code = await issueOtp(connection, result.insertId, OTP_PURPOSES.ADMIN_ACTIVATION);
            await connection.commit();
            mailResult = await sendAdminActivationCodeEmail({
                to: normalizedEmail,
                fullName: full_name.trim(),
                code,
                adminRole: admin_subrole,
                invitedBy: req.user.full_name || "Super Admin",
                expiresInMinutes: OTP_TTL_MINUTES
            });
        } else {
            await connection.commit();
        }

        await logAdminActivity({
            category: "admin_action",
            action: "Created Admin Account",
            target: normalizedEmail,
            details: bypassVerification
                ? `Granted ${admin_subrole} role (email verification bypassed in development mode).`
                : `Granted ${admin_subrole} role; verification code email ${mailResult.sent ? "sent" : "not sent"}.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "super_admin"
        });

        let message = "Administrator account created.";
        if (!bypassVerification) {
            message = mailResult.sent
                ? `Administrator account created. A 6-digit verification code was sent to ${normalizedEmail}. The new admin must enter it at the Admin Portal sign in.`
                : `Administrator account created, but the verification code email could not be sent (${await mailFailureReason(mailResult)}). Use "Resend code" once email is working.`;
        }

        return res.status(201).json({
            success: true,
            message,
            adminId: result.insertId,
            requiresEmailVerification: !bypassVerification,
            emailSent: bypassVerification ? false : mailResult.sent
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ success: false, message: "Email is already in use." });
        }
        console.error("Create Admin Error:", error);
        return res.status(500).json({ success: false, message: "Failed to create admin." });
    } finally {
        connection.release();
    }
};

// POST /api/admin/admins/:id/resend-code (Super Admin only)
export const resendAdminVerificationCode = async (req, res) => {
    try {
        const targetId = Number(req.params.id);
        if (!Number.isInteger(targetId) || targetId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid admin id." });
        }
        const [rows] = await pool.execute(
            `SELECT id, full_name, email, admin_subrole, email_verified, is_active
             FROM users WHERE id = ? AND role = 'admin' LIMIT 1`,
            [targetId]
        );
        const target = rows[0];
        if (!target) {
            return res.status(404).json({ success: false, message: "Admin not found." });
        }
        if (target.email_verified) {
            return res.status(400).json({ success: false, message: "This admin has already verified their email." });
        }

        const mailResult = await emailAdminActivationCode(pool, {
            adminId: target.id,
            email: target.email,
            fullName: target.full_name,
            adminSubrole: target.admin_subrole || "admin",
            invitedBy: req.user.full_name
        });
        if (!mailResult.sent) {
            return res.status(502).json({
                success: false,
                message: `Verification code email could not be sent (${await mailFailureReason(mailResult)}).`
            });
        }

        await logAdminActivity({
            category: "admin_action",
            action: "Resent Admin Verification Code",
            target: target.email,
            details: `New verification code emailed to ${target.full_name}.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "super_admin"
        });

        return res.json({ success: true, message: `A new verification code was sent to ${target.email}.` });
    } catch (error) {
        console.error("Resend Admin Code Error:", error);
        return res.status(500).json({ success: false, message: "Failed to resend verification code." });
    }
};

// PATCH /api/admin/admins/:id/status (Super Admin only)
export const updateAdminStatus = async (req, res) => {
    try {
        const targetId = Number(req.params.id);
        const { is_active } = req.body;
        if (targetId === req.user.id) {
            return res.status(400).json({ success: false, message: "You cannot disable your own Super Admin account." });
        }

        const activeFlag = is_active ? 1 : 0;
        const accountStatus = is_active ? "active" : "inactive";

        const [result] = await pool.execute(
            `UPDATE users SET is_active = ?, account_status = ? WHERE id = ? AND role = 'admin' AND admin_subrole != 'super_admin'`,
            [activeFlag, accountStatus, targetId]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Target admin not found or cannot be modified." });
        }

        await logAdminActivity({
            category: "admin_action",
            action: is_active ? "Activated Admin Account" : "Deactivated Admin Account",
            target: `Admin #${targetId}`,
            details: `Account set to ${accountStatus}.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "super_admin"
        });

        return res.json({ success: true, message: `Admin status updated to ${accountStatus}.` });
    } catch (error) {
        console.error("Update Admin Status Error:", error);
        return res.status(500).json({ success: false, message: "Failed to update admin status." });
    }
};

// DELETE /api/admin/admins/:id (Super Admin only)
// Permanently removes a delegated admin account. Super Admin accounts and the
// caller's own account can never be removed here.
export const deleteAdmin = async (req, res) => {
    try {
        const targetId = Number(req.params.id);
        if (!Number.isInteger(targetId) || targetId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid admin id." });
        }
        if (targetId === req.user.id) {
            return res.status(400).json({ success: false, message: "You cannot remove your own account." });
        }

        const [rows] = await pool.execute(
            `SELECT id, email, full_name, admin_subrole FROM users WHERE id = ? AND role = 'admin' LIMIT 1`,
            [targetId]
        );
        const target = rows[0];
        if (!target) {
            return res.status(404).json({ success: false, message: "Admin not found." });
        }
        if (target.admin_subrole === "super_admin") {
            return res.status(403).json({ success: false, message: "Super Admin accounts cannot be removed." });
        }

        const [result] = await pool.execute(
            `DELETE FROM users WHERE id = ? AND role = 'admin' AND (admin_subrole IS NULL OR admin_subrole <> 'super_admin')`,
            [targetId]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Admin not found or cannot be removed." });
        }

        await logAdminActivity({
            category: "admin_action",
            action: "Removed Admin Account",
            target: target.email,
            details: `Removed ${target.full_name} (${target.admin_subrole}).`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "super_admin"
        });

        return res.json({ success: true, message: "Administrator removed." });
    } catch (error) {
        if (error.code === "ER_ROW_IS_REFERENCED_2" || error.code === "ER_ROW_IS_REFERENCED") {
            return res.status(409).json({
                success: false,
                message: "This admin is linked to other records and cannot be removed. Disable the account instead."
            });
        }
        console.error("Delete Admin Error:", error);
        return res.status(500).json({ success: false, message: "Failed to remove admin." });
    }
};

// GET /api/admin/logs
export const getActivityLogs = async (req, res) => {
    try {
        const category = String(req.query.category || "all").trim();
        const search = String(req.query.search || "").trim();
        const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 50));

        let query = `
            SELECT id, category, action, target, details, actor_user_id, actor_name, actor_role, created_at
            FROM admin_activity_logs
            WHERE 1 = 1
        `;
        const params = [];
        if (category !== "all") {
            query += ` AND category = ?`;
            params.push(category);
        }
        if (search) {
            query += ` AND (action LIKE ? OR target LIKE ? OR actor_name LIKE ? OR details LIKE ?)`;
            const like = `%${search}%`;
            params.push(like, like, like, like);
        }

        query += ` ORDER BY created_at DESC, id DESC LIMIT ${limit}`;
        const [rows] = await pool.execute(query, params);
        return res.json({ success: true, logs: rows });
    } catch (error) {
        console.error("Get Activity Logs Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load activity logs." });
    }
};

// GET /api/admin/settings
export const getPlatformSettings = async (req, res) => {
    try {
        const [rows] = await pool.execute(
            `SELECT setting_key, setting_value, updated_by, updated_at FROM platform_settings WHERE setting_key = 'general_config' LIMIT 1`
        );
        const raw = rows[0]?.setting_value || {};
        const settings = typeof raw === "string" ? JSON.parse(raw) : raw;
        return res.json({
            success: true,
            settings,
            updatedBy: rows[0]?.updated_by || null,
            updatedAt: rows[0]?.updated_at || null
        });
    } catch (error) {
        console.error("Get Platform Settings Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load settings." });
    }
};

// PUT /api/admin/settings - Strictly validated individual setting fields
export const updatePlatformSettings = async (req, res) => {
    try {
        const body = req.body || {};

        const [rows] = await pool.execute(
            `SELECT setting_value FROM platform_settings WHERE setting_key = 'general_config' LIMIT 1`
        );
        const existingRaw = rows[0]?.setting_value || {};
        const current = typeof existingRaw === "string" ? JSON.parse(existingRaw) : existingRaw;

        const validated = { ...current };

        if (body.siteName !== undefined) {
            const val = String(body.siteName).trim();
            if (!val || val.length > 100) {
                return res.status(400).json({ success: false, message: "Invalid siteName." });
            }
            validated.siteName = val;
        }
        if (body.supportEmail !== undefined) {
            const val = String(body.supportEmail).trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
                return res.status(400).json({ success: false, message: "Invalid supportEmail." });
            }
            validated.supportEmail = val;
        }
        if (body.emergencyPhone !== undefined) {
            const val = String(body.emergencyPhone).trim();
            if (!val || val.length > 40) {
                return res.status(400).json({ success: false, message: "Invalid emergencyPhone." });
            }
            validated.emergencyPhone = val;
        }
        if (body.defaultLanguage !== undefined) {
            if (!["en", "bn"].includes(body.defaultLanguage)) {
                return res.status(400).json({ success: false, message: "defaultLanguage must be 'en' or 'bn'." });
            }
            validated.defaultLanguage = body.defaultLanguage;
        }

        const boolFields = [
            "maintenanceMode",
            "allowNewPatientRegistrations",
            "allowDoctorApplications",
            "requireEmailVerification",
            "notifyOnDoctorApplication",
            "notifyOnContentPublish",
            "notifyOnFlaggedReport"
        ];
        for (const field of boolFields) {
            if (body[field] !== undefined) {
                if (typeof body[field] !== "boolean") {
                    return res.status(400).json({ success: false, message: `${field} must be a boolean.` });
                }
                validated[field] = body[field];
            }
        }

        await pool.execute(
            `INSERT INTO platform_settings (setting_key, setting_value, updated_by)
             VALUES ('general_config', ?, ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
            [JSON.stringify(validated), req.user.full_name]
        );

        await logAdminActivity({
            category: "admin_action",
            action: "Updated Platform Settings",
            target: "general_config",
            details: "Validated platform configuration saved.",
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "super_admin"
        });

        return res.json({
            success: true,
            message: "Platform settings updated successfully.",
            settings: validated
        });
    } catch (error) {
        console.error("Update Platform Settings Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save settings." });
    }
};

// GET /api/admin/settings/email-gateway
export const getEmailGatewayConfig = async (req, res) => {
    try {
        const stored = await loadStoredEmailGateway();
        return res.json({
            success: true,
            gateway: sanitizeEmailGatewayForAdmin(stored)
        });
    } catch (error) {
        console.error("Get Email Gateway Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load email gateway config." });
    }
};

// PUT /api/admin/settings/email-gateway
export const updateEmailGatewayConfig = async (req, res) => {
    try {
        const result = await saveStoredEmailGateway(req.body || {}, req.user.full_name);
        if (result.error) {
            return res.status(result.status || 400).json({
                success: false,
                message: result.error
            });
        }

        const sanitized = sanitizeEmailGatewayForAdmin(result.stored);

        await logAdminActivity({
            category: "admin_action",
            action: "Updated Email Gateway",
            target: "email_gateway",
            details: `Email gateway provider set to '${sanitized.provider}'.`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "super_admin"
        });

        return res.json({
            success: true,
            message: "Email gateway settings saved securely.",
            gateway: sanitized
        });
    } catch (error) {
        console.error("Update Email Gateway Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save email gateway settings." });
    }
};

// POST /api/admin/settings/email-gateway/test
export const testEmailGatewayConfig = async (req, res) => {
    try {
        const to = String(req.body?.to || req.user?.email || "").trim().toLowerCase();
        if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid recipient email address for testing."
            });
        }

        const result = await sendTestEmail({
            to,
            requestedBy: req.user?.full_name || "Super Admin"
        });

        await logAdminActivity({
            category: "admin_action",
            action: "Tested Email Gateway",
            target: to,
            details: result.sent
                ? `Test email succeeded via '${result.provider}'.`
                : `Test email failed via '${result.provider}': ${result.error || "unknown error"}`,
            actorUserId: req.user.id,
            actorName: req.user.full_name,
            actorRole: req.user.admin_subrole || "super_admin"
        });

        if (!result.sent) {
            return res.status(502).json({
                success: false,
                provider: result.provider,
                message: result.error || "Test email delivery failed."
            });
        }

        return res.json({
            success: true,
            provider: result.provider,
            message: `Test email delivered successfully to ${to} via '${result.provider}'.`
        });
    } catch (error) {
        console.error("Test Email Gateway Error:", error);
        return res.status(500).json({ success: false, message: "Failed to run email test." });
    }
};
