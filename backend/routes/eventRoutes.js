const express = require("express");
const router = express.Router();

const {
    createEvent,
    getAllEvents,
    updateEvent,
    deleteEvent
} = require("../controllers/eventController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Anyone can view events
router.get("/", getAllEvents);

// Only organisers can create events
router.post("/", verifyToken, authorizeRole("ORGANISER"), createEvent);

// Only organisers can update events
router.put("/:id", verifyToken, authorizeRole("ORGANISER"), updateEvent);

// Only organisers can delete events
router.delete("/:id", verifyToken, authorizeRole("ORGANISER"), deleteEvent);

module.exports = router;