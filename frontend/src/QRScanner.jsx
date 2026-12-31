import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import API_BASE_URL from "./api";

function QRScanner({ onClose }) {
    const scannerRef = useRef(null);
    const scannedRef = useRef(false);

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        scannerRef.current = new Html5Qrcode("qr-reader");

        return () => {
            if (scannerRef.current?.isScanning) {
                scannerRef.current.stop().catch(console.error);
            }
        };
    }, []);

    const startScanner = async () => {
        try {
            setMessage("Starting camera...");

            await scannerRef.current.start(
                { facingMode: "environment" },
                {
                    fps: 10,
                    qrbox: { width: 250, height: 250 }
                },
                async (decodedText) => {
                    if (scannedRef.current) return;

                    scannedRef.current = true;
                    setLoading(true);
                    setMessage("QR detected. Verifying ticket...");

                    try {
                        await scannerRef.current.stop();

                        const response = await fetch(
                            `${API_BASE_URL}/api/bookings/check-in`,
                            {
                                method: "POST",
                                headers: {
                                    "Content-Type": "application/json",
                                    Authorization: `Bearer ${localStorage.getItem("token")}`
                                },
                                body: JSON.stringify({
                                    qr_token: decodedText
                                })
                            }
                        );

                        const data = await response.json();

                        setMessage(
                            response.ok
                                ? "✅ " + data.message
                                : "❌ " + data.message
                        );
                    } catch (error) {
                        setMessage("Check-in failed. Please try again.");
                    } finally {
                        setLoading(false);
                    }
                }
            );

            setMessage("Camera ready. Scan an attendee QR ticket.");
        } catch (error) {
            setMessage("Unable to start camera. Please allow camera permission.");
        }
    };

    return (
        <div className="qr-scanner-container">
            <h2>Attendee QR Scanner</h2>

            <div id="qr-reader" style={{ width: "100%" }}></div>

            <p>{message}</p>

            <button onClick={startScanner} disabled={loading}>
                Start Scanner
            </button>

            <button onClick={onClose}>
                Close Scanner
            </button>
        </div>
    );
}

export default QRScanner;