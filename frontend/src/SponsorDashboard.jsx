import { useEffect, useState } from "react";
import API_BASE_URL from "./api";
import "./sponsor-dashboard.css";

function SponsorDashboard({ onLogout }) {
  const [packages, setPackages] = useState([]);
  const [applications, setApplications] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("token");

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [p, a, d] = await Promise.all([
        fetch(`${API_BASE_URL}/api/sponsors/packages`),
        fetch(`${API_BASE_URL}/api/sponsors/my-applications`, {
          headers,
        }),
        fetch(`${API_BASE_URL}/api/sponsors/my-deliverables`, {
          headers,
        }),
      ]);

      const packageData = await p.json();
      const applicationData = await a.json();
      const deliverableData = await d.json();

      if (!p.ok || !a.ok || !d.ok) {
        throw new Error("Unable to load sponsor dashboard.");
      }

      setPackages(
        Array.isArray(packageData)
          ? packageData
          : packageData.packages || []
      );

      setApplications(
        Array.isArray(applicationData)
          ? applicationData
          : applicationData.applications || []
      );

      setDeliverables(
        Array.isArray(deliverableData)
          ? deliverableData
          : deliverableData.deliverables || []
      );
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const applyForPackage = async (packageId) => {
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/sponsors/applications`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({ package_id: packageId }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Application failed.");
      }

      setMessage(data.message || "Application submitted successfully!");
      loadDashboard();
    } catch (error) {
      setMessage(error.message);
    }
  };

  if (loading) {
    return <div className="sponsor-dashboard">Loading Sponsor Dashboard...</div>;
  }

  return (
    <div className="sponsor-dashboard">
      <header className="sponsor-header">
        <div>
          <h1>EventSphere Sponsor Portal</h1>
          <p>Welcome to your Sponsor Dashboard</p>
        </div>
        <button onClick={onLogout}>Logout</button>
      </header>

      {message && <p className="sponsor-message">{message}</p>}

      <section className="sponsor-stats">
        <div>
          <h3>Available Packages</h3>
          <p>{packages.length}</p>
        </div>
        <div>
          <h3>My Applications</h3>
          <p>{applications.length}</p>
        </div>
        <div>
          <h3>Deliverables</h3>
          <p>{deliverables.length}</p>
        </div>
      </section>

      <section className="sponsor-section">
        <h2>Available Sponsorship Packages</h2>

        {packages.length === 0 && <p>No packages available.</p>}

        <div className="sponsor-grid">
          {packages.map((item) => (
            <div className="sponsor-card" key={item.id}>
              <h3>{item.package_name || item.name}</h3>
              <p>{item.description}</p>
              <p>Price: ₹{item.price || item.amount}</p>

              <button onClick={() => applyForPackage(item.id)}>
                Apply Now
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="sponsor-section">
        <h2>My Applications</h2>

        {applications.length === 0 && <p>No applications submitted yet.</p>}

        {applications.map((item) => (
          <div className="sponsor-card" key={item.id}>
            <p>Application ID: {item.id}</p>
            <p>Package: {item.package_name || item.name || item.package_id}</p>
            <p>Status: {item.status || item.application_status}</p>
          </div>
        ))}
      </section>

      <section className="sponsor-section">
        <h2>My Deliverables</h2>

        {deliverables.length === 0 && <p>No deliverables assigned yet.</p>}

        {deliverables.map((item) => (
          <div className="sponsor-card" key={item.id}>
            <h3>{item.title || item.deliverable_name}</h3>
            <p>{item.description}</p>
            <p>Status: {item.status || item.deliverable_status}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

export default SponsorDashboard;