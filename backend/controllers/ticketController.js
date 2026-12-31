const pool = require("../config/db");

// Create a new ticket
const createTicket = async (req, res) => {
    try {
        const {
            event_id,
            ticket_name,
            description,
            price,
            total_quantity,
            sales_start,
            sales_end
        } = req.body;

        // Check required fields
        if (
            !event_id ||
            !ticket_name ||
            price === undefined ||
            total_quantity === undefined
        ) {
            return res.status(400).json({
                message: "Please provide all required ticket details."
            });
        }

        // Check whether the event belongs to this organiser
        const event = await pool.query(
            "SELECT id FROM events WHERE id = $1 AND organiser_id = $2",
            [event_id, req.user.id]
        );

        if (event.rows.length === 0) {
            return res.status(404).json({
                message: "Event not found or you are not its organiser."
            });
        }

        if (
            !Number.isFinite(Number(price)) ||
            Number(price) < 0 ||
            !Number.isInteger(Number(total_quantity)) ||
            Number(total_quantity) < 0
        ) {
            return res.status(400).json({
                message: "Enter a valid price and ticket quantity."
            });
        }

        // Insert ticket into database
        const result = await pool.query(
            `INSERT INTO tickets
            (event_id, ticket_name, description, price,
             total_quantity, available_quantity, sales_start, sales_end)
            VALUES ($1, $2, $3, $4, $5, $5, $6, $7)
            RETURNING *`,
            [
                event_id,
                ticket_name,
                description || null,
                price,
                total_quantity,
                sales_start || null,
                sales_end || null
            ]
        );

        res.status(201).json({
            message: "Ticket created successfully!",
            ticket: result.rows[0]
        });

    } catch (error) {
        console.error("Create ticket error:", error);

        res.status(500).json({
            message: "Server error while creating ticket."
        });
    }
};

// Get tickets for an event
const getTicketsByEvent = async (req, res) => {
    try {
        const { event_id } = req.params;

        const result = await pool.query(
            "SELECT * FROM tickets WHERE event_id = $1 ORDER BY id",
            [event_id]
        );

        res.status(200).json({
            tickets: result.rows
        });

    } catch (error) {
        console.error("Get tickets error:", error);

        res.status(500).json({
            message: "Server error while fetching tickets."
        });
    }
};

module.exports = {
    createTicket,
    getTicketsByEvent
};