const pool = require("../config/db");

// Create sponsorship package (Organiser)
const createPackage = async (req, res) => {
    try {
        const {
            event_id,
            package_name,
            description,
            price,
            benefits,
            available_quantity
        } = req.body;

        if (!event_id || !package_name || price === undefined) {
            return res.status(400).json({
                message: "Event ID, package name and price are required."
            });
        }

        // Verify event belongs to organiser
        const event = await pool.query(
            `SELECT id FROM events
             WHERE id = $1 AND organiser_id = $2`,
            [event_id, req.user.id]
        );

        if (event.rows.length === 0) {
            return res.status(404).json({
                message: "Event not found or access denied."
            });
        }

        const result = await pool.query(
            `INSERT INTO sponsorship_packages
            (event_id, package_name, description, price, benefits, available_quantity)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *`,
            [
                event_id,
                package_name,
                description || null,
                price,
                benefits || null,
                available_quantity ?? 1
            ]
        );

        res.status(201).json({
            message: "Sponsorship package created successfully!",
            package: result.rows[0]
        });

    } catch (error) {
        console.error("Create package error:", error);

        res.status(500).json({
            message: "Server error while creating package."
        });
    }
};

// View all available sponsorship packages
const getPackages = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT sp.*, e.event_name
             FROM sponsorship_packages sp
             JOIN events e ON sp.event_id = e.id
             WHERE sp.available_quantity > 0
             ORDER BY sp.id DESC`
        );

        res.status(200).json({
            packages: result.rows
        });

    } catch (error) {
        console.error("Get packages error:", error);

        res.status(500).json({
            message: "Server error while fetching packages."
        });
    }
};
// Sponsor applies for a package
const applyForPackage = async (req, res) => {
    const { package_id } = req.body;
    const sponsor_id = req.user.id;

    if (!package_id) {
        return res.status(400).json({
            message: "Package ID is required."
        });
    }

    let client;

    try {
        client = await pool.connect();

        await client.query("BEGIN");

        const packageResult = await client.query(
            `SELECT * FROM sponsorship_packages
             WHERE id = $1
             FOR UPDATE`,
            [package_id]
        );

        if (packageResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Package not found."
            });
        }

        if (packageResult.rows[0].available_quantity <= 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Package is not available."
            });
        }

        const result = await client.query(
            `INSERT INTO sponsorship_applications
             (package_id, sponsor_id)
             VALUES ($1, $2)
             RETURNING *`,
            [package_id, sponsor_id]
        );

        await client.query(
            `UPDATE sponsorship_packages
             SET available_quantity = available_quantity - 1
             WHERE id = $1`,
            [package_id]
        );

        await client.query("COMMIT");

        res.status(201).json({
            message: "Sponsorship application submitted successfully!",
            application: result.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK");
        }

        if (error.code === "23505") {
            return res.status(400).json({
                message: "You have already applied for this package."
            });
        }

        console.error("Application error:", error);

        res.status(500).json({
            message: "Server error while applying."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};
// Sponsor views their applications
const getMyApplications = async (req, res) => {
    try {
        const sponsor_id = req.user.id;

        const result = await pool.query(
            `SELECT
                sa.id AS application_id,
                sa.application_status,
                sa.applied_at,
                sp.package_name,
                sp.price,
                e.event_name
             FROM sponsorship_applications sa
             JOIN sponsorship_packages sp
                ON sa.package_id = sp.id
             JOIN events e
                ON sp.event_id = e.id
             WHERE sa.sponsor_id = $1
             ORDER BY sa.applied_at DESC`,
            [sponsor_id]
        );

        res.status(200).json({
            applications: result.rows
        });

    } catch (error) {
        console.error("Get applications error:", error);
        res.status(500).json({
            message: "Server error while fetching applications."
        });
    }
};

// Organiser views applications for their events
const getOrganiserApplications = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                sa.id AS application_id,
                sa.application_status,
                sa.applied_at,
                sa.sponsor_id,
                u.full_name AS sponsor_name,
                u.email AS sponsor_email,
                sp.package_name,
                sp.price,
                sp.id AS package_id,
                e.event_name,
                e.id AS event_id
             FROM sponsorship_applications sa
             JOIN sponsorship_packages sp
                ON sa.package_id = sp.id
             JOIN events e
                ON sp.event_id = e.id
             JOIN users u
                ON sa.sponsor_id = u.id
             WHERE e.organiser_id = $1
             ORDER BY sa.applied_at DESC`,
            [req.user.id]
        );

        res.status(200).json({
            applications: result.rows
        });

    } catch (error) {
        console.error("Organiser applications error:", error);
        res.status(500).json({
            message: "Unable to fetch sponsor applications."
        });
    }
};
// Organiser approves or rejects sponsorship applications
const updateApplicationStatus = async (req, res) => {
    try {
        const { application_id, status } = req.body;
        const organiser_id = req.user.id;

        if (!application_id || !["APPROVED", "REJECTED"].includes(status)) {
            return res.status(400).json({
                message: "Valid application ID and status are required."
            });
        }

        const result = await pool.query(
            `UPDATE sponsorship_applications sa
             SET application_status = $1
             FROM sponsorship_packages sp, events e
             WHERE sa.package_id = sp.id
             AND sp.event_id = e.id
             AND sa.id = $2
             AND e.organiser_id = $3
             AND sa.application_status = 'PENDING'
             RETURNING sa.*`,
            [status, application_id, organiser_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Application not found or already processed."
            });
        }

        res.status(200).json({
            message: `Application ${status.toLowerCase()} successfully!`,
            application: result.rows[0]
        });

    } catch (error) {
        console.error("Update application error:", error);
        res.status(500).json({
            message: "Server error while updating application."
        });
    }
};
// Organiser creates sponsor deliverables
const createDeliverable = async (req, res) => {
    try {
        const { application_id, deliverable_name, description, due_date } = req.body;
        const organiser_id = req.user.id;

        if (!application_id || !deliverable_name) {
            return res.status(400).json({
                message: "Application ID and deliverable name are required."
            });
        }

        const application = await pool.query(
            `SELECT sa.id
             FROM sponsorship_applications sa
             JOIN sponsorship_packages sp ON sa.package_id = sp.id
             JOIN events e ON sp.event_id = e.id
             WHERE sa.id = $1
             AND e.organiser_id = $2
             AND sa.application_status = 'APPROVED'`,
            [application_id, organiser_id]
        );

        if (application.rows.length === 0) {
            return res.status(404).json({
                message: "Approved application not found."
            });
        }

        const result = await pool.query(
            `INSERT INTO sponsor_deliverables
             (application_id, deliverable_name, description, due_date)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [application_id, deliverable_name, description || null, due_date || null]
        );

        res.status(201).json({
            message: "Sponsor deliverable created successfully!",
            deliverable: result.rows[0]
        });

    } catch (error) {
        console.error("Create deliverable error:", error);
        res.status(500).json({
            message: "Server error while creating deliverable."
        });
    }
};
// Sponsor views assigned deliverables
const getMyDeliverables = async (req, res) => {
    try {
        const sponsor_id = req.user.id;

        const result = await pool.query(
            `SELECT
                sd.id AS deliverable_id,
                sd.deliverable_name,
                sd.description,
                sd.due_date,
                sd.deliverable_status,
                sa.id AS application_id,
                sp.package_name,
                e.event_name
             FROM sponsor_deliverables sd
             JOIN sponsorship_applications sa
                ON sd.application_id = sa.id
             JOIN sponsorship_packages sp
                ON sa.package_id = sp.id
             JOIN events e
                ON sp.event_id = e.id
             WHERE sa.sponsor_id = $1
             ORDER BY sd.due_date ASC`,
            [sponsor_id]
        );

        res.status(200).json({
            deliverables: result.rows
        });

    } catch (error) {
        console.error("Get deliverables error:", error);
        res.status(500).json({
            message: "Server error while fetching deliverables."
        });
    }
};
module.exports = {
    createPackage,
    getPackages,
    applyForPackage,
    getMyApplications,
    getOrganiserApplications,
    updateApplicationStatus,
    createDeliverable,
    getMyDeliverables
};