const express = require("express");
const router = express.Router();

const {
    getSponsorLeads,
    updateLeadStatus
} = require("../controllers/sponsorLeadController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Sponsor views leads
router.get(
    "/",
    verifyToken,
    authorizeRole("SPONSOR"),
    getSponsorLeads
);

// Sponsor updates lead status
router.put(
    "/:lead_id",
    verifyToken,
    authorizeRole("SPONSOR"),
    updateLeadStatus
);

module.exports = router;