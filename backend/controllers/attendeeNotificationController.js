const pool = require("../config/db");

// GET ATTENDEE NOTIFICATIONS
const getAttendeeNotifications = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT *
             FROM attendee_notifications
             WHERE user_id = $1
             ORDER BY created_at DESC`,
            [req.user.id]
        );

        res.status(200).json(result.rows);

    } catch (error) {
        console.error("Attendee notification error:", error.message);

        res.status(500).json({
            message: "Server error"
        });
    }
};


// MARK NOTIFICATION AS READ
const markAttendeeNotificationRead = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `UPDATE attendee_notifications
             SET is_read = TRUE
             WHERE id = $1 AND user_id = $2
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
        console.error(error.message);

        res.status(500).json({
            message: "Server error"
        });
    }
};

module.exports = {
    getAttendeeNotifications,
    markAttendeeNotificationRead
};