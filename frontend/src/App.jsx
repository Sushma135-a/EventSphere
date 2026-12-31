import { useEffect, useState } from "react";
import "./App.css";
import Auth from "./Auth";
import { QRCodeCanvas } from "qrcode.react";
import OrganiserDashboard from "./OrganiserDashboard";
import AdminDashboard from "./AdminDashboard";
import SponsorDashboard from "./SponsorDashboard";
function App() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAuth, setShowAuth] = useState(false);
const [user, setUser] = useState(
  JSON.parse(localStorage.getItem("user") || "null")
);
const [selectedEvent, setSelectedEvent] = useState(null);
const [tickets, setTickets] = useState([]);
const [ticketsLoading, setTicketsLoading] = useState(false);
const [ticketsError, setTicketsError] = useState("");
const [ticketQuantities, setTicketQuantities] = useState({});
const [bookingLoading, setBookingLoading] = useState(false);
const [bookingMessage, setBookingMessage] = useState("");
const [currentBooking, setCurrentBooking] = useState(null);
const [paymentLoading, setPaymentLoading] = useState(false);
const [paymentMessage, setPaymentMessage] = useState("");
const [paymentSuccess, setPaymentSuccess] = useState(false);
const [myBookings, setMyBookings] = useState([]);
const [bookingsLoading, setBookingsLoading] = useState(false);
const [bookingsError, setBookingsError] = useState("");
const [showMyBookings, setShowMyBookings] = useState(false);
const [notifications, setNotifications] = useState([]);
const [notificationsLoading, setNotificationsLoading] = useState(false);
const [notificationsError, setNotificationsError] = useState("");
const [showNotifications, setShowNotifications] = useState(false);
// Seat Map
const [seatMap, setSeatMap] = useState([]);
const [selectedSeats, setSelectedSeats] = useState([]);
const [seatMapLoading, setSeatMapLoading] = useState(false);
const [seatMapMessage, setSeatMapMessage] = useState("");
const [confirmedBookings, setConfirmedBookings] = useState([]);
const [selectedBookingId, setSelectedBookingId] = useState("");
const [showSeatMap, setShowSeatMap] = useState(false);
const unreadCount = notifications.filter(
  (notification) => !notification.is_read
).length;

const handleViewDetails = async (event) => {
  setSelectedEvent(event);
  setTickets([]);
  setTicketsError("");
  setTicketsLoading(true);

  try {
    const response = await fetch(
      `http://localhost:5000/api/tickets/event/${event.id}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to fetch tickets");
    }

    setTickets(Array.isArray(data) ? data : data.tickets || []);
  } catch (error) {
    setTicketsError(error.message);
  } finally {
    setTicketsLoading(false);
  }
};
const handleOpenSeatMap = async (eventId) => {
  setShowSeatMap(true);
  await loadConfirmedBookings();
  setSeatMapLoading(true);
  setSeatMapMessage("");
  setSelectedSeats([]);
  setSeatMap([]);

  try {
    const response = await fetch(
      `http://localhost:5000/api/seat-maps/event/${eventId}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load seat map.");
    }

    const seats = data.seats || data.seat_map?.seats || [];
    setSeatMap(seats);
  } catch (error) {
    setSeatMapMessage(error.message);
  } finally {
    setSeatMapLoading(false);
  }
};
const handleHoldSeats = async () => {
  if (selectedSeats.length === 0) {
    setSeatMapMessage("Please select at least one seat.");
    return;
  }

  setSeatMapMessage("");

  try {
    for (const seatId of selectedSeats) {
      const response = await fetch(
        "http://localhost:5000/api/seat-maps/hold-seat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`
          },
          body: JSON.stringify({ seat_id: seatId })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to hold seat.");
      }
    }

    setSeatMapMessage("Seats held successfully for 10 minutes!");

    const refreshResponse = await fetch(
  `http://localhost:5000/api/seat-maps/event/${selectedEvent.id}`
);

const refreshData = await refreshResponse.json();

if (refreshResponse.ok) {
  setSeatMap(refreshData.seats || refreshData.seat_map?.seats || []);
}
  } catch (error) {
    setSeatMapMessage(error.message);
  }
};
const loadConfirmedBookings = async () => {
  try {
    const response = await fetch(
      "http://localhost:5000/api/bookings/my-bookings",
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load bookings.");
    }

    const confirmed = (data.bookings || []).filter(
      (booking) => booking.booking_status === "CONFIRMED"
    );

    setConfirmedBookings(confirmed);
  } catch (error) {
    setSeatMapMessage(error.message);
  }
};
const handleConfirmSeats = async () => {
  if (!selectedBookingId) {
    setSeatMapMessage("Please select a confirmed booking.");
    return;
  }

  if (selectedSeats.length === 0) {
    setSeatMapMessage("Please select your held seats.");
    return;
  }

  try {
    const response = await fetch(
      "http://localhost:5000/api/seat-maps/book-seats",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({
          booking_id: Number(selectedBookingId),
          seat_ids: selectedSeats
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Seat confirmation failed.");
    }

    setSeatMapMessage("Your seats have been confirmed successfully!");
    setSelectedSeats([]);

    const refreshResponse = await fetch(
      `http://localhost:5000/api/seat-maps/event/${selectedEvent.id}`
    );

    const refreshData = await refreshResponse.json();

    if (refreshResponse.ok) {
      setSeatMap(refreshData.seats || refreshData.seat_map?.seats || []);
    }
  } catch (error) {
    setSeatMapMessage(error.message);
  }
};
const handleQuantityChange = (ticketId, quantity) => {
  setTicketQuantities((previous) => ({
    ...previous,
    [ticketId]: Number(quantity),
  }));
};
const totalPrice = tickets.reduce((total, ticket) => {
  const quantity = ticketQuantities[ticket.id] || 0;

  return total + Number(ticket.price) * quantity;
}, 0);
const handlePayment = async () => {
  if (!currentBooking) {
    setPaymentMessage("Please create a booking first.");
    return;
  }

  setPaymentLoading(true);
  setPaymentMessage("");

  try {
    const response = await fetch(
      "http://localhost:5000/api/payments",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          booking_id: currentBooking.id,
          payment_method: "UPI",
        }),
      }
    );
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Payment failed.");
    }

    setPaymentMessage(data.message || "Payment successful!");
  setPaymentSuccess(true);
  } catch (error) {
    setPaymentMessage(error.message);
  } finally {
    setPaymentLoading(false);
  }
};
const handleMyBookings = async () => {
  setBookingsLoading(true);
  setBookingsError("");
  setShowMyBookings(true);

  try {
    const response = await fetch(
      "http://localhost:5000/api/bookings/my-bookings",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load bookings.");
    }

    setMyBookings(data.bookings || []);
  } catch (error) {
    setBookingsError(error.message);
  } finally {
    setBookingsLoading(false);
  }
};
const handleNotifications = async () => {
  setShowNotifications(true);
  setNotificationsLoading(true);
  setNotificationsError("");

  try {
    const response = await fetch(
      "http://localhost:5000/api/attendee-notifications",
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load notifications.");
    }

    setNotifications(Array.isArray(data) ? data : []);
  } catch (error) {
    setNotificationsError(error.message);
  } finally {
    setNotificationsLoading(false);
  }
};

const handleMarkNotificationRead = async (id) => {
  try {
    const response = await fetch(
      `http://localhost:5000/api/attendee-notifications/${id}/read`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to update notification.");
    }

    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? { ...notification, is_read: true }
          : notification
      )
    );
  } catch (error) {
    alert(error.message);
  }
};
const handleLogout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  setUser(null);
};
const handleBookTickets = async () => {

  if (!user) {
    setBookingMessage("Please log in before booking tickets.");
    setShowAuth(true);
    return;
  }

  const selectedTickets = tickets.filter(
    (ticket) => Number(ticketQuantities[ticket.id] || 0) > 0
  );

  if (selectedTickets.length === 0) {
    setBookingMessage("Please select at least one ticket.");
    return;
  }

  if (selectedTickets.length > 1) {
    setBookingMessage("Please select one ticket type per booking.");
    return;
  }

  setBookingLoading(true);
  setBookingMessage("");

  try {
    const ticket = selectedTickets[0];

    const response = await fetch(
      "http://localhost:5000/api/bookings",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          ticket_id: ticket.id,
          quantity: Number(ticketQuantities[ticket.id]),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Booking failed.");
    }

    setBookingMessage(data.message || "Booking created successfully!");
    setCurrentBooking({
  id: data.booking.id,
  total_amount: data.booking.total_amount,
  qr_code: data.qr_code,
});
setPaymentMessage("");
    setTicketQuantities((previous) => ({
      ...previous,
      [ticket.id]: 0,
    }));

  } catch (error) {
    setBookingMessage(error.message);
  } finally {
    setBookingLoading(false);
  }
};
  useEffect(() => {
    fetch("http://localhost:5000/api/events")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to fetch events");
        }
        return response.json();
      })
      .then((data) => {
        setEvents(Array.isArray(data) ? data : data.events || []);
        setLoading(false);
      })
      .catch(() => {
        setError("Unable to connect to EventSphere server.");
        setLoading(false);
      });
  }, []);

  if (user?.role === "ADMIN") {
  return <AdminDashboard onLogout={handleLogout} />;
}

if (user?.role === "ORGANISER") {
  return <OrganiserDashboard onLogout={handleLogout} />;
}
if (user?.role === "SPONSOR") {
  return <SponsorDashboard onLogout={handleLogout} />;
}

return (
    <div className="app">
      <nav className="navbar">
        <h2 className="logo">EventSphere<span>.</span></h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#events">Explore Events</a>
          <a href="#about">About</a>
        </div>

       <div className="nav-buttons">
  {user ? (
    <>
     <span>Hi, {user.full_name}</span>

<button className="login-btn" onClick={handleNotifications}>
  🔔 Notifications {unreadCount > 0 && `(${unreadCount})`}
</button>

<button className="login-btn" onClick={handleMyBookings}>
  My Bookings
</button> <span>Hi, {user.full_name}</span>
      <button className="login-btn" onClick={handleMyBookings}>
  My Bookings
</button>
      <button className="login-btn" onClick={handleLogout}>
        Logout
      </button>
    </>
  ) : (
    <>
      <button
        className="login-btn"
        onClick={() => setShowAuth(true)}
      >
        Login
      </button>

      <button
        className="signup-btn"
        onClick={() => setShowAuth(true)}
      >
        Get Started
      </button>
    </>
  )}
  
</div>
      </nav>

      <section className="hero-section" id="home">
        <div className="hero-content">
          <p className="tagline">DISCOVER EXPERIENCES THAT MATTER</p>

          <h1>
            Every Event.
            <br />
            One <span>Experience.</span>
          </h1>

          <p className="hero-description">
            Discover exciting events, book your tickets, and create
            unforgettable memories with EventSphere.
          </p>

          <a href="#events" className="explore-btn">
            Explore Events →
          </a>
        </div>
      </section>

      <section className="events-section" id="events">
        <div className="section-heading">
          <div>
            <p className="tagline">WHAT'S HAPPENING</p>
            <h2>Explore Events</h2>
          </div>
        </div>

        {loading && <p className="status">Loading events...</p>}

        {error && <p className="status error">{error}</p>}

        {!loading && !error && events.length === 0 && (
          <p className="status">No events available currently.</p>
        )}

        <div className="events-grid">
          {events.map((event) => (
            <div className="event-card" key={event.id}>
              <div className="event-image">
                <span>EVENT</span>
              </div>

              <div className="event-details">
                <h3>{event.event_name}</h3>

                <p>{event.description || "Discover this exciting event."}</p>

                <p>📍 {event.venue}</p>

                <p>
                  📅{" "}
                  {event.event_date
                    ? new Date(event.event_date).toLocaleDateString()
                    : "Date to be announced"}
                </p>

               <button
  className="book-btn"
  onClick={() => handleViewDetails(event)}
>
  View Details
</button>
              </div>
            </div>
          ))}
        </div>
                {selectedEvent && (
          <div className="event-details-overlay">
            <div className="event-details-modal">
              <button
                className="auth-close"
                onClick={() => setSelectedEvent(null)}
              >
                ×
              </button>

              <h2>{selectedEvent.event_name}</h2>

              <p>📍 {selectedEvent.venue}</p>

              <p>
                📅 {new Date(selectedEvent.event_date).toLocaleDateString()}
              </p>

              <p>{selectedEvent.description}</p>
<button
  className="book-btn"
  onClick={() => handleOpenSeatMap(selectedEvent.id)}
>
  🪑 View Seat Map
</button>
              <h3>Available Tickets</h3>

              {ticketsLoading && <p>Loading tickets...</p>}

              {ticketsError && (
                <p className="status error">{ticketsError}</p>
              )}

              {!ticketsLoading && !ticketsError && tickets.length === 0 && (
                <p>No tickets available for this event.</p>
              )}

              {tickets.map((ticket) => (
  <div className="ticket-item" key={ticket.id}>
    <h4>{ticket.ticket_name}</h4>

    <p>Price: ₹{ticket.price}</p>

    <p>Available: {ticket.available_quantity}</p>

    <label>Quantity:</label>

    <input
      type="number"
      min="0"
      max={ticket.available_quantity}
      value={ticketQuantities[ticket.id] || 0}
      disabled={Number(ticket.available_quantity) === 0}
      onChange={(e) => {
        const value = Math.max(
          0,
          Math.min(
            Number(e.target.value),
            Number(ticket.available_quantity)
          )
        );

        handleQuantityChange(ticket.id, value);
      }}
    />
  </div>
))}
<div className="total-price">
  <h3>Total Amount: ₹{totalPrice.toFixed(2)}</h3>
</div>
<button
  className="book-btn"
  onClick={handleBookTickets}
  disabled={bookingLoading || totalPrice <= 0}
>
  {bookingLoading ? "Booking..." : "Book Tickets"}
</button>

{bookingMessage && (
  <p className="booking-message">{bookingMessage}</p>
)}
{currentBooking && (
  <div className="payment-section">
    <h3>Booking Summary</h3>

    <p>Booking ID: {currentBooking.id}</p>
    <p>
  QR Data Available: {currentBooking.qr_code ? "YES" : "NO"}
</p>
<p>
  QR Data Length: {String(currentBooking.qr_code).length}
</p>

    <p>
      Amount to Pay: ₹
      {Number(currentBooking.total_amount).toFixed(2)}
    </p>

    <button
      className="book-btn"
      onClick={handlePayment}
      disabled={paymentLoading}
    >
      {paymentLoading ? "Processing..." : "Pay Now"}
    </button>

    {paymentMessage && (
      <p className="booking-message">{paymentMessage}</p>
    )}
    {paymentSuccess && currentBooking && (
  <div className="qr-ticket">
    <h3>🎟️ Your Event Ticket</h3>

    <p>Booking ID: {currentBooking.id}</p>

   {currentBooking.qr_code ? (
  String(currentBooking.qr_code).startsWith("data:image") ? (
    <img
      src={currentBooking.qr_code}
      alt="Event Ticket QR Code"
      style={{
        width: "220px",
        height: "220px",
        background: "white",
        padding: "10px",
        borderRadius: "10px"
      }}
    />
  ) : (
    <QRCodeCanvas
      value={String(currentBooking.qr_code)}
      size={220}
      level="H"
      includeMargin={true}
    />
  )
) : (
  <p>QR code data is unavailable.</p>
)}

    <p>Show this QR code at the event entrance.</p>
  </div>
)}
  </div>
)}
            </div>
          </div>
        )}
      </section>
      {showSeatMap && (
  <div className="modal-overlay">
    <div className="modal-content seat-map-modal">
      <button
        className="close-btn"
        onClick={() => setShowSeatMap(false)}
      >
        ×
      </button>

      <h2>🪑 Select Your Seats</h2>

      <div className="seat-legend">
        <span>🟩 Available</span>
        <span>🟨 Selected</span>
        <span>🟥 Booked / Held</span>
      </div>

      {seatMapLoading && <p>Loading seats...</p>}

      {seatMapMessage && <p className="status error">{seatMapMessage}</p>}

      <div className="seat-grid">
        {seatMap.map((seat) => {
          const isSelected = selectedSeats.includes(seat.id);
          const unavailable = seat.seat_status !== "AVAILABLE";

          return (
            <button
              key={seat.id}
              disabled={unavailable}
              onClick={() =>
                setSelectedSeats((previous) =>
                  isSelected
                    ? previous.filter((id) => id !== seat.id)
                    : [...previous, seat.id]
                )
              }
              style={{
                background: unavailable
                  ? "#ef4444"
                  : isSelected
                  ? "#eab308"
                  : "#22c55e",
                color: "white",
                padding: "12px",
                margin: "5px",
                border: "none",
                borderRadius: "8px",
                cursor: unavailable ? "not-allowed" : "pointer"
              }}
            >
              {seat.seat_number || seat.id}
            </button>
          );
        })}
      </div>

      <p>Selected seats: {selectedSeats.length}</p>
      <h3>Select Your Confirmed Booking</h3>

<select
  value={selectedBookingId}
  onChange={(e) => setSelectedBookingId(e.target.value)}
>
  <option value="">-- Select Booking --</option>

  {confirmedBookings.map((booking) => (
    <option key={booking.booking_id} value={booking.booking_id}>
      Booking #{booking.booking_id} - {booking.event_name} - Quantity: {booking.quantity}
    </option>
  ))}
</select>

{confirmedBookings.length === 0 && (
  <p>No confirmed bookings found. Please book and pay first.</p>
)}
<button
  className="book-btn"
  onClick={handleConfirmSeats}
  disabled={!selectedBookingId || selectedSeats.length === 0}
>
  Confirm Seats
</button>

{seatMapMessage && <p>{seatMapMessage}</p>}
      <button
  className="book-btn"
  onClick={handleHoldSeats}
  disabled={selectedSeats.length === 0}
>
  Hold Selected Seats
</button>
    </div>
  </div>
)}
{/* REOPEN PREVIOUS QR TICKET */}
{!selectedEvent && currentBooking && paymentSuccess && (
  <div className="modal-overlay">
    <div className="modal-content qr-ticket">

      <button
        className="close-btn"
        onClick={() => {
          setCurrentBooking(null);
          setPaymentSuccess(false);
        }}
      >
        ×
      </button>

      <h3>🎟️ Your Event Ticket</h3>

      <p>Booking ID: {currentBooking.id}</p>

      {currentBooking.qr_code ? (
        String(currentBooking.qr_code).startsWith("data:image") ? (
          <img
            src={currentBooking.qr_code}
            alt="Event Ticket QR Code"
            style={{
              width: "220px",
              height: "220px",
              background: "white",
              padding: "10px",
              borderRadius: "10px"
            }}
          />
        ) : (
  <>
    <QRCodeCanvas
      id="event-ticket-qr"
      value={String(currentBooking.qr_code)}
      size={220}
      level="H"
      includeMargin={true}
    />

    <br />

    <button
      className="book-btn"
      onClick={() => {
        const canvas = document.getElementById("event-ticket-qr");

        const image = canvas.toDataURL("image/png");

        const link = document.createElement("a");
        link.href = image;
        link.download = `EventSphere-Ticket-${currentBooking.id}.png`;
        link.click();
      }}
    >
      Download QR Ticket
    </button>
  </>
)
          
        
      ) : (
        <p>QR code data is unavailable.</p>
      )}

      <p>Show this QR code at the event entrance.</p>

    </div>
  </div>
)}
      <footer id="about">
        <h2>EventSphere.</h2>
        <p>Discover. Connect. Experience.</p>
        <p>© 2026 EventSphere. All rights reserved.</p>
      </footer>
      {showMyBookings && (
  <div className="modal-overlay">
    <div className="modal-content">
      <button
        className="close-btn"
        onClick={() => setShowMyBookings(false)}
      >
        ×
      </button>

      <h2>My Bookings</h2>

      {bookingsLoading && <p>Loading your bookings...</p>}

      {bookingsError && <p>{bookingsError}</p>}

      {!bookingsLoading && !bookingsError && myBookings.length === 0 && (
        <p>You haven't booked any tickets yet.</p>
      )}
{myBookings.map((booking) => (
  <div className="booking-card" key={booking.booking_id}>
    <h3>{booking.event_name}</h3>

    <p><strong>Booking ID:</strong> {booking.booking_id}</p>
    <p>
  <strong>Booking Date:</strong>{" "}
  {new Date(booking.booking_date).toLocaleString("en-IN")}
</p>
    <p><strong>Ticket:</strong> {booking.ticket_name}</p>
    <p><strong>Quantity:</strong> {booking.quantity}</p>
    <p><strong>Amount:</strong> ₹{booking.total_amount}</p>
    <p><strong>Venue:</strong> {booking.venue}</p>

    <p>
      <strong>Event Date:</strong>{" "}
      {new Date(booking.event_date).toLocaleString()}
    </p>
<p>
  <strong>Status:</strong>{" "}
  <span className={`booking-status ${booking.booking_status?.toLowerCase()}`}>
    {booking.booking_status}
  </span>
</p>

    {booking.booking_status === "CONFIRMED" && booking.qr_code && (
      <button
        className="login-btn"
       onClick={() => {
        
  setCurrentBooking({
    id: booking.booking_id,
    qr_code: booking.qr_code,
    total_amount: booking.total_amount
  });

  setPaymentSuccess(true);
  setShowMyBookings(false);
  setSelectedEvent(null);
}} 
      >
        View QR Ticket
      </button>
    )}
  </div>
))}
    </div>
  </div>
)}
{showNotifications && (
  <div className="modal-overlay">
    <div className="modal-content">

      <button
        className="close-btn"
        onClick={() => setShowNotifications(false)}
      >
        ×
      </button>

      <h2>🔔 Notifications</h2>

      {notificationsLoading && <p>Loading notifications...</p>}

      {notificationsError && (
        <p className="status error">{notificationsError}</p>
      )}

      {!notificationsLoading &&
        !notificationsError &&
        notifications.length === 0 && (
          <p>No notifications available.</p>
        )}

      {notifications.map((notification) => (
        <div className="booking-card" key={notification.id}>

          <h3>{notification.title}</h3>

          <p>{notification.message}</p>

          <p>
            {new Date(notification.created_at).toLocaleString("en-IN")}
          </p>

          <p>
            Status: {notification.is_read ? "Read" : "Unread"}
          </p>

          {!notification.is_read && (
            <button
              className="login-btn"
              onClick={() =>
                handleMarkNotificationRead(notification.id)
              }
            >
              Mark as Read
            </button>
          )}

        </div>
      ))}

    </div>
  </div>
)}
      {showAuth && (
  <Auth
    onAuth={(loggedInUser) => {
      setUser(loggedInUser);
      setShowAuth(false);
    }}
    onClose={() => setShowAuth(false)}
  />
)}
    </div>
  );
}

export default App;