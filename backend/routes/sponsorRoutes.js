const express = require("express");
const router = express.Router();

const {
    createPackage,
    getPackages,
    applyForPackage,
    getMyApplications,
    getOrganiserApplications,
    updateApplicationStatus,
    createDeliverable,
    getMyDeliverables
} = require("../controllers/sponsorController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Organiser creates sponsorship packages
router.post(
    "/packages",
    verifyToken,
    authorizeRole("ORGANISER"),
    createPackage
);

// Anyone can view available sponsorship packages
router.get(
    "/packages",
    getPackages
);

// Sponsor applies for a package
router.post(
    "/applications",
    verifyToken,
    authorizeRole("SPONSOR"),
    applyForPackage
);
// Sponsor views their applications
router.get(
    "/my-applications",
    verifyToken,
    authorizeRole("SPONSOR"),
    getMyApplications
);
// Organiser views sponsor applications
router.get(
    "/organiser-applications",
    verifyToken,
    authorizeRole("ORGANISER"),
    getOrganiserApplications
);
// Organiser approves or rejects sponsorship applications
router.put(
    "/applications/status",
    verifyToken,
    authorizeRole("ORGANISER"),
    updateApplicationStatus
);
// Organiser creates sponsor deliverables
router.post(
    "/deliverables",
    verifyToken,
    authorizeRole("ORGANISER"),
    createDeliverable
);
// Sponsor views assigned deliverables
router.get(
    "/my-deliverables",
    verifyToken,
    authorizeRole("SPONSOR"),
    getMyDeliverables
);
module.exports = router;