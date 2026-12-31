const pool = require("../config/db");
const QRCode = require("qrcode");
const crypto = require("crypto");
// Book a ticket
const bookTicket = async (req, res) => {
    const client = await pool.connect();

    try {
        const { ticket_id, quantity } = req.body;
        const user_id = req.user.id;

        if (!ticket_id || !Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({
                message: "Please provide a valid ticket ID and quantity."
            });
        }

        await client.query("BEGIN");

        // Lock ticket row to prevent double booking
        const ticketResult = await client.query(
            "SELECT * FROM tickets WHERE id = $1 FOR UPDATE",
            [ticket_id]
        );

        if (ticketResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "Ticket not found."
            });
        }

        const ticket = ticketResult.rows[0];

        if (ticket.available_quantity < quantity) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                message: "Not enough tickets available."
            });
        }

        // Calculate total price
        // Check whether an active pricing phase exists
const pricingResult = await client.query(
    `SELECT price
     FROM ticket_pricing_phases
     WHERE ticket_id = $1
     AND start_date <= CURRENT_TIMESTAMP
     AND end_date >= CURRENT_TIMESTAMP
     ORDER BY start_date DESC
     LIMIT 1`,
    [ticket_id]
);

// Use active phase price, otherwise use original ticket price
const ticketPrice = pricingResult.rows.length > 0
    ? Number(pricingResult.rows[0].price)
    : Number(ticket.price);

// Calculate total booking amount
const total_amount = ticketPrice * quantity;
// Generate a unique QR code for this booking
const qrToken = crypto.randomUUID();
const qrCodeData = await QRCode.toDataURL(qrToken);
        // Reduce available tickets
        await client.query(
            `UPDATE tickets
             SET available_quantity = available_quantity - $1
             WHERE id = $2`,
            [quantity, ticket_id]
        );

        // Create booking
     const bookingResult = await client.query(
    `INSERT INTO bookings
     (user_id, ticket_id, quantity, total_amount, booking_status, qr_code, qr_token)
     VALUES ($1, $2, $3, $4, 'PENDING', $5, $6)
     RETURNING *`,
    [user_id, ticket_id, quantity, total_amount, qrCodeData, qrToken]
);
        await client.query("COMMIT");

       res.status(201).json({
    message: "Ticket booked successfully!",
    booking: bookingResult.rows[0],
    qr_code: qrCodeData
});

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Booking error:", error);

        res.status(500).json({
            message: "Server error while booking ticket."
        });

    } finally {
        client.release();
    }
};

// Get attendee booking history
const getMyBookings = async (req, res) => {
    try {
        const user_id = req.user.id;

        const result = await pool.query(
            `SELECT
                b.id AS booking_id,
                b.quantity,
                b.total_amount,
                b.booking_status,
                b.booking_date,
                b.qr_token AS qr_code,
                t.ticket_name,
                t.price,
                e.event_name,
                e.venue,
                e.event_date
             FROM bookings b
             JOIN tickets t ON b.ticket_id = t.id
             JOIN events e ON t.event_id = e.id
             WHERE b.user_id = $1
             ORDER BY b.booking_date DESC`,
            [user_id]
        );

        res.status(200).json({
            bookings: result.rows
        });

    } catch (error) {
        console.error("Booking history error:", error);

        res.status(500).json({
            message: "Unable to fetch booking history."
        });
    }
};
// Organiser check-in for attendee tickets
const checkInTicket = async (req, res) => {
    try {
        const { qr_token } = req.body;

        if (!qr_token) {
            return res.status(400).json({
                message: "QR token is required."
            });
        }

        const result = await pool.query(
            `UPDATE bookings
             SET booking_status = 'CHECKED_IN'
             WHERE qr_token = $1
             AND booking_status = 'CONFIRMED'
             RETURNING *`,
            [qr_token]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({
                message: "Invalid QR code or ticket already checked in."
            });
        }

        res.status(200).json({
            message: "Ticket checked in successfully!",
            booking: result.rows[0]
        });

    } catch (error) {
        console.error("Check-in error:", error);

        res.status(500).json({
            message: "Server error during check-in."
        });
    }
};
module.exports = {
    bookTicket,
    getMyBookings,
    checkInTicket
};