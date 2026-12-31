const express = require("express");
const router = express.Router();

const { getSettlementReport } = require("../controllers/settlementController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Organiser views settlement report
router.get(
    "/:event_id",
    verifyToken,
    authorizeRole("ORGANISER"),
    getSettlementReport
);

module.exports = router;