const express = require("express");
const router = express.Router();


const {
    bookTicket,
    getMyBookings,
    checkInTicket
} = require("../controllers/bookingController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Only attendees can book tickets
router.post(
    "/",
    verifyToken,
    authorizeRole("ATTENDEE"),
    bookTicket
    
);
// View logged-in attendee's bookings
router.get(
    "/my-bookings",
    verifyToken,
    authorizeRole("ATTENDEE"),
    getMyBookings
);


router.post(
    "/check-in",
    verifyToken,
    authorizeRole("ORGANISER", "ADMIN"),
    checkInTicket
);

module.exports = router;