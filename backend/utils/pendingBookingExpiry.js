const pool = require("../config/db");

const expirePendingBookings = async () => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Find unpaid pending bookings older than 10 minutes.
        // Lock rows so payment and expiry cannot process them simultaneously.
        const expiredBookings = await client.query(
            `SELECT b.id, b.ticket_id, b.quantity
             FROM bookings b
             WHERE b.booking_status = 'PENDING'
             AND b.booking_date <= CURRENT_TIMESTAMP - INTERVAL '10 minutes'
             AND COALESCE(b.checked_in, FALSE) = FALSE
             AND NOT EXISTS (
                 SELECT 1
                 FROM payments p
                 WHERE p.booking_id = b.id
             )
             ORDER BY b.id
             LIMIT 100
             FOR UPDATE OF b SKIP LOCKED`
        );

        let cancelledCount = 0;

        for (const booking of expiredBookings.rows) {
            // Cancel only if the booking is still pending.
            const result = await client.query(
                `UPDATE bookings
                 SET booking_status = 'CANCELLED'
                 WHERE id = $1
                 AND booking_status = 'PENDING'
                 RETURNING ticket_id, quantity`,
                [booking.id]
            );

            // Restore inventory only when cancellation succeeds.
            if (result.rows.length > 0) {
                await client.query(
                    `UPDATE tickets
                     SET available_quantity = LEAST(
                         total_quantity,
                         available_quantity + $1
                     )
                     WHERE id = $2`,
                    [result.rows[0].quantity, result.rows[0].ticket_id]
                );

                cancelledCount++;
            }
        }

        await client.query("COMMIT");

        if (cancelledCount > 0) {
            console.log(
                `${cancelledCount} expired pending booking(s) cancelled.`
            );
        }

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Pending booking expiry error:", error);

    } finally {
        client.release();
    }
};

module.exports = expirePendingBookings;