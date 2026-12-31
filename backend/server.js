const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./config/db");

const userRoutes = require("./routes/userRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const seatHoldRoutes = require("./routes/seatHoldRoutes");
const sponsorRoutes = require("./routes/sponsorRoutes");
const settlementRoutes = require("./routes/settlementRoutes");
const reportRoutes = require("./routes/reportRoutes");
const adminReportRoutes = require("./routes/adminReportRoutes");
const refundRoutes = require("./routes/refundRoutes");
const seatMapRoutes = require("./routes/seatMapRoutes");
const offlineCheckinRoutes = require("./routes/offlineCheckinRoutes");
const pricingPhaseRoutes = require("./routes/pricingPhaseRoutes");
const sponsorLeadRoutes = require("./routes/sponsorLeadRoutes");
const attendeeNotificationRoutes = require("./routes/attendeeNotificationRoutes");
const expirePendingBookings = require("./utils/pendingBookingExpiry");
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/attendee-notifications", attendeeNotificationRoutes);
app.use("/api/offline-checkin", offlineCheckinRoutes);
app.use("/api/pricing-phases", pricingPhaseRoutes);
app.use("/api/sponsor-leads", sponsorLeadRoutes);
app.use("/api/notifications", notificationRoutes);

// Home route
app.get("/", (req, res) => {
    res.send("Welcome to EventSphere API!");
});
const roleRoutes = require("./routes/roleRoutes");
// User routes
app.use("/api/users", userRoutes);
// Role routes
app.use("/api/roles", roleRoutes);
// Payment routes
app.use("/api/payments", paymentRoutes);
// Seat hold routes
app.use("/api/seat-holds", seatHoldRoutes);
// Sponsor routes
app.use("/api/sponsors", sponsorRoutes);
// Settlement routes
app.use("/api/settlements", settlementRoutes);
// Report routes
app.use("/api/reports", reportRoutes);
// Admin report routes
app.use("/api/admin-reports", adminReportRoutes);
// Refund routes
app.use("/api/refunds", refundRoutes);
// Seat map routes
app.use("/api/seat-maps", seatMapRoutes);
// Event routes
const eventRoutes = require("./routes/eventRoutes");
const ticketRoutes = require("./routes/ticketRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
app.use("/api/events", eventRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/bookings", bookingRoutes);
const PORT = process.env.PORT || 5000;
// Automatically expire ticket holds every minute
// Automatically expire ticket and individual seat holds every minute
setInterval(async () => {
    try {
        // Expire ticket quantity holds
        await pool.query(
            `UPDATE ticket_holds
             SET hold_status = 'EXPIRED'
             WHERE hold_status = 'ACTIVE'
             AND hold_expires_at <= CURRENT_TIMESTAMP`
        );

        // Expire individual seat holds
        await pool.query(
            `UPDATE event_seat_holds
             SET hold_status = 'EXPIRED'
             WHERE hold_status = 'ACTIVE'
             AND hold_expires_at <= CURRENT_TIMESTAMP`
        );

        // Release expired seats
        await pool.query(
            `UPDATE event_seats es
             SET seat_status = 'AVAILABLE'
             WHERE es.seat_status = 'HELD'
             AND NOT EXISTS (
                 SELECT 1
                 FROM event_seat_holds h
                 WHERE h.seat_id = es.id
                 AND h.hold_status = 'ACTIVE'
                 AND h.hold_expires_at > CURRENT_TIMESTAMP
             )`
        );
await expirePendingBookings();
    await pool.query(`UPDATE event_seats es SET seat_status='AVAILABLE'
      WHERE es.seat_status='HELD' AND NOT EXISTS (
       SELECT 1 FROM event_seat_holds h WHERE h.seat_id=es.id
       AND h.hold_status='ACTIVE' AND h.hold_expires_at > CURRENT_TIMESTAMP)`);

    await expirePendingBookings();

    
        console.log("Ticket and seat holds expiry checked.");

    } catch (error) {
        console.error("Hold expiry error:", error);
    }
}, 60000);
app.listen(PORT, () => {
    console.log(`EventSphere Server running on port ${PORT}`);
});