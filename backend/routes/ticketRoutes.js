const express = require("express");
const router = express.Router();

const {
    createTicket,
    getTicketsByEvent
} = require("../controllers/ticketController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

router.post(
    "/",
    verifyToken,
    authorizeRole("ORGANISER"),
    createTicket
);

router.get("/event/:event_id", getTicketsByEvent);

module.exports = router;