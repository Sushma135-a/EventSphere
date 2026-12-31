const express = require("express");
const router = express.Router();
const {
    getSalesVelocity,
    getAttendanceReport,
    getAdminOverview
} = require("../controllers/adminReportController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Admin views sales velocity report
router.get(
    "/sales-velocity/:event_id",
    verifyToken,
    authorizeRole("ADMIN"),
    getSalesVelocity
);

// Admin views attendance report
router.get(
    "/attendance/:event_id",
    verifyToken,
    authorizeRole("ADMIN"),
    getAttendanceReport
);// Admin dashboard overview
router.get(
    "/overview",
    verifyToken,
    authorizeRole("ADMIN"),
    getAdminOverview
);


module.exports = router;