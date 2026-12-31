const express = require("express");
const router = express.Router();

const { createPayment } = require("../controllers/paymentController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Only attendees can make payments
router.post(
    "/",
    verifyToken,
    authorizeRole("ATTENDEE"),
    createPayment
);

module.exports = router;