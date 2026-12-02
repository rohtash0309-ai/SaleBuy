
import { useEffect, useState } from "react";
import "./DeliveryPartnerDashboard.css";

const API = "https://salebuy-z53f.onrender.com";

function DeliveryPartnerDashboard() {
  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );

  const token = localStorage.getItem("salebuyToken");

  const [online, setOnline] = useState(false);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [location, setLocation] = useState(null);
  const [nearbyOrders, setNearbyOrders] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [otpValues, setOtpValues] = useState({});
  const [otpLoading, setOtpLoading] = useState(null);
const [cashLoading, setCashLoading] = useState(null);
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  // Load orders already assigned to this partner
  const loadMyOrders = async () => {
    try {
      const response = await fetch(
        `${API}/api/deliveries/my-orders`,
        { headers }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load assigned orders.");
      }

      setMyOrders(data);
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Find nearby available orders
  const loadNearbyOrders = async (coords = location) => {
    if (!coords) {
      setMessage("Please enable location access first.");
      return;
    }

    setLoading(true);

    try {
      const url =
        `${API}/api/deliveries/available` +
        `?latitude=${coords.latitude}` +
        `&longitude=${coords.longitude}`;

      const response = await fetch(url, { headers });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load nearby orders.");
      }

      setNearbyOrders(data);
      setMessage(
        data.length === 0
          ? "No nearby delivery orders are available right now."
          : ""
      );
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Change partner availability
  const handleAvailability = async () => {
    if (!token) {
      setMessage("Please login first.");
      return;
    }

    setAvailabilityLoading(true);
    setMessage("");

    if (!online) {
      if (!navigator.geolocation) {
        setMessage("Your browser does not support GPS location.");
        setAvailabilityLoading(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const coords = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };

          try {
            const response = await fetch(
              `${API}/api/delivery-partners/availability`,
              {
                method: "PUT",
                headers,
                body: JSON.stringify({ available: true })
              }
            );

            const data = await response.json();

            if (!response.ok) {
              throw new Error(data.message || "Could not go online.");
            }

            setOnline(true);
            setLocation(coords);
            setMessage("You are online. Finding nearby orders...");
            await loadNearbyOrders(coords);
          } catch (error) {
            setMessage(error.message);
          } finally {
            setAvailabilityLoading(false);
          }
        },
        () => {
          setMessage(
            "Location permission is required to go online. Allow location access in your browser."
          );
          setAvailabilityLoading(false);
        },
        { enableHighAccuracy: true, timeout: 15000 }
      );

      return;
    }

    try {
      const response = await fetch(
        `${API}/api/delivery-partners/availability`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({ available: false })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not go offline.");
      }

      setOnline(false);
      setNearbyOrders([]);
      setMessage("You are now offline.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setAvailabilityLoading(false);
    }
  };

  // Accept a nearby order
  const acceptOrder = async (orderId) => {
    try {
      const response = await fetch(
        `${API}/api/deliveries/${orderId}/accept`,
        {
          method: "POST",
          headers
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not accept this order.");
      }

      setMessage(`Order #${orderId} accepted successfully.`);
      await loadNearbyOrders();
      await loadMyOrders();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Verify pickup or delivery OTP
  const verifyOtp = async (orderId, action) => {
    const otp = otpValues[`${orderId}-${action}`] || "";

    if (!/^\d{6}$/.test(otp)) {
      setMessage("Please enter a valid 6-digit OTP.");
      return;
    }

    setOtpLoading(`${orderId}-${action}`);
    setMessage("");

    try {
      const endpoint =
        action === "pickup" ? "pickup" : "complete";

      const response = await fetch(
        `${API}/api/deliveries/${orderId}/${endpoint}`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({ otp })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      setMessage(data.message);
      setOtpValues((previous) => ({
        ...previous,
        [`${orderId}-${action}`]: ""
      }));

      await loadMyOrders();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setOtpLoading(null);
    }
  };

  
  // Confirm COD cash collection
  const confirmCashCollected = async (orderId) => {
    setCashLoading(orderId);
    setMessage("");

    try {
      const response = await fetch(
        `${API}/api/deliveries/${orderId}/confirm-cash`,
        {
          method: "POST",
          headers
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not confirm cash collection."
        );
      }

      setMessage(data.message);
      await loadMyOrders();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setCashLoading(null);
    }
  };


  // Share GPS location automatically while online
  useEffect(() => {
    if (!online || !token) return;

    if (!navigator.geolocation) {
      setMessage("GPS is not supported by this browser.");
      return;
    }

    let active = true;

    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        if (!active) return;

        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };

        setLocation(coords);

        try {
          await fetch(`${API}/api/deliveries/location`, {
            method: "PUT",
            headers,
            body: JSON.stringify(coords)
          });
        } catch (error) {
          console.error("GPS update failed:", error);
        }
      },
      (error) => {
        if (active) {
          setMessage("GPS update error: " + error.message);
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000
      }
    );

    return () => {
      active = false;
      navigator.geolocation.clearWatch(watchId);
    };
  }, [online, token]);

  useEffect(() => {
    if (!token) {
      setMessage("Please login first.");
      return;
    }

    loadMyOrders();
  }, []);

  if (!token || !user) {
    return (
      <div className="partner-dashboard">
        <h2>Please login to continue.</h2>
      </div>
    );
  }

  return (
    <div className="partner-dashboard">

      <header className="partner-header">
        <div>
          <h1>Delivery Partner Dashboard</h1>
          <p>Welcome, {user.name || "Delivery Partner"}</p>
        </div>

        <div className={`partner-status ${online ? "is-online" : "is-offline"}`}>
          {online ? "ONLINE" : "OFFLINE"}
        </div>
      </header>

      <section className="partner-control-card">
        <div>
          <h2>Delivery Availability</h2>
          <p>
            {online
              ? "You are available to receive delivery orders."
              : "Go online to find nearby delivery orders."}
          </p>
          {location && (
            <small>
              GPS: {location.latitude.toFixed(5)},{" "}
              {location.longitude.toFixed(5)}
            </small>
          )}
        </div>

        <button
          className={online ? "offline-button" : "online-button"}
          onClick={handleAvailability}
          disabled={availabilityLoading}
        >
          {availabilityLoading
            ? "Please wait..."
            : online
              ? "Go Offline"
              : "Go Online"}
        </button>
      </section>

      {message && (
        <div className="partner-message" role="status">
          {message}
        </div>
      )}

      <section className="partner-section">
        <div className="partner-section-heading">
          <div>
            <h2>Nearby Delivery Orders</h2>
            <p>Orders available around your current location.</p>
          </div>

          <button
            className="refresh-button"
            onClick={() => loadNearbyOrders()}
            disabled={!online || loading}
          >
            {loading ? "Loading..." : "Refresh Orders"}
          </button>
        </div>

        {!online ? (
          <p className="empty-message">
            Go online to see nearby orders.
          </p>
        ) : nearbyOrders.length === 0 ? (
          <p className="empty-message">
            {loading ? "Loading orders..." : "No nearby orders found."}
          </p>
        ) : (
          <div className="partner-order-grid">
            {nearbyOrders.map((order) => (
              <div className="partner-order-card" key={order.orderId}>
                <span className="order-tag">NEW DELIVERY</span>

                <h3>Order #{order.orderId}</h3>

                <p><strong>Shop:</strong> {order.shopName}</p>
                <p><strong>Address:</strong> {order.shopAddress}</p>
                <p><strong>City:</strong> {order.shopCity}</p>
                <p><strong>Distance:</strong> {order.distanceKm} km</p>
                <p><strong>Amount:</strong> ₹{order.totalAmount}</p>

                <button
                  className="accept-button"
                  onClick={() => acceptOrder(order.orderId)}
                >
                  Accept Order
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="partner-section">
        <h2>My Assigned Deliveries</h2>

        {myOrders.length === 0 ? (
          <p className="empty-message">No assigned deliveries yet.</p>
        ) : (
          <div className="partner-order-grid">
            {myOrders.map((order) => {
              const status = (order.assignmentStatus || "").toUpperCase();

              return (
                <div className="partner-order-card" key={order.assignmentId}>
                  <span className="order-tag">ASSIGNED ORDER</span>

                  <h3>Order #{order.orderId}</h3>

                  <p><strong>Shop:</strong> {order.shopName}</p>
                  <p><strong>Pickup:</strong> {order.shopAddress}</p>
                  <p><strong>Delivery:</strong> {order.deliveryAddress}</p>
                  <p><strong>Order status:</strong> {order.orderStatus}</p>
                  <p><strong>Assignment:</strong> {status}</p>

                  {status === "ASSIGNED" && (
                    <div className="otp-box">
                      <label>Enter shop pickup OTP</label>

                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength="6"
                        placeholder="6-digit OTP"
                        value={otpValues[`${order.orderId}-pickup`] || ""}
                        onChange={(e) =>
                          setOtpValues((previous) => ({
                            ...previous,
                            [`${order.orderId}-pickup`]:
                              e.target.value.replace(/\D/g, "")
                          }))
                        }
                      />

                      <button
                        className="accept-button"
                        onClick={() => verifyOtp(order.orderId, "pickup")}
                        disabled={otpLoading === `${order.orderId}-pickup`}
                      >
                        {otpLoading === `${order.orderId}-pickup`
                          ? "Verifying..."
                          : "Verify Pickup"}
                      </button>
                    </div>
                  )}

                  {status === "PICKED_UP" && (
                    <div className="otp-box">
                      <label>Enter customer delivery OTP</label>

                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength="6"
                        placeholder="6-digit OTP"
                        value={otpValues[`${order.orderId}-delivery`] || ""}
                        onChange={(e) =>
                          setOtpValues((previous) => ({
                            ...previous,
                            [`${order.orderId}-delivery`]:
                              e.target.value.replace(/\D/g, "")
                          }))
                        }
                      />

                      <button
                        className="complete-button"
                        onClick={() => verifyOtp(order.orderId, "delivery")}
                        disabled={otpLoading === `${order.orderId}-delivery`}
                      >
                        {otpLoading === `${order.orderId}-delivery`
                          ? "Verifying..."
                          : "Complete Delivery"}
                      </button>
                    </div>
                  )}

                 
{status === "DELIVERED" && (
  <div>
    <p className="delivered-label">
      ✓ Delivery completed
    </p>

    {order.paymentMethod === "COD" &&
      order.orderPaymentStatus === "PENDING" && (
        <button
          className="complete-button"
          onClick={() => confirmCashCollected(order.orderId)}
          disabled={cashLoading === order.orderId}
        >
          {cashLoading === order.orderId
            ? "Confirming Cash..."
            : "Confirm Cash Collected"}
        </button>
      )}

    {order.paymentMethod === "COD" &&
      order.orderPaymentStatus === "SUCCESS" && (
        <p className="delivered-label">
          ✓ COD payment collected
        </p>
      )}
  </div>
)}

                </div>
              );
            })}
          </div>
        )}
      </section>

    </div>
  );
}

export default DeliveryPartnerDashboard;
