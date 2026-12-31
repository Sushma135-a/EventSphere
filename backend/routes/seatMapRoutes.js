const express = require("express");
const router = express.Router();
const {
    createSeatHold
} = require("../controllers/eventSeatHoldController");
const {
    createSeatMap,
    addSeats,
    getSeatMap,
    bookSeats
} = require("../controllers/seatMapController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Organiser creates a seat map
router.post(
    "/",
    verifyToken,
    authorizeRole("ORGANISER"),
    createSeatMap
);

// Organiser adds seats
router.post(
    "/seats",
    verifyToken,
    authorizeRole("ORGANISER"),
    addSeats
);
// View seat map and seat availability
router.get(
    "/event/:event_id",
    getSeatMap
);
// Attendee selects and books seats
router.post(
    "/book-seats",
    verifyToken,
    authorizeRole("ATTENDEE"),
    bookSeats
);
// Attendee holds a seat
router.post(
    "/hold-seat",
    verifyToken,
    authorizeRole("ATTENDEE"),
    createSeatHold
);
module.exports = router;