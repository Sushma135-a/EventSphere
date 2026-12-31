const express = require("express");
const router = express.Router();

const {
    requestRefund,
    updateRefundStatus
} = require("../controllers/refundController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Attendee requests refund
router.post(
    "/",
    verifyToken,
    authorizeRole("ATTENDEE"),
    requestRefund
);

// Admin approves or rejects refund
router.put(
    "/status",
    verifyToken,
    authorizeRole("ADMIN"),
    updateRefundStatus
);

module.exports = router;