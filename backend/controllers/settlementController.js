const pool = require("../config/db");

// Get settlement report for an event
const getSettlementReport = async (req, res) => {
    const { event_id } = req.params;
    const organiser_id = req.user.id;

    try {
        // Verify event belongs to organiser
        const eventResult = await pool.query(
            `SELECT id, event_name
             FROM events
             WHERE id = $1 AND organiser_id = $2`,
            [event_id, organiser_id]
        );

        if (eventResult.rows.length === 0) {
            return res.status(404).json({
                message: "Event not found or access denied."
            });
        }

        // Calculate total sales
       // Calculate total sales from successful payments only
const salesResult = await pool.query(
    `SELECT COALESCE(SUM(p.amount), 0) AS total_sales
     FROM payments p
     JOIN bookings b ON p.booking_id = b.id
     JOIN tickets t ON b.ticket_id = t.id
     WHERE t.event_id = $1
     AND b.booking_status = 'CONFIRMED'
     AND p.payment_status = 'SUCCESS'`,
    [event_id]
);

        // Calculate successful refunds
        const refundResult = await pool.query(
            `SELECT COALESCE(SUM(r.refund_amount), 0) AS total_refunds
             FROM refunds r
             JOIN bookings b ON r.booking_id = b.id
             JOIN tickets t ON b.ticket_id = t.id
             WHERE t.event_id = $1
             AND r.refund_status = 'PROCESSED'`,
            [event_id]
        );

        const totalSales = Number(salesResult.rows[0].total_sales);
        const totalRefunds = Number(refundResult.rows[0].total_refunds);

        // Platform fee: 5%
        const platformFee = totalSales * 0.05;

        // Organiser payout
        const organiserPayout =
            totalSales - platformFee - totalRefunds;

        res.status(200).json({
            message: "Settlement report generated successfully.",
            event: eventResult.rows[0],
            total_sales: totalSales,
            platform_fee: Number(platformFee.toFixed(2)),
            total_refunds: totalRefunds,
            organiser_payout: Number(organiserPayout.toFixed(2))
        });

    } catch (error) {
        console.error("Settlement report error:", error);

        res.status(500).json({
            message: "Server error while generating settlement report."
        });
    }
};

module.exports = {
    getSettlementReport
};