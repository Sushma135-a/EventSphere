const express = require("express");
const router = express.Router();

const { createSeatHold } = require("../controllers/seatHoldController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Only attendees can temporarily hold tickets
router.post(
    "/",
    verifyToken,
    authorizeRole("ATTENDEE"),
    createSeatHold
);

module.exports = router;