const pool = require("../config/db");

// Organiser creates a seat map
const createSeatMap = async (req, res) => {
    try {
        const { event_id, map_name } = req.body;

        if (!event_id || !map_name) {
            return res.status(400).json({
                message: "Event ID and map name are required."
            });
        }

        // Check event ownership
        const event = await pool.query(
            "SELECT id FROM events WHERE id = $1 AND organiser_id = $2",
            [event_id, req.user.id]
        );

        if (event.rows.length === 0) {
            return res.status(404).json({
                message: "Event not found or access denied."
            });
        }

        const result = await pool.query(
            `INSERT INTO seat_maps (event_id, map_name)
             VALUES ($1, $2)
             RETURNING *`,
            [event_id, map_name]
        );

        res.status(201).json({
            message: "Seat map created successfully.",
            seat_map: result.rows[0]
        });

    } catch (error) {
        console.error("Create seat map error:", error);
        res.status(500).json({
            message: "Server error."
        });
    }
};
// Organiser adds seats to a seat map
const addSeats = async (req, res) => {
    const client = await pool.connect();

    try {
        const { seat_map_id, section, row_label, total_seats } = req.body;

        if (!seat_map_id || !row_label || !total_seats ||
            !Number.isInteger(total_seats) || total_seats <= 0) {
            return res.status(400).json({
                message: "Valid seat map ID, row label and total seats are required."
            });
        }

        await client.query("BEGIN");

        // Verify seat map belongs to this organiser
        const seatMap = await client.query(
            `SELECT sm.id
             FROM seat_maps sm
             JOIN events e ON sm.event_id = e.id
             WHERE sm.id = $1 AND e.organiser_id = $2
             FOR UPDATE OF sm`,
            [seat_map_id, req.user.id]
        );

        if (seatMap.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "Seat map not found or access denied."
            });
        }

        // Add seats automatically
        const values = [];
        const placeholders = [];

        for (let i = 1; i <= total_seats; i++) {
            const index = values.length;

            values.push(seat_map_id, section || "General", row_label, i);

            placeholders.push(
                `($${index + 1}, $${index + 2}, $${index + 3}, $${index + 4})`
            );
        }

        const result = await client.query(
            `INSERT INTO event_seats
             (seat_map_id, section, row_label, seat_number)
             VALUES ${placeholders.join(", ")}
             RETURNING *`,
            values
        );

        await client.query("COMMIT");

        res.status(201).json({
            message: "Seats added successfully.",
            total_seats: result.rowCount,
            seats: result.rows
        });

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Add seats error:", error);

        res.status(500).json({
            message: "Server error."
        });

    } finally {
        client.release();
    }
};
// View seat map and seat availability for an event
const getSeatMap = async (req, res) => {
    try {
        const { event_id } = req.params;

        const result = await pool.query(
            `SELECT
                sm.id AS seat_map_id,
                sm.map_name,
                es.id AS seat_id,
                es.section,
                es.row_label,
                es.seat_number,
                es.seat_status
             FROM seat_maps sm
             LEFT JOIN event_seats es
                ON sm.id = es.seat_map_id
             WHERE sm.event_id = $1
             ORDER BY es.section, es.row_label, es.seat_number`,
            [event_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Seat map not found."
            });
        }

        res.status(200).json({
            message: "Seat map retrieved successfully.",
            seats: result.rows
        });

    } catch (error) {
        console.error("Get seat map error:", error);
        res.status(500).json({
            message: "Server error."
        });
    }
};
// Attendee books selected seats
// Attendee books selected seats using their active seat holds
const bookSeats = async (req, res) => {
    const client = await pool.connect();

    try {
        const { booking_id, seat_ids } = req.body;

        if (!booking_id || !Array.isArray(seat_ids) || seat_ids.length === 0) {
            return res.status(400).json({
                message: "Booking ID and seat IDs are required."
            });
        }

        await client.query("BEGIN");

        // Verify booking belongs to attendee
        const booking = await client.query(
            `SELECT b.id, b.quantity, t.event_id
             FROM bookings b
             JOIN tickets t ON b.ticket_id = t.id
             WHERE b.id = $1
             AND b.user_id = $2
             AND b.booking_status = 'CONFIRMED'
             FOR UPDATE OF b`,
            [booking_id, req.user.id]
        );

        if (booking.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "Booking not found."
            });
        }

        const bookingDetails = booking.rows[0];

        // Check selected seat count
        if (seat_ids.length !== bookingDetails.quantity) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                message: "Selected seat count must match booking quantity."
            });
        }

        // Lock selected seats and verify event ownership
        const seats = await client.query(
            `SELECT es.id, es.seat_status
             FROM event_seats es
             JOIN seat_maps sm ON es.seat_map_id = sm.id
             WHERE es.id = ANY($1::int[])
             AND sm.event_id = $2
             ORDER BY es.id
             FOR UPDATE OF es`,
            [seat_ids, bookingDetails.event_id]
        );

        if (seats.rows.length !== seat_ids.length) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                message: "Some seats are unavailable."
            });
        }

        // Check whether attendee owns an active, unexpired hold
        const holds = await client.query(
            `SELECT seat_id
             FROM event_seat_holds
             WHERE seat_id = ANY($1::int[])
             AND user_id = $2
             AND hold_status = 'ACTIVE'
             AND hold_expires_at > CURRENT_TIMESTAMP
             FOR UPDATE`,
            [seat_ids, req.user.id]
        );

        if (holds.rows.length !== seat_ids.length) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                message: "You must hold all selected seats before booking."
            });
        }

        // Verify every seat is currently HELD
        if (seats.rows.some(seat => seat.seat_status !== "HELD")) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                message: "Some seats are not available for booking."
            });
        }

        // Assign seats to booking
        for (const seat_id of seat_ids) {

            await client.query(
                `INSERT INTO booking_seats (booking_id, seat_id)
                 VALUES ($1, $2)`,
                [booking_id, seat_id]
            );

            // Mark seat as BOOKED
            await client.query(
                `UPDATE event_seats
                 SET seat_status = 'BOOKED'
                 WHERE id = $1`,
                [seat_id]
            );

            // Mark hold as BOOKED
            await client.query(
                `UPDATE event_seat_holds
                 SET hold_status = 'BOOKED'
                 WHERE seat_id = $1
                 AND user_id = $2
                 AND hold_status = 'ACTIVE'`,
                [seat_id, req.user.id]
            );
        }

        await client.query("COMMIT");

        res.status(200).json({
            message: "Seats booked successfully.",
            booking_id,
            seat_ids
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Book seats error:", error);

        res.status(500).json({
            message: "Server error."
        });

    } finally {
        client.release();
    }
};
       // Verify booking belongs to attendee and get its event


module.exports = {
    createSeatMap,
    addSeats,
    getSeatMap,
    bookSeats
};