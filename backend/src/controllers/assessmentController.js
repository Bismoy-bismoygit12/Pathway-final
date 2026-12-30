import pool from "../config/db.js";

// Highest possible total for each screening questionnaire.
export const ASSESSMENT_MAX_SCORE = { phq9: 27, gad7: 21, audit: 40 };

const mapResult = (row) => ({
    id: String(row.id),
    instrument: row.instrument,
    score: Number(row.score),
    takenOn: row.takenOn
});

// GET /api/assessments - the signed-in patient's own results, oldest first
export const getMyAssessments = async (req, res) => {
    try {
        const [rows] = await pool.execute(
            `SELECT id, instrument, score, DATE_FORMAT(taken_on, '%Y-%m-%d') AS takenOn
             FROM user_assessments WHERE user_id = ? ORDER BY taken_on ASC, id ASC`,
            [req.user.id]
        );
        res.set("Cache-Control", "no-store");
        return res.json({ success: true, results: rows.map(mapResult) });
    } catch (error) {
        console.error("Get Assessments Error:", error);
        return res.status(500).json({ success: false, message: "Failed to load your results." });
    }
};

// POST /api/assessments - save one total score. The individual answers are never sent here.
export const saveAssessment = async (req, res) => {
    try {
        const { instrument, score, takenOn } = req.body;
        if (score > ASSESSMENT_MAX_SCORE[instrument]) {
            return res.status(400).json({ success: false, message: "Score is out of range for this questionnaire." });
        }

        // The patient's own calendar day, as long as it is not in the future or older than a year.
        const now = Date.now();
        const day = takenOn ? Date.parse(`${takenOn}T00:00:00Z`) : NaN;
        const usable = Number.isFinite(day) && day <= now + 36 * 3600 * 1000 && day >= now - 366 * 24 * 3600 * 1000;
        const date = usable ? takenOn : new Date(now).toISOString().slice(0, 10);

        // Taking the same questionnaire again on one day replaces that day's result.
        await pool.execute(
            `INSERT INTO user_assessments (user_id, instrument, score, taken_on) VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE score = VALUES(score)`,
            [req.user.id, instrument, score, date]
        );
        const [rows] = await pool.execute(
            `SELECT id, instrument, score, DATE_FORMAT(taken_on, '%Y-%m-%d') AS takenOn
             FROM user_assessments WHERE user_id = ? AND instrument = ? AND taken_on = ?`,
            [req.user.id, instrument, date]
        );
        return res.status(201).json({ success: true, result: mapResult(rows[0]) });
    } catch (error) {
        console.error("Save Assessment Error:", error);
        return res.status(500).json({ success: false, message: "Failed to save your result." });
    }
};

// DELETE /api/assessments - removes all of the patient's own results
export const deleteMyAssessments = async (req, res) => {
    try {
        await pool.execute(`DELETE FROM user_assessments WHERE user_id = ?`, [req.user.id]);
        return res.json({ success: true, message: "Your results were deleted." });
    } catch (error) {
        console.error("Delete Assessments Error:", error);
        return res.status(500).json({ success: false, message: "Failed to delete your results." });
    }
};
