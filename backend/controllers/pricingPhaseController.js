const pool = require("../config/db");

// Organiser creates a pricing phase
const createPricingPhase = async (req, res) => {
    try {
        const {
            ticket_id,
            phase_name,
            price,
            start_date,
            end_date
        } = req.body;

        if (!ticket_id || !phase_name || price === undefined || !start_date || !end_date) {
            return res.status(400).json({
                message: "All fields are required."
            });
        }

        if (Number(price) < 0 || new Date(end_date) <= new Date(start_date)) {
            return res.status(400).json({
                message: "Invalid price or date range."
            });
        }

        // Verify ticket belongs to this organiser
        const ticket = await pool.query(
            `SELECT t.id
             FROM tickets t
             JOIN events e ON t.event_id = e.id
             WHERE t.id = $1 AND e.organiser_id = $2`,
            [ticket_id, req.user.id]
        );

        if (ticket.rows.length === 0) {
            return res.status(404).json({
                message: "Ticket not found or access denied."
            });
        }

        const result = await pool.query(
            `INSERT INTO ticket_pricing_phases
             (ticket_id, phase_name, price, start_date, end_date)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [ticket_id, phase_name, price, start_date, end_date]
        );

        res.status(201).json({
            message: "Pricing phase created successfully.",
            phase: result.rows[0]
        });

    } catch (error) {
        console.error("Pricing phase error:", error);
        res.status(500).json({
            message: "Server error."
        });
    }
};

// View pricing phases for a ticket
const getPricingPhases = async (req, res) => {
    try {
        const { ticket_id } = req.params;

        const result = await pool.query(
            `SELECT *
             FROM ticket_pricing_phases
             WHERE ticket_id = $1
             ORDER BY start_date ASC`,
            [ticket_id]
        );

        res.status(200).json(result.rows);

    } catch (error) {
        console.error("Get pricing phases error:", error);
        res.status(500).json({
            message: "Server error."
        });
    }
};

module.exports = {
    createPricingPhase,
    getPricingPhases
};