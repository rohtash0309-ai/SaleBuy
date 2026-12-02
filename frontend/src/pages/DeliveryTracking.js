
import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./DeliveryTracking.css";

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png")
});

const API = "https://salebuy-z53f.onrender.com";

const steps = [
  { key: "PLACED", title: "Order Placed", description: "Your order has been received." },
  { key: "CONFIRMED", title: "Order Confirmed", description: "Your order has been confirmed." },
  { key: "PROCESSING", title: "Preparing Your Order", description: "The seller is preparing your order." },
  { key: "READY_FOR_PICKUP", title: "Ready for Pickup", description: "Your order is ready for the delivery partner." },
  { key: "PICKED_UP", title: "Picked Up", description: "The delivery partner has collected your order." },
  { key: "OUT_FOR_DELIVERY", title: "Out for Delivery", description: "Your order is on its way." },
  { key: "DELIVERED", title: "Delivered", description: "Your order has been delivered successfully." }
];

function MapUpdater({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView(position, 15);
    }
  }, [position, map]);

  return null;
}

function formatDate(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleString();
}

function DeliveryTracking() {
  const params = new URLSearchParams(window.location.search);
  const orderId = params.get("orderId");

  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );

  const token = localStorage.getItem("salebuyToken");

  const [tracking, setTracking] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId || !user || !token) {
      setError("Order ID or login information is missing.");
      setLoading(false);
      return;
    }

    let active = true;
    let intervalId;

    const fetchTracking = async () => {
      try {
        const response = await fetch(
          `${API}/api/deliveries/${orderId}/tracking`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load tracking."
          );
        }

        if (!active) return;

        setTracking(data);
        setError("");

        if (
          String(data.assignmentStatus).toUpperCase() === "DELIVERED"
          || String(data.orderStatus).toUpperCase() === "DELIVERED"
        ) {
          clearInterval(intervalId);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Tracking request failed.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchTracking();
    intervalId = setInterval(fetchTracking, 5000);

    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [orderId, token, user?.id]);

  if (loading) {
    return (
      <div className="delivery-tracking-page">
        <div className="tracking-message-card">
          Loading your delivery journey...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="delivery-tracking-page">
        <div className="tracking-message-card">
          <h2>Delivery Tracking</h2>
          <p className="tracking-error">{error}</p>
          <button onClick={() => window.location.reload()}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!tracking) return null;

  const status = String(
    tracking.orderStatus || ""
  ).toUpperCase();

  const assignmentStatus = String(
    tracking.assignmentStatus || ""
  ).toUpperCase();

  const delivered =
    status === "DELIVERED" ||
    assignmentStatus === "DELIVERED";

  const partnerPosition =
    tracking.latitude != null &&
    tracking.longitude != null
      ? [Number(tracking.latitude), Number(tracking.longitude)]
      : null;

  const shopPosition =
    tracking.shopLatitude != null &&
    tracking.shopLongitude != null
      ? [Number(tracking.shopLatitude), Number(tracking.shopLongitude)]
      : null;

  const mapCenter = partnerPosition || shopPosition || [28.5355, 77.3910];

  const stageIndex = delivered
    ? 6
    : status === "OUT_FOR_DELIVERY"
      ? 5
      : assignmentStatus === "PICKED_UP"
        ? 4
        : status === "READY_FOR_PICKUP"
          ? 3
          : status === "PROCESSING"
            ? 2
            : status === "CONFIRMED"
              ? 1
              : 0;

  const completedAt = {
    0: tracking.placedAt,
    1: tracking.confirmedAt,
    2: tracking.processingAt,
    3: tracking.readyForPickupAt,
    4: tracking.pickedUpAt,
    5: tracking.outForDeliveryAt,
    6: tracking.deliveredAt
  };

  const timeline = steps.map((step, index) => ({
    ...step,
    completed: index <= stageIndex,
    time: formatDate(completedAt[index])
  }));

  return (
    <div className="delivery-tracking-page">
      <div className="tracking-container">

        <div className="tracking-header">
          <div>
            <span className="tracking-eyebrow">SALEBUY DELIVERY</span>
            <h1>Track Your Order</h1>
            <p>Follow your order from placement to delivery.</p>
          </div>

          <div className={`tracking-status-pill ${delivered ? "is-delivered" : ""}`}>
            <span className="tracking-status-dot" />
            {delivered ? "Delivered" : "In Progress"}
          </div>
        </div>

        <section className="tracking-summary-card">
          <div>
            <span>ORDER NUMBER</span>
            <h2>#{tracking.orderId}</h2>
          </div>

          <div>
            <span>ORDER STATUS</span>
            <strong>{status.replaceAll("_", " ")}</strong>
          </div>

          <div>
            <span>DELIVERY STATUS</span>
            <strong>{assignmentStatus.replaceAll("_", " ")}</strong>
          </div>
        </section>

        <section className="tracking-section">
          <div className="tracking-section-heading">
            <div>
              <h2>Delivery Journey</h2>
              <p>All stages of your order</p>
            </div>
            <span>{stageIndex + 1} of {steps.length} stages</span>
          </div>

          <div className="tracking-progress-track">
            <div
              className="tracking-progress-fill"
              style={{ width: `${(stageIndex / (steps.length - 1)) * 100}%` }}
            />
          </div>

          <div className="tracking-timeline">
            {timeline.map((step, index) => (
              <div
                key={step.key}
                className={`tracking-timeline-item ${step.completed ? "completed" : ""} ${index === stageIndex && !delivered ? "current" : ""}`}
              >
                <div className="tracking-timeline-marker">
                  {step.completed ? "✓" : index + 1}
                </div>

                <div className="tracking-timeline-content">
                  <div className="tracking-step-title-row">
                    <h3>{step.title}</h3>
                    {index === stageIndex && (
                      <span className="tracking-step-badge">
                        {delivered ? "Completed" : "Current"}
                      </span>
                    )}
                  </div>

                  <p>{step.description}</p>

                  {step.time && (
                    <time>{step.time}</time>
                  )}
                </div>
              </div>
            ))}
          </div>

          {delivered && (
            <div className="tracking-delivered-banner">
              <span>✓</span>
              <div>
                <strong>Your order has been delivered!</strong>
                <p>Thank you for shopping with SaleBuy.</p>
              </div>
            </div>
          )}
        </section>

        <section className="tracking-section">
          <div className="tracking-section-heading">
            <div>
              <h2>Delivery Location</h2>
              <p>
                {delivered
                  ? "Last available delivery partner location"
                  : "Delivery partner's latest available location"}
              </p>
            </div>
          </div>

          {partnerPosition || shopPosition ? (
            <>
              <div className="delivery-map-wrapper">
                <MapContainer
                  center={mapCenter}
                  zoom={15}
                  scrollWheelZoom={true}
                  className="delivery-map"
                >
                  <MapUpdater position={mapCenter} />

                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  {partnerPosition && (
                    <Marker position={partnerPosition}>
                      <Popup>Last Delivery Partner Location</Popup>
                    </Marker>
                  )}

                  {shopPosition && (
                    <Marker position={shopPosition}>
                      <Popup>{tracking.shopName || "Shop Location"}</Popup>
                    </Marker>
                  )}

                  {shopPosition && partnerPosition && (
                    <Polyline
                      positions={[shopPosition, partnerPosition]}
                    />
                  )}
                </MapContainer>
              </div>

              {tracking.locationUpdatedAt && (
                <p className="tracking-location-time">
                  Last location update: {formatDate(tracking.locationUpdatedAt)}
                </p>
              )}
            </>
          ) : (
            <div className="tracking-waiting">
              <strong>
                {delivered
                  ? "Delivery completed"
                  : "Location not available yet"}
              </strong>
              <p>
                {delivered
                  ? "No saved GPS location is available to display on the map."
                  : "The map will show the delivery partner's location after pickup and the first GPS update."}
              </p>
            </div>
          )}
        </section>

        <div className="tracking-footer">
          {delivered
            ? "This order's delivery journey is complete."
            : "This page refreshes delivery information automatically."}
        </div>

      </div>
    </div>
  );
}

export default DeliveryTracking;
