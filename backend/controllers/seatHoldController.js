const pool = require("../config/db");

// Create temporary ticket hold
const createSeatHold = async (req, res) => {
    const { ticket_id, quantity } = req.body;
    const user_id = req.user.id;

    if (!ticket_id || !quantity || quantity <= 0) {
        return res.status(400).json({
            message: "Ticket ID and valid quantity are required."
        });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Lock ticket row to prevent concurrent holds
        const ticketResult = await client.query(
            `SELECT * FROM tickets
             WHERE id = $1
             FOR UPDATE`,
            [ticket_id]
        );

        if (ticketResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Ticket not found."
            });
        }

        const ticket = ticketResult.rows[0];

        // Calculate active held quantity
        const holdResult = await client.query(
            `SELECT COALESCE(SUM(quantity), 0) AS held_quantity
             FROM ticket_holds
             WHERE ticket_id = $1
             AND hold_status = 'ACTIVE'
             AND hold_expires_at > CURRENT_TIMESTAMP`,
            [ticket_id]
        );

        const heldQuantity = Number(holdResult.rows[0].held_quantity);

        const availableQuantity =
            Number(ticket.available_quantity) - heldQuantity;

        if (quantity > availableQuantity) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Not enough tickets available."
            });
        }

        // Hold tickets for 10 minutes
        const result = await client.query(
            `INSERT INTO ticket_holds
            (ticket_id, user_id, quantity, hold_expires_at)
            VALUES ($1, $2, $3, CURRENT_TIMESTAMP + INTERVAL '10 minutes')
            RETURNING *`,
            [ticket_id, user_id, quantity]
        );

        await client.query("COMMIT");

        res.status(201).json({
            message: "Tickets held successfully for 10 minutes.",
            hold: result.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Seat hold error:", error);

        res.status(500).json({
            message: "Server error while holding tickets."
        });

    } finally {
        client.release();
    }
};

module.exports = {
    createSeatHold
};