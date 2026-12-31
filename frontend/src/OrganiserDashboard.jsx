import React, { useEffect, useState } from "react";
import QRScanner from "./QRScanner";
import "./OrganiserDashboard.css";
import "./dashboard.css";
function OrganiserDashboard({ onLogout }) {

  const [events, setEvents] = useState([]);
  const [showSponsorManagement, setShowSponsorManagement] = useState(false);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [report, setReport] = useState([]);

  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);

  const [eventForm, setEventForm] = useState({
    event_name: "",
    description: "",
    venue: "",
    event_date: "",
    capacity: ""
  });

  const [eventMessage, setEventMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportError, setReportError] = useState("");
  // ORGANISER PROFILE
const [showProfile, setShowProfile] = useState(false);
const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    role: ""
});

const [profileForm, setProfileForm] = useState({
    full_name: "",
    email: ""
});

const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: ""
});

const [profileMessage, setProfileMessage] = useState("");
const [passwordMessage, setPasswordMessage] = useState("");
// NOTIFICATIONS
const [notifications, setNotifications] = useState([]);
const [showNotifications, setShowNotifications] = useState(false);
const [showQRScanner, setShowQRScanner] = useState(false);
  const token = localStorage.getItem("token");
  // SPONSOR MANAGEMENT
const [sponsorPackages, setSponsorPackages] = useState([]);
const [sponsorApplications, setSponsorApplications] = useState([]);
const [sponsorMessage, setSponsorMessage] = useState("");

const [packageForm, setPackageForm] = useState({
    event_id: "",
    package_name: "",
    description: "",
    price: "",
    benefits: "",
    available_quantity: 1
});

const [deliverableForm, setDeliverableForm] = useState({
    application_id: "",
    deliverable_name: "",
    description: "",
    due_date: ""
});

// LOAD SPONSOR APPLICATIONS
const loadSponsorApplications = async () => {
    try {
        const response = await fetch(
            "http://localhost:5000/api/sponsors/organiser-applications",
            {
                headers: { Authorization: `Bearer ${token}` }
            }
        );

        const data = await response.json();

        if (!response.ok) throw new Error(data.message);

        setSponsorApplications(data.applications || []);
    } catch (error) {
        setSponsorMessage(error.message);
    }
};

// CREATE SPONSORSHIP PACKAGE
const handleCreatePackage = async (e) => {
    e.preventDefault();

    try {
        const response = await fetch(
            "http://localhost:5000/api/sponsors/packages",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...packageForm,
                    event_id: Number(packageForm.event_id),
                    price: Number(packageForm.price),
                    available_quantity: Number(packageForm.available_quantity)
                })
            }
        );

        const data = await response.json();

        if (!response.ok) throw new Error(data.message);

        setSponsorMessage("Sponsorship package created successfully!");

        setPackageForm({
            event_id: "",
            package_name: "",
            description: "",
            price: "",
            benefits: "",
            available_quantity: 1
        });
    } catch (error) {
        setSponsorMessage(error.message);
    }
};

// APPROVE OR REJECT APPLICATION
const handleSponsorStatus = async (applicationId, status) => {
    try {
        const response = await fetch(
            "http://localhost:5000/api/sponsors/applications/status",
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    application_id: applicationId,
                    status
                })
            }
        );

        const data = await response.json();

        if (!response.ok) throw new Error(data.message);

        setSponsorMessage(data.message);
        loadSponsorApplications();
    } catch (error) {
        setSponsorMessage(error.message);
    }
};

// ASSIGN DELIVERABLE
const handleCreateDeliverable = async (e) => {
    e.preventDefault();

    try {
        const response = await fetch(
            "http://localhost:5000/api/sponsors/deliverables",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(deliverableForm)
            }
        );

        const data = await response.json();

        if (!response.ok) throw new Error(data.message);

        setSponsorMessage("Sponsor deliverable assigned successfully!");

        setDeliverableForm({
            application_id: "",
            deliverable_name: "",
            description: "",
            due_date: ""
        });
    } catch (error) {
        setSponsorMessage(error.message);
    }
};
// OPEN ORGANISER PROFILE
const handleOpenProfile = async () => {
    try {
        const response = await fetch("http://localhost:5000/api/users/profile", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Unable to load profile");
            return;
        }

        const userData = data.user || data.profile || data;

        setProfile(userData);
        setProfileForm({
            full_name: userData.full_name || "",
            email: userData.email || ""
        });

        setShowProfile(true);
        setProfileMessage("");
        setPasswordMessage("");

    } catch (error) {
        alert("Server connection error");
    }
};


// HANDLE PROFILE INPUT
const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfileForm({
        ...profileForm,
        [name]: value
    });
};


// UPDATE PROFILE
const handleUpdateProfile = async (e) => {
    e.preventDefault();

    try {
        const response = await fetch("http://localhost:5000/api/users/profile", {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(profileForm)
        });

        const data = await response.json();

        if (!response.ok) {
            setProfileMessage(data.message || "Profile update failed");
            return;
        }

        const userData = data.user || data.profile || data;

        setProfile(userData);
        setProfileForm({
            full_name: userData.full_name || profileForm.full_name,
            email: userData.email || profileForm.email
        });

        localStorage.setItem("user", JSON.stringify(userData));

        setProfileMessage(data.message || "Profile updated successfully!");

    } catch (error) {
        setProfileMessage("Server connection error");
    }
};


// HANDLE PASSWORD INPUT
const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswordForm({
        ...passwordForm,
        [name]: value
    });
};


// CHANGE PASSWORD
const handleChangePassword = async (e) => {
    e.preventDefault();

    try {
        const response = await fetch("http://localhost:5000/api/users/change-password", {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(passwordForm)
        });

        const data = await response.json();

        if (!response.ok) {
            setPasswordMessage(data.message || "Password change failed");
            return;
        }

        setPasswordMessage(data.message || "Password changed successfully!");

        setPasswordForm({
            currentPassword: "",
            newPassword: ""
        });

    } catch (error) {
        setPasswordMessage("Server connection error");
    }
};
  // FORM CHANGE
  const handleEventChange = (e) => {
    setEventForm({
      ...eventForm,
      [e.target.name]: e.target.value
    });
  };

  // RESET FORM
  const resetEventForm = () => {
    setEventForm({
      event_name: "",
      description: "",
      venue: "",
      event_date: "",
      capacity: ""
    });

    setEditingEventId(null);
    setShowEventForm(false);
  };

  // CREATE OR UPDATE EVENT
  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setEventMessage("");

    try {
      const response = await fetch(
        editingEventId
          ? `http://localhost:5000/api/events/${editingEventId}`
          : "http://localhost:5000/api/events",
        {
          method: editingEventId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            ...eventForm,
            capacity: Number(eventForm.capacity)
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Event operation failed");
      }

      if (editingEventId) {
        setEvents((previousEvents) =>
          previousEvents.map((event) =>
            event.id === data.event.id ? data.event : event
          )
        );

        setEventMessage("Event updated successfully!");
      } else {
        setEvents((previousEvents) => [
          data.event,
          ...previousEvents
        ]);

        setEventMessage("Event created successfully!");
      }

      resetEventForm();

    } catch (err) {
      setEventMessage(err.message);
    }
  };

  // EDIT EVENT
  const handleEditEvent = (event) => {
    setEditingEventId(event.id);

    const eventDate = new Date(event.event_date);

    eventDate.setMinutes(
      eventDate.getMinutes() - eventDate.getTimezoneOffset()
    );

    setEventForm({
      event_name: event.event_name,
      description: event.description || "",
      venue: event.venue,
      event_date: eventDate.toISOString().slice(0, 16),
      capacity: event.capacity
    });

    setShowEventForm(true);
    setEventMessage("");
  };

  // DELETE EVENT
  const handleDeleteEvent = async (eventId) => {

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this event?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/events/${eventId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete event");
      }

      setEvents((previousEvents) =>
        previousEvents.filter(
          (event) => String(event.id) !== String(eventId)
        )
      );

      setEventMessage("Event deleted successfully!");

    } catch (err) {
      setEventMessage(err.message);
    }
  };
  // UPDATE EVENT STATUS
const handleStatusChange = async (eventId, newStatus) => {
    try {
        const response = await fetch(
            `http://localhost:5000/api/events/${eventId}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to update status");
        }

        setEvents((previousEvents) =>
            previousEvents.map((event) =>
                String(event.id) === String(eventId)
                    ? { ...event, status: newStatus }
                    : event
            )
        );

        setEventMessage("Event status updated successfully!");

    } catch (err) {
        setEventMessage(err.message);
    }
};

  // FETCH DASHBOARD DATA
  useEffect(() => {

    const fetchDashboardData = async () => {

      try {
        const eventResponse = await fetch(
          "http://localhost:5000/api/events",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!eventResponse.ok) {
          throw new Error("Unable to fetch events");
        }

        const eventData = await eventResponse.json();

        setEvents(
          Array.isArray(eventData)
            ? eventData
            : eventData.events || []
        );

      } catch (err) {
        setError(err.message);

      } finally {
        setLoading(false);
      }

      try {
        const reportResponse = await fetch(
          "http://localhost:5000/api/reports/ticket-sales",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!reportResponse.ok) {
          throw new Error("Unable to fetch sales report");
        }

        const reportData = await reportResponse.json();

        setReport(reportData.report || []);

      } catch (err) {
        setReportError(err.message);
      }
    };

    fetchDashboardData();

  }, [token]);

  // FETCH ORGANISER NOTIFICATIONS
useEffect(() => {
    const fetchNotifications = async () => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/notifications",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.ok) {
                setNotifications(data.notifications || []);
            }

        } catch (error) {
            console.error("Notification fetch error:", error);
        }
    };

    fetchNotifications();

    const interval = setInterval(fetchNotifications, 30000);

    return () => clearInterval(interval);
}, [token]);

// FILTER EVENTS BY STATUS
// FILTER AND SEARCH EVENTS
const filteredEvents = events.filter((event) => {
    const matchesStatus =
        statusFilter === "ALL" ||
        (event.status || "UPCOMING") === statusFilter;

    const matchesSearch =
        event.event_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.venue.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesStatus && matchesSearch;
});
  // TOTAL BOOKINGS
  const totalBookings = report.reduce(
    (total, item) =>
      total + Number(item.total_bookings || 0),
    0
  );

  // TOTAL REVENUE
  const totalRevenue = report.reduce(
    (total, item) =>
      total + Number(item.total_revenue || 0),
    0
  );

  return (
    <div className="organiser-dashboard">

      <header className="organiser-header">
        <h1>EventSphere</h1>

        <div>
          <span>Organiser Dashboard</span>
          <button
    type="button"
    className="qr-scanner-btn"
    onClick={() => setShowQRScanner(true)}
>
    📷 Scan Attendee QR
</button>
        <button
    type="button"
    className="profile-btn"
    onClick={handleOpenProfile}
>
    My Profile
</button>
<button
    type="button"
    className="notification-btn"
    onClick={() => setShowNotifications(!showNotifications)}
>
    🔔 Notifications

    <span className="notification-count">
        {notifications.filter((n) => !n.is_read).length}
    </span>
</button>
          <button
            onClick={onLogout}
            className="organiser-logout"
          >

            Logout
          </button>
        </div>
      </header>

      <main className="organiser-main">
        {showQRScanner && (
    <QRScanner
        onClose={() => setShowQRScanner(false)}
    />
)}
        {showNotifications && (
    <section className="notifications-panel">

        <div className="notifications-heading">
            <h2>Notifications 🔔</h2>

            <button
                type="button"
                onClick={() => setShowNotifications(false)}
            >
                Close
            </button>
        </div>

        {notifications.length === 0 ? (
            <p>No notifications available.</p>
        ) : (
            notifications.map((notification) => (
                <div
                    className={`notification-card ${
                        notification.is_read ? "read" : "unread"
                    }`}
                    key={notification.id}
                >
                    <h3>{notification.title}</h3>

                    <p>{notification.message}</p>

                    <small>
                        {new Date(notification.created_at).toLocaleString("en-IN")}
                    </small>

                    {!notification.is_read && (
                        <button
                            type="button"
                            onClick={async () => {
                                try {
                                    const response = await fetch(
                                        `http://localhost:5000/api/notifications/${notification.id}/read`,
                                        {
                                            method: "PUT",
                                            headers: {
                                                Authorization: `Bearer ${token}`
                                            }
                                        }
                                    );

                                    if (response.ok) {
                                        setNotifications((previous) =>
                                            previous.map((item) =>
                                                item.id === notification.id
                                                    ? { ...item, is_read: true }
                                                    : item
                                            )
                                        );
                                    }
                                } catch (error) {
                                    console.error(error);
                                }
                            }}
                        >
                            Mark as Read
                        </button>
                    )}
                </div>
            ))
        )}

    </section>
)}
        {showProfile && (
    <section className="organiser-profile">

        <div className="profile-heading">
            <h2>My Profile</h2>

            <button
                type="button"
                onClick={() => setShowProfile(false)}
            >
                Close
            </button>
        </div>

        {profileMessage && (
            <p className="profile-message">{profileMessage}</p>
        )}

        <form onSubmit={handleUpdateProfile}>

            <label>Full Name</label>
            <input
                type="text"
                name="full_name"
                value={profileForm.full_name}
                onChange={handleProfileChange}
                required
            />

            <label>Email</label>
            <input
                type="email"
                name="email"
                value={profileForm.email}
                onChange={handleProfileChange}
                required
            />

            <button type="submit">Save Profile</button>

        </form>

        <hr />

        <h3>Change Password</h3>

        {passwordMessage && (
            <p className="profile-message">{passwordMessage}</p>
        )}

        <form onSubmit={handleChangePassword}>

            <label>Current Password</label>
            <input
                type="password"
                name="currentPassword"
                value={passwordForm.currentPassword}
                onChange={handlePasswordChange}
                required
            />

            <label>New Password</label>
            <input
                type="password"
                name="newPassword"
                value={passwordForm.newPassword}
                onChange={handlePasswordChange}
                minLength="8"
                required
            />

            <button type="submit">Change Password</button>

        </form>

    </section>
)}

        <div className="organiser-welcome">
          <div>
            <h2>Welcome, Organiser!</h2>
            <p>Manage your events from one place.</p>
          </div>

          <button
            className="create-event-btn"
            onClick={() => {
              resetEventForm();
              setShowEventForm(true);
            }}
          >
            + Create New Event
          </button>
        </div>

        {/* SUCCESS OR ERROR MESSAGE */}
        {eventMessage && (
          <p className="organiser-error">
            {eventMessage}
          </p>
        )}

        {/* CREATE / EDIT EVENT FORM */}
        {showEventForm && (
          <section className="create-event-form">

            <h2>
              {editingEventId ? "Edit Event" : "Create New Event"}
            </h2>

            <form onSubmit={handleCreateEvent}>

              <label>Event Name</label>
              <input
                type="text"
                name="event_name"
                value={eventForm.event_name}
                onChange={handleEventChange}
                required
              />

              <label>Description</label>
              <textarea
                name="description"
                value={eventForm.description}
                onChange={handleEventChange}
              />

              <label>Venue</label>
              <input
                type="text"
                name="venue"
                value={eventForm.venue}
                onChange={handleEventChange}
                required
              />

              <label>Event Date</label>
              <input
                type="datetime-local"
                name="event_date"
                value={eventForm.event_date}
                onChange={handleEventChange}
                required
              />

              <label>Capacity</label>
              <input
                type="number"
                name="capacity"
                min="1"
                value={eventForm.capacity}
                onChange={handleEventChange}
                required
              />

              <div className="create-event-actions">

                <button type="submit">
                  {editingEventId ? "Update Event" : "Create Event"}
                </button>

                <button
                  type="button"
                  onClick={resetEventForm}
                >
                  Cancel
                </button>

              </div>

            </form>
          </section>
        )}
{/* SPONSOR MANAGEMENT BUTTON */}
<div className="sponsor-toggle-container">
    <button
        type="button"
        className="sponsor-toggle-btn"
        onClick={() => {
            const opening = !showSponsorManagement;
            setShowSponsorManagement(opening);

            if (opening) {
                loadSponsorApplications();
            }
        }}
    >
        🤝 Sponsor Management
        {showSponsorManagement ? " ▲" : " ▼"}
    </button>
</div>

{/* SPONSOR MANAGEMENT CONTENT */}
{showSponsorManagement && (
    <section className="sponsor-management">

        <h2>🤝 Sponsor Management</h2>

        {sponsorMessage && (
            <p className="sponsor-message">{sponsorMessage}</p>
        )}

        {/* CREATE SPONSORSHIP PACKAGE */}
<div className="sponsor-admin-card">
    <h3>Create Sponsorship Package</h3>

    <form onSubmit={handleCreatePackage}>
        <label>Select Event</label>
        <select
            value={packageForm.event_id}
            onChange={(e) => setPackageForm({
                ...packageForm,
                event_id: e.target.value
            })}
            required
        >
            <option value="">Choose Event</option>
            {events.map(event => (
                <option key={event.id} value={event.id}>
                    {event.event_name}
                </option>
            ))}
        </select>

        <label>Package Name</label>
        <input
            value={packageForm.package_name}
            onChange={(e) => setPackageForm({
                ...packageForm,
                package_name: e.target.value
            })}
            placeholder="Platinum / Gold / Silver"
            required
        />

        <label>Description</label>
        <textarea
            value={packageForm.description}
            onChange={(e) => setPackageForm({
                ...packageForm,
                description: e.target.value
            })}
        />

        <label>Price (₹)</label>
        <input
            type="number"
            min="1"
            value={packageForm.price}
            onChange={(e) => setPackageForm({
                ...packageForm,
                price: e.target.value
            })}
            required
        />

        <label>Benefits</label>
        <textarea
            value={packageForm.benefits}
            onChange={(e) => setPackageForm({
                ...packageForm,
                benefits: e.target.value
            })}
            placeholder="Logo display, promotional stall..."
        />

        <label>Available Quantity</label>
        <input
            type="number"
            min="1"
            value={packageForm.available_quantity}
            onChange={(e) => setPackageForm({
                ...packageForm,
                available_quantity: e.target.value
            })}
            required
        />

        <button type="submit">Create Package</button>
    </form>
</div>

{/* SPONSOR APPLICATIONS */}
<div className="sponsor-admin-card">
    <h3>Sponsor Applications</h3>

    <button type="button" onClick={loadSponsorApplications}>
        Refresh Applications
    </button>

    {sponsorApplications.length === 0 ? (
        <p>No sponsor applications found.</p>
    ) : (
        sponsorApplications.map(application => (
            <div
                className="sponsor-application-card"
                key={application.application_id}
            >
                <h4>{application.sponsor_name}</h4>
                <p>Email: {application.sponsor_email}</p>
                <p>Event: {application.event_name}</p>
                <p>Package: {application.package_name}</p>
                <p>Price: ₹{application.price}</p>
                <p>Status: {application.application_status}</p>

                {application.application_status === "PENDING" && (
                    <>
                        <button
                            type="button"
                            onClick={() => handleSponsorStatus(
                                application.application_id,
                                "APPROVED"
                            )}
                        >
                            Approve
                        </button>

                        <button
                            type="button"
                            onClick={() => handleSponsorStatus(
                                application.application_id,
                                "REJECTED"
                            )}
                        >
                            Reject
                        </button>
                    </>
                )}
            </div>
        ))
    )}
</div>

{/* ASSIGN SPONSOR DELIVERABLES */}
<div className="sponsor-admin-card">
    <h3>Assign Sponsor Deliverables</h3>

    <form onSubmit={handleCreateDeliverable}>
        <label>Approved Sponsor Application</label>

        <select
            value={deliverableForm.application_id}
            onChange={(e) => setDeliverableForm({
                ...deliverableForm,
                application_id: e.target.value
            })}
            required
        >
            <option value="">Select Approved Application</option>

            {sponsorApplications
                .filter(app => app.application_status === "APPROVED")
                .map(app => (
                    <option
                        key={app.application_id}
                        value={app.application_id}
                    >
                        {app.sponsor_name} - {app.event_name}
                    </option>
                ))}
        </select>

        <label>Deliverable Name</label>
        <input
            value={deliverableForm.deliverable_name}
            onChange={(e) => setDeliverableForm({
                ...deliverableForm,
                deliverable_name: e.target.value
            })}
            placeholder="Company logo display"
            required
        />

        <label>Description</label>
        <textarea
            value={deliverableForm.description}
            onChange={(e) => setDeliverableForm({
                ...deliverableForm,
                description: e.target.value
            })}
        />

        <label>Due Date</label>
        <input
            type="date"
            value={deliverableForm.due_date}
            onChange={(e) => setDeliverableForm({
                ...deliverableForm,
                due_date: e.target.value
            })}
        />

        <button type="submit">Assign Deliverable</button>
    </form>
</div>

    </section>
)}
        {/* DASHBOARD STATISTICS */}
        <div className="organiser-stats">

          <div className="organiser-stat-card">
            <h3>{events.length}</h3>
            <p>Total Events</p>
          </div>

          <div className="organiser-stat-card">
            <h3>{reportError ? "--" : totalBookings}</h3>
            <p>Total Bookings</p>
          </div>

          <div className="organiser-stat-card">
            <h3>
              {reportError
                ? "--"
                : `₹${totalRevenue.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })}`}
            </h3>
            <p>Total Revenue</p>
          </div>

        </div>

        {/* MY EVENTS */}
        <section className="organiser-events">
          <div className="event-search">
    <input
        type="text"
        placeholder="Search events by name or venue..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
    />
</div>
          <div className="event-filter-buttons">
    {["ALL", "UPCOMING", "ONGOING", "COMPLETED", "CANCELLED"].map((status) => (
        <button
            key={status}
            className={statusFilter === status ? "active-filter" : ""}
            onClick={() => setStatusFilter(status)}
        >
            {status === "ALL" ? "All Events" : status}
        </button>
    ))}
</div>

          <h2>My Events</h2>

          {loading && <p>Loading events...</p>}

          {error && (
            <p className="organiser-error">{error}</p>
          )}

         {!loading && !error && filteredEvents.length === 0 && (
    <p>No events found for this status.</p>
)}

          <div className="organiser-event-list">

            {filteredEvents.map((event) => (
              <div
                className="organiser-event-card"
                key={event.id}
              >

                <h3>{event.event_name}</h3>
               <div className="event-status">
    <span className={`status-badge ${(event.status || "UPCOMING").toLowerCase()}`}>
        {event.status || "UPCOMING"}
    </span>

    <select
        value={event.status || "UPCOMING"}
        onChange={(e) =>
            handleStatusChange(event.id, e.target.value)
        }
    >
        <option value="UPCOMING">Upcoming</option>
        <option value="ONGOING">Ongoing</option>
        <option value="COMPLETED">Completed</option>
        <option value="CANCELLED">Cancelled</option>
    </select>
</div>

                <p>Venue: {event.venue}</p>

                <p>
                  Date:{" "}
                  {event.event_date
                    ? new Date(event.event_date).toLocaleDateString("en-IN")
                    : "Not available"}
                </p>
<div className="event-actions">
    <button
        className="edit-event-btn"
        type="button"
        onClick={() => handleEditEvent(event)}
    >
        Edit
    </button>

    <button
        className="delete-event-btn"
        type="button"
        onClick={() => handleDeleteEvent(event.id)}
    >
        Delete
    </button>
</div>
              </div>
            ))}
            

          </div>
          

        </section>
        

        {/* EVENT-WISE SALES REPORT */}
        <section className="organiser-report">

          <h2>Event-wise Sales Report</h2>

          {reportError && (
            <p className="organiser-error">{reportError}</p>
          )}

          {!reportError && report.length === 0 && (
            <p>No sales data available.</p>
          )}

          {report.length > 0 && (
            <div className="organiser-report-table-wrapper">

              <table className="organiser-report-table">

                <thead>
                  <tr>
                    <th>Event Name</th>
                    <th>Ticket Name</th>
                    <th>Tickets Sold</th>
                    <th>Bookings</th>
                    <th>Revenue</th>
                  </tr>
                </thead>

                <tbody>
                  {report.map((item, index) => (
                    <tr key={index}>
                      <td>{item.event_name}</td>
                      <td>{item.ticket_name}</td>
                      <td>{Number(item.tickets_sold)}</td>
                      <td>{Number(item.total_bookings)}</td>
                      <td>
                        ₹{Number(item.total_revenue).toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>

            </div>
          )}

        </section>

      </main>
    </div>
  );
}

export default OrganiserDashboard;