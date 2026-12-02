
import { useState, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  useMapEvents,
  useMap,
  CircleMarker,
  Popup
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import "./CreateShop.css";

// Default map center: Greater Noida
const DEFAULT_LOCATION = [28.5285279, 77.4417305];

// Handles map clicks
function LocationSelector({ position, setPosition }) {

  useMapEvents({
    click(e) {
      setPosition([
        e.latlng.lat,
        e.latlng.lng
      ]);
    }
  });

  return position ? (
    <CircleMarker
      center={position}
      radius={10}
      pathOptions={{
        color: "#1d4ed8",
        fillColor: "#2563eb",
        fillOpacity: 1
      }}
    >
      <Popup>Selected Shop Location</Popup>
    </CircleMarker>
  ) : null;
}

// Automatically move map to selected location
function MapUpdater({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.flyTo(position, 17, {
        animate: true,
        duration: 1
      });
    }
  }, [position, map]);

  return null;
}

function CreateShop() {

  const [shopName, setShopName] = useState("");
  const [shopId, setShopId] = useState("");
  const [category, setCategory] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");

  const [position, setPosition] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Get current seller
  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );

  const sellerId = user ? user.id : null;

  // Get seller's current location
  const getCurrentLocation = () => {

    if (!navigator.geolocation) {
      setMessage("Location is not supported by your browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (location) => {
        setPosition([
          location.coords.latitude,
          location.coords.longitude
        ]);

        setMessage("Location selected successfully!");
      },
      () => {
        setMessage(
          "Unable to get location. Please select it on the map."
        );
      }
    );
  };

  // Create shop
  const handleCreateShop = async (e) => {

    e.preventDefault();

    if (!sellerId) {
      setMessage("Please login as a seller first.");
      return;
    }

    if (!position) {
      setMessage("Please select your shop location on the map.");
      return;
    }

    const token = localStorage.getItem("salebuyToken");

    if (!token) {
      setMessage("Login session expired. Please login again.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {

      const response = await fetch(
        `https://salebuy-z53f.onrender.com/api/shops?sellerId=${sellerId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({
            shopName,
            shopId,
            category,
            address,
            city,
            phone,
            latitude: position[0],
            longitude: position[1]
          })
        }
      );

      if (response.ok) {

        setMessage("Shop created successfully!");

        setShopName("");
        setShopId("");
        setCategory("");
        setAddress("");
        setCity("");
        setPhone("");
        setPosition(null);

      } else if (response.status === 403) {

        setMessage("You are not authorized to create this shop.");

      } else if (response.status === 400) {

        setMessage("Shop ID already exists.");

      } else {

        const errorText = await response.text();

        setMessage(
          errorText || "Unable to create shop. Please try again."
        );
      }

    } catch (error) {

      setMessage("Server connection failed.");

    } finally {

      setLoading(false);
    }
  };

  return (

    <div className="create-shop-page">

      <div className="create-shop-card">

        <div className="create-shop-header">

          <div className="create-shop-icon">
            <span>🏪</span>
          </div>

          <h1>Create Your Shop</h1>

          <p>
            Start selling your products with SaleBuy
          </p>

        </div>

        <form
          className="create-shop-form"
          onSubmit={handleCreateShop}
        >

          <div className="shop-section-title">
            <span>01</span>
            <div>
              <h3>Shop Information</h3>
              <p>Enter your basic shop details</p>
            </div>
          </div>

          <div className="shop-form-group">
            <label>Shop Name</label>
            <input
              type="text"
              placeholder="Enter your shop name"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              required
            />
          </div>

          <div className="shop-form-group">
            <label>Shop ID</label>
            <input
              type="text"
              placeholder="Create a unique shop ID"
              value={shopId}
              onChange={(e) => setShopId(e.target.value)}
              required
            />
          </div>

          <div className="shop-form-group">
            <label>Shop Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              <option value="">Select category</option>
              <option value="Grocery">Grocery</option>
              <option value="Electronics">Electronics</option>
              <option value="Fashion">Fashion</option>
              <option value="Clothing">Clothing</option>
              <option value="Hardware">Hardware</option>
              <option value="Medical">Medical</option>
              <option value="Restaurant">Restaurant</option>
              <option value="General Store">General Store</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="shop-section-title">
            <span>02</span>
            <div>
              <h3>Shop Address</h3>
              <p>Where is your shop located?</p>
            </div>
          </div>

          <div className="shop-form-group">
            <label>Complete Address</label>
            <input
              type="text"
              placeholder="House number, street, sector, area"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </div>

          <div className="shop-form-group">
            <label>City</label>
            <input
              type="text"
              placeholder="Enter city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
          </div>

          <div className="shop-form-group">
            <label>Phone Number</label>
            <input
              type="tel"
              placeholder="Enter contact number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="shop-section-title">
            <span>03</span>
            <div>
              <h3>Shop Location</h3>
              <p>Select the exact location of your shop</p>
            </div>
          </div>

          <div className="location-info">
            <span>📍</span>
            Click anywhere on the map to select your shop location.
          </div>

          <button
            type="button"
            className="current-location-btn"
            onClick={getCurrentLocation}
          >
            📍 Use My Current Location
          </button>

          <div className="shop-map-container">

            <MapContainer
              center={DEFAULT_LOCATION}
              zoom={14}
              scrollWheelZoom={true}
              className="shop-location-map"
            >

              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapUpdater position={position} />

              <LocationSelector
                position={position}
                setPosition={setPosition}
              />

            </MapContainer>

          </div>

          {position && (

            <div className="selected-location">

              <strong>✓ Location selected</strong>

              <p>
                Latitude: {position[0].toFixed(7)}
              </p>

              <p>
                Longitude: {position[1].toFixed(7)}
              </p>

            </div>

          )}

          <button
            type="submit"
            className="create-shop-submit"
            disabled={loading}
          >
            {loading ? "Creating Shop..." : "Create Your Shop →"}
          </button>

        </form>

        {message && (

          <div className="shop-message">
            {message}
          </div>

        )}

      </div>

    </div>
  );
}

export default CreateShop;
