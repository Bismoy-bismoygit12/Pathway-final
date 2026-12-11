import { AccessToken } from "livekit-server-sdk";
import pool from "../config/db.js";

const BLOCKED_STATUSES = new Set(["cancelled", "rejected", "completed"]);

function getLiveKitConfig() {
    const url = process.env.LIVEKIT_URL;
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    if (!url || !apiKey || !apiSecret) return null;
    return { url, apiKey, apiSecret };
}

function parseAppointmentId(raw) {
    const id = Number(String(raw ?? "").replace(/^apt-/, ""));
    return Number.isInteger(id) && id > 0 ? id : null;
}

// POST /api/video/token  { appointmentId }
// Issues a LiveKit access token for the appointment's own room.
// Only the appointment's patient and its doctor can join.
export const createVideoToken = async (req, res) => {
    try {
        const config = getLiveKitConfig();
        if (!config) {
            return res.status(503).json({
                success: false,
                code: "VIDEO_NOT_CONFIGURED",
                message: "Video calls are not configured on the server yet."
            });
        }

        const appointmentId = parseAppointmentId(req.body?.appointmentId);
        if (!appointmentId) {
            return res.status(400).json({ success: false, message: "A valid appointment ID is required." });
        }

        const [rows] = await pool.execute(
            `SELECT a.id, a.patient_id, a.status, a.consultation_mode, dp.user_id AS doctor_user_id
             FROM appointments a
             JOIN doctor_profiles dp ON a.doctor_id = dp.id
             WHERE a.id = ?`,
            [appointmentId]
        );
        const apt = rows[0];

        const userId = Number(req.user.id);
        const isPatient = apt && req.user.role === "patient" && Number(apt.patient_id) === userId;
        const isDoctor = apt && req.user.role === "doctor" && Number(apt.doctor_user_id) === userId;

        // Same response for "not found" and "not yours" so IDs can't be probed.
        if (!apt || (!isPatient && !isDoctor)) {
            return res.status(404).json({ success: false, message: "Appointment not found." });
        }

        if (apt.consultation_mode !== "online") {
            return res.status(400).json({
                success: false,
                message: "This is an in-person visit, so it has no video call."
            });
        }

        if (BLOCKED_STATUSES.has(apt.status)) {
            return res.status(409).json({
                success: false,
                message: `This appointment is ${apt.status}, so the video call is closed.`
            });
        }

        const role = isDoctor ? "doctor" : "patient";
        const roomName = `pathway-apt-${apt.id}`;
        const at = new AccessToken(config.apiKey, config.apiSecret, {
            identity: `${role}-${userId}`,
            name: req.user.full_name || (isDoctor ? "Doctor" : "Patient"),
            metadata: JSON.stringify({ role, appointmentId: apt.id }),
            ttl: "2h"
        });
        at.addGrant({
            room: roomName,
            roomJoin: true,
            canPublish: true,
            canSubscribe: true,
            canPublishData: true
        });

        return res.json({
            success: true,
            token: await at.toJwt(),
            url: config.url,
            roomName,
            role
        });
    } catch (error) {
        console.error("Video token error:", error.message);
        return res.status(500).json({ success: false, message: "Could not start the video call." });
    }
};
