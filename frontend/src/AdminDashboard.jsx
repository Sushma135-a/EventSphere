import { useState, useEffect } from "react";
import API_BASE_URL from "./api";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import "./admin-dashboard.css";

function AdminDashboard({ onLogout }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reportType, setReportType] = useState("");

  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  // Fetch Admin Overview
  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/admin-reports/overview`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load overview.");
        }

        setOverview(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setOverviewLoading(false);
      }
    };

    fetchOverview();
  }, []);

  // Fetch Reports
  const fetchReport = async (type) => {
    setLoading(true);
    setError("");
    setReport(null);
    setReportType(type);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/admin-reports/${type}/2`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load report.");
      }

      setReport(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <div>
          <h1>EventSphere Admin Dashboard</h1>
          <p>Welcome, Administrator!</p>
        </div>

        <button className="admin-logout" onClick={onLogout}>
          Logout
        </button>
      </header>

      <section className="admin-overview">
        <h2>Admin Overview</h2>

        {overviewLoading ? (
          <p>Loading dashboard statistics...</p>
        ) : overview ? (
          <div className="overview-cards">
            <div className="overview-card">
              <h3>Total Events</h3>
              <p>{overview.total_events}</p>
            </div>

            <div className="overview-card">
              <h3>Total Users</h3>
              <p>{overview.total_users}</p>
            </div>

            <div className="overview-card">
              <h3>Tickets Sold</h3>
              <p>{overview.total_tickets_sold}</p>
            </div>

            <div className="overview-card">
              <h3>Total Revenue</h3>
              <p>
                ₹{Number(overview.total_revenue).toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        ) : (
          <p>Unable to load dashboard statistics.</p>
        )}

        <div className="admin-buttons">
          <button onClick={() => fetchReport("sales-velocity")}>
            Sales Velocity Report
          </button>

          <button onClick={() => fetchReport("attendance")}>
            Attendance Report
          </button>
        </div>
      </section>

      <section className="admin-report">
        {loading && <p>Loading report...</p>}

        {error && <p className="admin-error">{error}</p>}

        {report && (
          <>
            <h2>
              {reportType === "sales-velocity"
                ? "Sales Velocity Report"
                : "Attendance Report"}
            </h2>

            {reportType === "sales-velocity" && (
              <div className="admin-chart">
                <h3>Daily Ticket Sales</h3>

                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={report.daily_sales || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="sale_date" />
                    <YAxis />
                    <Tooltip />

                    <Bar
                      dataKey="tickets_sold"
                      fill="#38bdf8"
                      name="Tickets Sold"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {reportType === "attendance" && (
              <div className="admin-chart">
                <h3>Attendance Overview - {report.event?.event_name}</h3>

                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={[
                      {
                        category: "Checked In",
                        bookings: Number(report.checked_in_bookings)
                      },
                      {
                        category: "Pending",
                        bookings: Number(report.pending_bookings)
                      }
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="category" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />

                    <Bar
                      dataKey="bookings"
                      fill="#38bdf8"
                      name="Bookings"
                    />
                  </BarChart>
                </ResponsiveContainer>

                <div className="attendance-summary">
                  <p>Total Bookings: {report.total_bookings}</p>
                  <p>Total Tickets: {report.total_tickets}</p>
                  <p>Checked In: {report.checked_in_bookings}</p>
                  <p>Pending: {report.pending_bookings}</p>
                  <p>Attendance: {report.attendance_percentage}%</p>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default AdminDashboard;