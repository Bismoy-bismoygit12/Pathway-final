import pool from "../config/db.js";

// GET /api/progress - Real database-driven progress & mood check-ins for patient
export const getMyProgress = async (req, res) => {
    try {
        const userId = req.user.id;

        const [goalRows] = await pool.execute(
            `SELECT assigned_date,
                    SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END) AS completedCount,
                    COUNT(*) AS totalCount
             FROM user_goals
             WHERE user_id = ? AND assigned_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
             GROUP BY assigned_date
             ORDER BY assigned_date ASC`,
            [userId]
        );

        const [checkins] = await pool.execute(
            `SELECT id, mood, craving_level, triggers_json, notes, created_at
             FROM mood_checkins
             WHERE user_id = ?
             ORDER BY created_at DESC
             LIMIT 30`,
            [userId]
        );

        const [[totals]] = await pool.execute(
            `SELECT
                COUNT(DISTINCT CASE WHEN is_completed = 1 THEN assigned_date END) AS activeDays,
                COALESCE(SUM(CASE WHEN ug.is_completed = 1 THEN gt.points ELSE 0 END), 0) AS totalPoints,
                SUM(CASE WHEN ug.is_completed = 1 THEN 1 ELSE 0 END) AS totalCompletedGoals
             FROM user_goals ug
             JOIN goal_templates gt ON ug.goal_template_id = gt.id
             WHERE ug.user_id = ?`,
            [userId]
        );

        return res.json({
            success: true,
            summary: {
                activeDays: Number(totals?.activeDays || 0),
                totalPoints: Number(totals?.totalPoints || 0),
                totalCompletedGoals: Number(totals?.totalCompletedGoals || 0),
                totalCheckins: checkins.length
            },
            dailyGoalHistory: goalRows.map((r) => ({
                date: new Date(r.assigned_date).toISOString().split("T")[0],
                completedCount: Number(r.completedCount || 0),
                totalCount: Number(r.totalCount || 0)
            })),
            checkins: checkins.map((c) => ({
                id: c.id,
                mood: c.mood,
                cravingLevel: Number(c.craving_level || 0),
                triggers:
                    typeof c.triggers_json === "string"
                        ? JSON.parse(c.triggers_json || "[]")
                        : c.triggers_json || [],
                notes: c.notes || "",
                createdAt: c.created_at
            }))
        });
    } catch (error) {
        console.error("Get Progress Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to load progress records."
        });
    }
};

// POST /api/progress/checkins - Save a real mood & craving check-in
export const createCheckin = async (req, res) => {
    try {
        const userId = req.user.id;
        const { mood = "neutral", cravingLevel = 0, triggers = [], notes = "" } = req.body;

        if (!["peaceful", "good", "neutral", "struggling", "heavy"].includes(mood)) {
            return res.status(400).json({ success: false, message: "Invalid mood value." });
        }

        const level = Math.min(10, Math.max(0, Number(cravingLevel) || 0));
        const safeTriggers = Array.isArray(triggers)
            ? triggers.slice(0, 10).map((t) => String(t).slice(0, 60))
            : [];

        const [result] = await pool.execute(
            `INSERT INTO mood_checkins (user_id, mood, craving_level, triggers_json, notes)
             VALUES (?, ?, ?, ?, ?)`,
            [userId, mood, level, JSON.stringify(safeTriggers), String(notes || "").slice(0, 1000)]
        );

        return res.status(201).json({
            success: true,
            message: "Check-in saved.",
            checkin: {
                id: result.insertId,
                mood,
                cravingLevel: level,
                triggers: safeTriggers,
                notes: String(notes || "").slice(0, 1000),
                createdAt: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error("Create Check-in Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to save check-in."
        });
    }
};
