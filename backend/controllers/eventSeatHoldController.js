const pool = require("../config/db");

// Attendee temporarily holds a seat for 10 minutes
const createSeatHold = async (req, res) => {
    const client = await pool.connect();

    try {
        const { seat_id } = req.body;
        const user_id = req.user.id;

        if (!seat_id) {
            return res.status(400).json({
                message: "Seat ID is required."
            });
        }

        await client.query("BEGIN");

        // Lock the selected seat
        const seat = await client.query(
            `SELECT id, seat_status
             FROM event_seats
             WHERE id = $1
             FOR UPDATE`,
            [seat_id]
        );

        if (seat.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "Seat not found."
            });
        }

        if (seat.rows[0].seat_status === "BOOKED") {
            await client.query("ROLLBACK");
            return res.status(400).json({
                message: "Seat is already booked."
            });
        }

        // Expire an old hold if its time has passed
        await client.query(
            `UPDATE event_seat_holds
             SET hold_status = 'EXPIRED'
             WHERE seat_id = $1
             AND hold_status = 'ACTIVE'
             AND hold_expires_at <= CURRENT_TIMESTAMP`,
            [seat_id]
        );

        // Check whether another active hold exists
        const existingHold = await client.query(
            `SELECT id
             FROM event_seat_holds
             WHERE seat_id = $1
             AND hold_status = 'ACTIVE'`,
            [seat_id]
        );

        if (existingHold.rows.length > 0) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                message: "Seat is already held by another attendee."
            });
        }

        // Create a 10-minute hold
        const result = await client.query(
            `INSERT INTO event_seat_holds
             (seat_id, user_id, hold_expires_at)
             VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '10 minutes')
             RETURNING *`,
            [seat_id, user_id]
        );

        // Mark seat as HELD
        await client.query(
            `UPDATE event_seats
             SET seat_status = 'HELD'
             WHERE id = $1`,
            [seat_id]
        );

        await client.query("COMMIT");

        res.status(201).json({
            message: "Seat held successfully for 10 minutes.",
            hold: result.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Seat hold error:", error);

        res.status(500).json({
            message: "Server error."
        });

    } finally {
        client.release();
    }
};

module.exports = {
    createSeatHold
};