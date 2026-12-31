const express = require("express");
const router = express.Router();

const {
    syncOfflineScans
} = require("../controllers/offlineCheckinController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Organiser or admin syncs offline QR scans
router.post(
    "/sync",
    verifyToken,
    authorizeRole("ORGANISER", "ADMIN"),
    syncOfflineScans
);

module.exports = router;