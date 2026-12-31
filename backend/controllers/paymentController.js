const pool = require("../config/db");

// CREATE SANDBOX PAYMENT AND NOTIFICATION
const createPayment = async (req, res) => {
    let client;

    try {
        const { booking_id, payment_method } = req.body;
        const user_id = req.user.id;

        if (!booking_id || !payment_method) {
            return res.status(400).json({
                message: "Booking ID and payment method are required."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");

        // CHECK BOOKING AND EVENT ORGANISER
        const bookingResult = await client.query(
            `SELECT
                b.*,
                e.organiser_id,
                e.event_name
             FROM bookings b
             JOIN tickets t ON b.ticket_id = t.id
             JOIN events e ON t.event_id = e.id
             WHERE b.id = $1 AND b.user_id = $2
             FOR UPDATE OF b`,
            [booking_id, user_id]
        );

        if (bookingResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Booking not found."
            });
        }

        const booking = bookingResult.rows[0];

        if (booking.booking_status !== "PENDING") {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Booking is not eligible for payment."
            });
        }

        // PREVENT DUPLICATE PAYMENT
        const existingPayment = await client.query(
            "SELECT id FROM payments WHERE booking_id = $1",
            [booking_id]
        );

        if (existingPayment.rows.length > 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Payment already exists for this booking."
            });
        }

        // SIMULATE SANDBOX PAYMENT
        const transactionId = "TEST-" + Date.now();
        const amount = booking.total_amount;

        const paymentResult = await client.query(
            `INSERT INTO payments
            (booking_id, transaction_id, payment_method, amount, payment_status)
            VALUES ($1, $2, $3, $4, 'SUCCESS')
            RETURNING *`,
            [booking_id, transactionId, payment_method, amount]
        );

        // CONFIRM BOOKING
        await client.query(
            `UPDATE bookings
             SET booking_status = 'CONFIRMED'
             WHERE id = $1`,
            [booking_id]
        );

        // AUTOMATIC ORGANISER NOTIFICATION
        await client.query(
            `INSERT INTO notifications
            (organiser_id, title, message, type)
            VALUES ($1, $2, $3, $4)`,
            [
                booking.organiser_id,
                "New Booking Confirmed",
                `A new booking has been confirmed for ${booking.event_name}. Booking ID: ${booking_id}.`,
                "BOOKING"
            ]
        );

        await client.query("COMMIT");

        res.status(201).json({
            message: "Sandbox payment successful!",
            payment: paymentResult.rows[0]
        });

    } catch (error) {

        if (client) {
            await client.query("ROLLBACK");
        }

        console.error("Payment error:", error);

        res.status(500).json({
            message: "Server error during payment."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

module.exports = {
    createPayment
};