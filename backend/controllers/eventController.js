const pool = require("../config/db");

// CREATE EVENT
const createEvent = async (req, res) => {
    try {
        const {
            event_name,
            description,
            venue,
            event_date,
            capacity,
            status = "UPCOMING"
        } = req.body;

        if (!event_name || !venue || !event_date || !capacity) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const validStatuses = [
            "UPCOMING",
            "ONGOING",
            "COMPLETED",
            "CANCELLED"
        ];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid event status"
            });
        }

        const result = await pool.query(
            `INSERT INTO events
            (organiser_id, event_name, description, venue,
             event_date, capacity, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *`,
            [
                req.user.id,
                event_name,
                description,
                venue,
                event_date,
                capacity,
                status
            ]
        );

        res.status(201).json({
            message: "Event created successfully!",
            event: result.rows[0]
        });

    } catch (error) {
    await client.query("ROLLBACK");

    console.error("Update event error:", error);

    res.status(500).json({
        message: "Server error",
        error: error.message
    });
    }
};


// GET ALL EVENTS
const getAllEvents = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT events.*, users.full_name AS organiser_name
             FROM events
             LEFT JOIN users ON events.organiser_id = users.id
             ORDER BY events.created_at DESC`
        );

        res.json(result.rows);

    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: "Server error"
        });
    }
};


// UPDATE EVENT AND NOTIFY ATTENDEES WHEN CANCELLED
const updateEvent = async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const { id } = req.params;

        const {
            event_name,
            description,
            venue,
            event_date,
            capacity,
            status
        } = req.body;

        const validStatuses = [
            "UPCOMING",
            "ONGOING",
            "COMPLETED",
            "CANCELLED"
        ];

        if (status && !validStatuses.includes(status)) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Invalid event status"
            });
        }

        // Get existing event
        const existingEvent = await client.query(
            `SELECT * FROM events
             WHERE id = $1 AND organiser_id = $2
             FOR UPDATE`,
            [id, req.user.id]
        );

        if (existingEvent.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Event not found or unauthorized"
            });
        }

        const oldEvent = existingEvent.rows[0];

        const result = await client.query(
            `UPDATE events
             SET event_name = $1,
                 description = $2,
                 venue = $3,
                 event_date = $4,
                 capacity = $5,
                 status = $6
             WHERE id = $7 AND organiser_id = $8
             RETURNING *`,
            [
                event_name ?? oldEvent.event_name,
                description ?? oldEvent.description,
                venue ?? oldEvent.venue,
                event_date ?? oldEvent.event_date,
                capacity ?? oldEvent.capacity,
                status ?? oldEvent.status,
                id,
                req.user.id
            ]
        );

        const updatedEvent = result.rows[0];

        // Send notifications only when status changes to CANCELLED
        if (
            oldEvent.status !== "CANCELLED" &&
            updatedEvent.status === "CANCELLED"
        ) {await client.query(
    `INSERT INTO attendee_notifications
    (user_id, event_id, title, message, type)
    SELECT DISTINCT
        b.user_id,
        $1::INTEGER,
        'Event Cancelled',
        'The event ' || $2::TEXT || ' has been cancelled. Please contact the organiser for further information.',
        'EVENT_CANCELLATION'
    FROM bookings b
    JOIN tickets t ON b.ticket_id = t.id
    WHERE t.event_id = $1::INTEGER
    AND b.booking_status = 'CONFIRMED'`,
    [id, updatedEvent.event_name]
);
        }

        await client.query("COMMIT");

        res.json({
            message: "Event updated successfully!",
            event: updatedEvent
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Update event error:", error.message);

        res.status(500).json({
            message: "Server error"
        });

    } finally {
        client.release();
    }
};


// DELETE EVENT
const deleteEvent = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM events
             WHERE id = $1 AND organiser_id = $2
             RETURNING *`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Event not found or unauthorized"
            });
        }

        res.json({
            message: "Event deleted successfully!"
        });

    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: "Server error"
        });
    }
};


module.exports = {
    createEvent,
    getAllEvents,
    updateEvent,
    deleteEvent
};