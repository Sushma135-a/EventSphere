const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    getUserProfile,
    updateUserProfile,
    changePassword
} = require("../controllers/userController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Registration and Login
router.post("/register", registerUser);
router.post("/login", loginUser);

// Organiser Profile Management
router.get(
    "/profile",
    verifyToken,
    authorizeRole("ORGANISER"),
    getUserProfile
);

router.put(
    "/profile",
    verifyToken,
    authorizeRole("ORGANISER"),
    updateUserProfile
);

router.put(
    "/change-password",
    verifyToken,
    authorizeRole("ORGANISER"),
    changePassword
);

module.exports = router;