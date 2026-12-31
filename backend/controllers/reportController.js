const pool = require("../config/db");

// Get ticket sales report for organiser
const getTicketSalesReport = async (req, res) => {
    try {
        const organiser_id = req.user.id;

        const result = await pool.query(
            `SELECT
                e.id AS event_id,
                e.event_name,
                t.ticket_name,

                COALESCE(SUM(b.quantity), 0) AS tickets_sold,

                COUNT(DISTINCT b.id) AS total_bookings,

                COALESCE(SUM(b.total_amount), 0) AS total_revenue

             FROM events e

             JOIN tickets t ON e.id = t.event_id

             LEFT JOIN bookings b
                ON t.id = b.ticket_id
                AND b.booking_status = 'CONFIRMED'
                AND EXISTS (
                    SELECT 1
                    FROM payments p
                    WHERE p.booking_id = b.id
                    AND p.payment_status = 'SUCCESS'
                )

             WHERE e.organiser_id = $1

             GROUP BY e.id, e.event_name, t.id, t.ticket_name

             ORDER BY e.id`,
            [organiser_id]
        );

        res.status(200).json({
            message: "Ticket sales report fetched successfully.",
            report: result.rows
        });

    } catch (error) {
        console.error("Ticket sales report error:", error);

        res.status(500).json({
            message: "Failed to fetch ticket sales report."
        });
    }
};

module.exports = {
    getTicketSalesReport
};