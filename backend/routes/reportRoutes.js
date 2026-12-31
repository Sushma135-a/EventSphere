const express = require("express");
const router = express.Router();

const { getTicketSalesReport } = require("../controllers/reportController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

router.get(
    "/ticket-sales",
    verifyToken,
    authorizeRole("ORGANISER"),
    getTicketSalesReport
);

module.exports = router;