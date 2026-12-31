const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Admin Dashboard
router.get("/admin", verifyToken, authorizeRole("ADMIN"), (req, res) => {
    res.json({
        message: "Welcome to Admin Dashboard!"
    });
});

// Organiser Dashboard
router.get("/organiser", verifyToken, authorizeRole("ORGANISER"), (req, res) => {
    res.json({
        message: "Welcome to Organiser Dashboard!"
    });
});

// Attendee Dashboard
router.get("/attendee", verifyToken, authorizeRole("ATTENDEE"), (req, res) => {
    res.json({
        message: "Welcome to Attendee Dashboard!"
    });
});

// Sponsor Dashboard
router.get("/sponsor", verifyToken, authorizeRole("SPONSOR"), (req, res) => {
    res.json({
        message: "Welcome to Sponsor Dashboard!"
    });
});

module.exports = router;