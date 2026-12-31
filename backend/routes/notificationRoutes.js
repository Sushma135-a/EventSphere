const express = require("express");
const router = express.Router();

const {
    getNotifications,
    markNotificationRead
} = require("../controllers/notificationController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// GET ALL ORGANISER NOTIFICATIONS
router.get(
    "/",
    verifyToken,
    authorizeRole("ORGANISER"),
    getNotifications
);

// MARK NOTIFICATION AS READ
router.put(
    "/:id/read",
    verifyToken,
    authorizeRole("ORGANISER"),
    markNotificationRead
);

module.exports = router;