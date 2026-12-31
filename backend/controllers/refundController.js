const pool = require("../config/db");

// ATTENDEE REQUESTS A REFUND
const requestRefund = async (req, res) => {
    try {
        const { booking_id, refund_reason } = req.body;

        if (!booking_id) {
            return res.status(400).json({
                message: "Booking ID is required."
            });
        }

        const booking = await pool.query(
            `SELECT b.id, b.total_amount, b.booking_status,
                    p.id AS payment_id
             FROM bookings b
             JOIN payments p ON b.id = p.booking_id
             WHERE b.id = $1
             AND b.user_id = $2
             AND p.payment_status = 'SUCCESS'`,
            [booking_id, req.user.id]
        );

        if (booking.rows.length === 0) {
            return res.status(404).json({
                message: "Paid booking not found."
            });
        }

        if (booking.rows[0].booking_status !== "CONFIRMED") {
            return res.status(400).json({
                message: "This booking is not eligible for a refund."
            });
        }

        const existingRefund = await pool.query(
            "SELECT id FROM refunds WHERE booking_id = $1",
            [booking_id]
        );

        if (existingRefund.rows.length > 0) {
            return res.status(400).json({
                message: "A refund request already exists."
            });
        }

        const payment = await pool.query(
            "SELECT amount FROM payments WHERE id = $1",
            [booking.rows[0].payment_id]
        );

        const result = await pool.query(
            `INSERT INTO refunds
             (payment_id, booking_id, refund_amount, refund_reason)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                booking.rows[0].payment_id,
                booking_id,
                payment.rows[0].amount,
                refund_reason || "Refund requested"
            ]
        );

        res.status(201).json({
            message: "Refund request submitted successfully.",
            refund: result.rows[0]
        });

    } catch (error) {
        console.error("Refund request error:", error);

        res.status(500).json({
            message: "Server error."
        });
    }
};


// ADMIN APPROVES OR REJECTS A REFUND
const updateRefundStatus = async (req, res) => {
    let client;

    try {
        const { refund_id, status } = req.body;

        if (!refund_id || !status) {
            return res.status(400).json({
                message: "Refund ID and status are required."
            });
        }

        if (!["PROCESSED", "REJECTED"].includes(status)) {
            return res.status(400).json({
                message: "Status must be PROCESSED or REJECTED."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");

        const refundResult = await client.query(
            `SELECT r.*, e.organiser_id, e.event_name
             FROM refunds r
             JOIN bookings b ON r.booking_id = b.id
             JOIN tickets t ON b.ticket_id = t.id
             JOIN events e ON t.event_id = e.id
             WHERE r.id = $1
             AND r.refund_status = 'PENDING'
             FOR UPDATE OF r`,
            [refund_id]
        );

        if (refundResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Pending refund request not found."
            });
        }

        const refund = refundResult.rows[0];

        const result = await client.query(
            `UPDATE refunds
             SET refund_status = $1
             WHERE id = $2
             RETURNING *`,
            [status, refund_id]
        );

        // AUTOMATIC ORGANISER NOTIFICATION
        if (status === "PROCESSED") {
            await client.query(
                `INSERT INTO notifications
                 (organiser_id, title, message, type)
                 VALUES ($1, $2, $3, $4)`,
                [
                    refund.organiser_id,
                    "Refund Processed",
                    `A refund of ₹${refund.refund_amount} has been processed for ${refund.event_name}. Booking ID: ${refund.booking_id}.`,
                    "REFUND"
                ]
            );
        }

        await client.query("COMMIT");

        res.status(200).json({
            message: `Refund ${status.toLowerCase()} successfully.`,
            refund: result.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK");
        }

        console.error("Refund status update error:", error);

        res.status(500).json({
            message: "Server error."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

module.exports = {
    requestRefund,
    updateRefundStatus
};