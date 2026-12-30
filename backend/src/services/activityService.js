import pool from "../config/db.js";

// Remembers which patients were already counted today, so each one costs a single write per day.
let seenDay = "";
const seenUsers = new Set();

/**
 * Notes that a patient used the app today. Only the day is kept, never what they did.
 * Never throws and never delays the request.
 */
export function recordActiveDay(userId) {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== seenDay) {
        seenDay = today;
        seenUsers.clear();
    }
    if (seenUsers.has(userId)) return;
    seenUsers.add(userId);
    pool.execute(`INSERT IGNORE INTO user_activity_days (user_id, activity_date) VALUES (?, CURDATE())`, [userId]).catch(
        (error) => {
            seenUsers.delete(userId);
            console.error("Record Active Day Error:", error.message);
        }
    );
}
