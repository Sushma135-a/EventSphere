const pool = require("../config/db");

// Sponsor views their leads
const getSponsorLeads = async (req, res) => {
    try {
        const sponsor_id = req.user.id;

        const result = await pool.query(
            `SELECT
                sl.id,
                sl.lead_name,
                sl.lead_email,
                sl.lead_phone,
                sl.company_name,
                sl.lead_status,
                sl.created_at
             FROM sponsor_leads sl
             JOIN sponsorship_applications sa
                ON sl.application_id = sa.id
             WHERE sa.sponsor_id = $1
             ORDER BY sl.created_at DESC`,
            [sponsor_id]
        );

        res.status(200).json({
            message: "Sponsor leads fetched successfully.",
            leads: result.rows
        });

    } catch (error) {
        console.error("Sponsor leads error:", error);

        res.status(500).json({
            message: "Unable to fetch sponsor leads."
        });
    }
};

// Sponsor updates lead status
const updateLeadStatus = async (req, res) => {
    try {
        const { lead_id } = req.params;
        const { lead_status } = req.body;
        const sponsor_id = req.user.id;

        const allowedStatuses = [
            "NEW",
            "CONTACTED",
            "CONVERTED",
            "REJECTED"
        ];

        if (!allowedStatuses.includes(lead_status)) {
            return res.status(400).json({
                message: "Invalid lead status."
            });
        }

        const result = await pool.query(
            `UPDATE sponsor_leads sl
             SET lead_status = $1
             FROM sponsorship_applications sa
             WHERE sl.application_id = sa.id
             AND sl.id = $2
             AND sa.sponsor_id = $3
             RETURNING sl.*`,
            [lead_status, lead_id, sponsor_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Lead not found."
            });
        }

        res.status(200).json({
            message: "Lead status updated successfully.",
            lead: result.rows[0]
        });

    } catch (error) {
        console.error("Update lead error:", error);

        res.status(500).json({
            message: "Unable to update lead status."
        });
    }
};

module.exports = {
    getSponsorLeads,
    updateLeadStatus
};