const pool = require("../config/db");

// ADMIN SALES VELOCITY REPORT
const getSalesVelocity = async (req, res) => {
    const { event_id } = req.params;

    try {
        // Check whether event exists
        const eventResult = await pool.query(
            `SELECT id, event_name
             FROM events
             WHERE id = $1`,
            [event_id]
        );

        if (eventResult.rows.length === 0) {
            return res.status(404).json({
                message: "Event not found."
            });
        }

        // Get total tickets and remaining tickets
        const inventoryResult = await pool.query(
            `SELECT
                COALESCE(SUM(total_quantity), 0) AS total_tickets,
                COALESCE(SUM(available_quantity), 0) AS remaining_tickets
             FROM tickets
             WHERE event_id = $1`,
            [event_id]
        );

        // Get daily ticket sales from successful payments
        const dailySalesResult = await pool.query(
            `SELECT
                DATE(b.booking_date) AS sale_date,
                SUM(b.quantity) AS tickets_sold,
                SUM(p.amount) AS total_revenue
             FROM bookings b
             JOIN tickets t ON b.ticket_id = t.id
             JOIN payments p ON p.booking_id = b.id
             WHERE t.event_id = $1
             AND b.booking_status = 'CONFIRMED'
             AND p.payment_status = 'SUCCESS'
             GROUP BY DATE(b.booking_date)
             ORDER BY sale_date`,
            [event_id]
        );

        res.status(200).json({
            message: "Sales velocity report generated successfully.",
            event: eventResult.rows[0],
            total_tickets: Number(inventoryResult.rows[0].total_tickets),
            remaining_tickets: Number(inventoryResult.rows[0].remaining_tickets),
            daily_sales: dailySalesResult.rows
        });

    } catch (error) {
        console.error("Sales velocity report error:", error);

        res.status(500).json({
            message: "Server error while generating sales report."
        });
    }
};

// ADMIN ATTENDANCE REPORT
const getAttendanceReport = async (req, res) => {
    const { event_id } = req.params;

    try {
        // Check whether event exists
        const eventResult = await pool.query(
            `SELECT id, event_name
             FROM events
             WHERE id = $1`,
            [event_id]
        );

        if (eventResult.rows.length === 0) {
            return res.status(404).json({
                message: "Event not found."
            });
        }

        // Get booking and attendance details
       const result = await pool.query(
    `SELECT
        COUNT(*) AS total_bookings,
        COALESCE(SUM(b.quantity), 0) AS total_tickets,
        COUNT(*) FILTER (WHERE b.checked_in = TRUE) AS checked_in_bookings,
        COUNT(*) FILTER (WHERE b.checked_in = FALSE) AS pending_bookings
     FROM bookings b
     JOIN tickets t ON b.ticket_id = t.id
     JOIN payments p ON p.booking_id = b.id
     WHERE t.event_id = $1
     AND b.booking_status = 'CONFIRMED'
     AND p.payment_status = 'SUCCESS'`,
    [event_id]
);

        const report = result.rows[0];

        const totalBookings = Number(report.total_bookings);
        const checkedIn = Number(report.checked_in_bookings);

        const attendancePercentage = totalBookings > 0
            ? (checkedIn / totalBookings) * 100
            : 0;

        res.status(200).json({
            message: "Attendance report generated successfully.",
            event: eventResult.rows[0],
            total_bookings: totalBookings,
            total_tickets: Number(report.total_tickets),
            checked_in_bookings: checkedIn,
            pending_bookings: Number(report.pending_bookings),
            attendance_percentage: Number(attendancePercentage.toFixed(2))
        });

    } catch (error) {
        console.error("Attendance report error:", error);

        res.status(500).json({
            message: "Server error while generating attendance report."
        });
    }
};

// ADMIN DASHBOARD OVERVIEW
const getAdminOverview = async (req, res) => {
    try {
        // Total events
        const eventsResult = await pool.query(
            `SELECT COUNT(*) AS total_events FROM events`
        );

        // Total users
        const usersResult = await pool.query(
            `SELECT COUNT(*) AS total_users
             FROM users
             WHERE role != 'ADMIN'`
        );

        // Total tickets sold
        const ticketsResult = await pool.query(
            `SELECT COALESCE(SUM(b.quantity), 0) AS total_tickets_sold
             FROM bookings b
             JOIN payments p ON p.booking_id = b.id
             WHERE b.booking_status = 'CONFIRMED'
             AND p.payment_status = 'SUCCESS'`
        );

        // Total revenue
        const revenueResult = await pool.query(
            `SELECT COALESCE(SUM(amount), 0) AS total_revenue
             FROM payments
             WHERE payment_status = 'SUCCESS'`
        );

        res.status(200).json({
            message: "Admin overview loaded successfully.",
            total_events: Number(eventsResult.rows[0].total_events),
            total_users: Number(usersResult.rows[0].total_users),
            total_tickets_sold: Number(ticketsResult.rows[0].total_tickets_sold),
            total_revenue: Number(revenueResult.rows[0].total_revenue)
        });

    } catch (error) {
        console.error("Admin overview error:", error);

        res.status(500).json({
            message: "Unable to load admin overview."
        });
    }
};

module.exports = {
    getSalesVelocity,
    getAttendanceReport,
    getAdminOverview
};