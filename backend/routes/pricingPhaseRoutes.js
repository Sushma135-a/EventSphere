const express = require("express");
const router = express.Router();

const {
    createPricingPhase,
    getPricingPhases
} = require("../controllers/pricingPhaseController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");
router.get("/test", (req, res) => {
    res.send("Pricing routes are working!");
});
// Organiser creates a pricing phase
router.post(
    "/",
    verifyToken,
    authorizeRole("ORGANISER"),
    createPricingPhase
);

// View pricing phases
router.get(
    "/ticket/:ticket_id",
    getPricingPhases
);

module.exports = router;