const pool = require("../config/db");

// Sync offline scans when internet connection returns
const syncOfflineScans = async (req, res) => {
    const client = await pool.connect();

    try {
        const { scans } = req.body;
        const scanned_by = req.user.id;

        if (!Array.isArray(scans) || scans.length === 0) {
            return res.status(400).json({
                message: "Scans are required."
            });
        }

        await client.query("BEGIN");

        const results = [];

        for (const scan of scans) {
            const { scan_id, qr_token } = scan;

            if (!scan_id || !qr_token) {
                results.push({
                    scan_id,
                    status: "REJECTED",
                    message: "Scan ID and QR token are required."
                });
                continue;
            }

            // Prevent duplicate offline scan IDs
            const existingScan = await client.query(
                `SELECT id FROM offline_checkin_scans
                 WHERE scan_id = $1`,
                [scan_id]
            );

            if (existingScan.rows.length > 0) {
                results.push({
                    scan_id,
                    status: "REJECTED",
                    message: "Duplicate scan."
                });
                continue;
            }

            // Validate ticket
            const booking = await client.query(
                `SELECT id, checked_in
                 FROM bookings
                 WHERE qr_token = $1
                 AND booking_status = 'CONFIRMED'
                 FOR UPDATE`,
                [qr_token]
            );

            if (booking.rows.length === 0 || booking.rows[0].checked_in) {
                await client.query(
                    `INSERT INTO offline_checkin_scans
                     (scan_id, booking_id, scanned_by, sync_status)
                     VALUES ($1, $2, $3, 'REJECTED')`,
                    [scan_id, booking.rows[0]?.id || null, scanned_by]
                );

                results.push({
                    scan_id,
                    status: "REJECTED",
                    message: "Invalid ticket or ticket already checked in."
                });

                continue;
            }

            // Mark ticket as checked in
            await client.query(
                `UPDATE bookings
                 SET checked_in = TRUE
                 WHERE id = $1`,
                [booking.rows[0].id]
            );

            // Save synced scan
            await client.query(
                `INSERT INTO offline_checkin_scans
                 (scan_id, booking_id, scanned_by, sync_status)
                 VALUES ($1, $2, $3, 'SYNCED')`,
                [scan_id, booking.rows[0].id, scanned_by]
            );

            results.push({
                scan_id,
                status: "SYNCED",
                message: "Ticket checked in successfully."
            });
        }

        await client.query("COMMIT");

        res.status(200).json({
            message: "Offline scans processed.",
            results
        });

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Offline check-in error:", error);

        res.status(500).json({
            message: "Server error."
        });

    } finally {
        client.release();
    }
};

module.exports = { syncOfflineScans };