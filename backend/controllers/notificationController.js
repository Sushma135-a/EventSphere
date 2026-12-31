const pool = require("../config/db");

// GET ORGANISER NOTIFICATIONS
const getNotifications = async (req, res) => {
    try {
        const organiserId = req.user.id;

        const result = await pool.query(
            `SELECT *
             FROM notifications
             WHERE organiser_id = $1
             ORDER BY created_at DESC`,
            [organiserId]
        );

        res.status(200).json({
            notifications: result.rows
        });

    } catch (error) {
        console.error("Notification error:", error.message);

        res.status(500).json({
            message: "Unable to fetch notifications"
        });
    }
};

// MARK NOTIFICATION AS READ
const markNotificationRead = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `UPDATE notifications
             SET is_read = TRUE
             WHERE id = $1 AND organiser_id = $2
             RETURNING *`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        res.status(200).json({
            message: "Notification marked as read",
            notification: result.rows[0]
        });

    } catch (error) {
        console.error("Mark notification error:", error.message);

        res.status(500).json({
            message: "Unable to update notification"
        });
    }
};

module.exports = {
    getNotifications,
    markNotificationRead
};