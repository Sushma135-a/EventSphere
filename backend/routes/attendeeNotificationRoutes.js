const express = require("express");
const router = express.Router();

const {
    getAttendeeNotifications,
    markAttendeeNotificationRead
} = require("../controllers/attendeeNotificationController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Get attendee notifications
router.get(
    "/",
    verifyToken,
    authorizeRole("ATTENDEE"),
    getAttendeeNotifications
);

// Mark notification as read
router.put(
    "/:id/read",
    verifyToken,
    authorizeRole("ATTENDEE"),
    markAttendeeNotificationRead
);

module.exports = router;