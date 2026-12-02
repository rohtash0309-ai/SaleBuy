
import React, { useEffect, useState, useRef } from "react";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
  useMapEvents
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import "./NearbyShops.css";

// Demo location: Rohtash General Store
const DEFAULT_LOCATION = [28.5285279, 77.4417305];

// Update map when customer changes location
function MapUpdater({ center }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);

  return null;
}

// Focus map on selected shop
function MapFocus({ selectedShop }) {
  const map = useMap();

  useEffect(() => {
    if (selectedShop) {
      map.setView(
        [selectedShop.latitude, selectedShop.longitude],
        17,
        { animate: true }
      );
    }
  }, [selectedShop, map]);

  return null;
}

// Allow customer to select location by clicking map
function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect([
        event.latlng.lat,
        event.latlng.lng
      ]);
    }
  });

  return null;
}

// Interactive shop marker
function ShopMarker({ shop, selected, onSelect }) {
  const markerRef = useRef(null);

  useEffect(() => {
    if (selected && markerRef.current) {
      markerRef.current.openPopup();
    }
  }, [selected]);

  return (
    <CircleMarker
      ref={markerRef}
      center={[shop.latitude, shop.longitude]}
      radius={selected ? 13 : 9}
      pathOptions={{
        color: "#ffffff",
        fillColor: selected ? "#2563eb" : "#e87928",
        fillOpacity: 1,
        weight: 3
      }}
      eventHandlers={{
        click: () => onSelect(shop.id)
      }}
    >
      <Popup>
        <div className="map-popup">
          <strong>{shop.shopName}</strong>
          <p>{shop.category}</p>
          <p>{shop.distanceKm} km away</p>
          <span>{shop.address}, {shop.city}</span>
        </div>
      </Popup>
    </CircleMarker>
  );
}

function NearbyShops() {

  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [locationMode, setLocationMode] = useState("demo");
  const [radius, setRadius] = useState(10);
  // Shop category filter
const [selectedCategory, setSelectedCategory] = useState("All");
  // Customer travel preference
const [travelMode, setTravelMode] = useState("driving");

  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [locating, setLocating] = useState(false);

  // Live location tracking
const [tracking, setTracking] = useState(false);
const watchIdRef = useRef(null);

  const [selectedShopId, setSelectedShopId] = useState(null);

  const [locationMessage, setLocationMessage] = useState(
    "Showing demo shops near Rohtash General Store. Allow location access to find shops near you."
  );

  // Get customer's current location

// Start live customer location tracking
const getCurrentLocation = () => {

  if (!navigator.geolocation) {
    setLocationMessage(
      "Your browser does not support location services."
    );
    return;
  }

  if (watchIdRef.current !== null) {
    return;
  }

  setLocating(true);
  setLocationMessage("Starting live location tracking...");

  const watchId = navigator.geolocation.watchPosition(

    (position) => {

      const newLocation = [
        position.coords.latitude,
        position.coords.longitude
      ];

      setLocation(newLocation);
      setLocationMode("current");
      setSelectedShopId(null);

      setLocationMessage(
        "Live location is active. Nearby shops are updating automatically."
      );

      setLocating(false);
    },

    (error) => {

      let message = "Unable to access your location.";

      if (error.code === 1) {
        message = "Location permission denied. Please allow location access.";
      } else if (error.code === 2) {
        message = "Your current location is unavailable.";
      } else if (error.code === 3) {
        message = "Location request timed out. Please try again.";
      }

      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }

      setTracking(false);
      setLocating(false);
      setLocationMessage(message);
    },

    {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 15000
    }

  );

  watchIdRef.current = watchId;
  setTracking(true);
};

// Stop live location tracking
const stopLocationTracking = () => {

  if (watchIdRef.current !== null) {
    navigator.geolocation.clearWatch(watchIdRef.current);
    watchIdRef.current = null;
  }

  setTracking(false);
  setLocating(false);

  setLocationMessage(
    "Live tracking stopped. Showing your last selected location."
  );
};


// Clean up location tracking when page is closed
useEffect(() => {
  return () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
  };
}, []);

  // Fetch nearby shops from Spring Boot backend
  useEffect(() => {

    const fetchNearbyShops = async () => {

      setLoading(true);
      setError("");

      try {

        const url =
          `https://salebuy-z53f.onrender.com/api/shops/nearby` +
          `?latitude=${location[0]}` +
          `&longitude=${location[1]}` +
          `&radius=${radius}`;

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error("Unable to load nearby shops.");
        }

        const data = await response.json();

        setShops(Array.isArray(data) ? data : []);

      } catch (err) {

        setError(
          "Could not connect to SaleBuy server. Please check that your backend is running."
        );

        setShops([]);

      } finally {

        setLoading(false);
      }
    };

    fetchNearbyShops();

  }, [location, radius]);

  // Select location manually from map
  const handleMapLocation = (newLocation) => {

    setLocation(newLocation);
    setLocationMode("selected");
    setSelectedShopId(null);

    setLocationMessage(
      "Showing shops near the location you selected on the map."
    );
  };

  // Select shop from list or map
  const handleShopSelect = (shopId) => {
    setSelectedShopId(shopId);
  };

  // Find selected shop
  const selectedShop = shops.find(
    (shop) => shop.id === selectedShopId
  );

  // Filter shops by selected category
const filteredShops = shops.filter((shop) => {
  return (
    selectedCategory === "All" ||
    (shop.category || "").toLowerCase() ===
      selectedCategory.toLowerCase()
  );
});

  
// Find the nearest shop in selected category
const nearestShop =
  filteredShops.length > 0 ? filteredShops[0] : null;



  return (

    <div className="nearby-page">

      {/* Header */}
      <div className="nearby-header">

        <div>
          <span className="nearby-tag">
            SALEBUY LOCATION SERVICE
          </span>

          <h1>Find Shops Near You</h1>

          <p>
            Discover nearby stores and explore shops around your location.
          </p>
        </div>

       
{tracking ? (
  <button
    className="location-button stop-tracking-button"
    onClick={stopLocationTracking}
  >
    ■ Stop Live Tracking
  </button>
) : (
  <button
    className="location-button"
    onClick={getCurrentLocation}
    disabled={locating}
  >
    {locating
      ? "Locating..."
      : "◎ Start Live Tracking"}
  </button>
)}


      </div>

      {/* Location information */}
      <div className="location-info">

        <span className="location-dot"></span>

        <span>{locationMessage}</span>

      </div>

      {/* Search controls */}
      <div className="nearby-toolbar">

        <div>

          <label htmlFor="radius">
            Search radius
          </label>

          <select
            id="radius"
            value={radius}
            onChange={(e) => {
              setRadius(Number(e.target.value));
              setSelectedShopId(null);
            }}
          >
            <option value="2">2 km</option>
            <option value="5">5 km</option>
            <option value="10">10 km</option>
            <option value="20">20 km</option>
            <option value="50">50 km</option>
          </select>

        </div>

        <div className="shop-count">
          {loading
            ? "Searching shops..."
          : `${filteredShops.length} shops found`}
        </div>

      </div>

      <div className="category-filter-section">
  <h3>Filter by Category</h3>

  <div className="category-filter-options">
    {[
      "All",
      "Grocery",
      "Electronics",
      "Fashion",
      "Clothing",
      "Hardware",
      "Medical",
      "Restaurant",
      "General Store"
    ].map((category) => (
      <button
        key={category}
        type="button"
        className={
          selectedCategory === category
            ? "category-filter-btn active"
            : "category-filter-btn"
        }
        onClick={() => {
          setSelectedCategory(category);
          setSelectedShopId(null);
        }}
      >
        {category === "All" ? "All Shops" : category}
      </button>
    ))}
  </div>
</div>


{/* Travel Mode Selector */}
<div className="travel-mode-section">

  <div className="travel-mode-heading">
    <h3>Choose Travel Mode</h3>
    <p>Select how you want to reach the shop.</p>
  </div>

  <div className="travel-mode-options">

    <button
      type="button"
      className={travelMode === "driving" ? "travel-mode-btn active" : "travel-mode-btn"}
      onClick={() => setTravelMode("driving")}
    >
      🚗 Driving
    </button>

    <button
      type="button"
      className={travelMode === "walking" ? "travel-mode-btn active" : "travel-mode-btn"}
      onClick={() => setTravelMode("walking")}
    >
      🚶 Walking
    </button>

    <button
      type="button"
      className={travelMode === "bicycling" ? "travel-mode-btn active" : "travel-mode-btn"}
      onClick={() => setTravelMode("bicycling")}
    >
      🚴 Cycling
    </button>

  </div>
</div>


      {/* Main content */}
      <div className="nearby-layout">

        {/* Map */}
        <div className="map-section">

          <div className="map-heading">

            <h2>Explore Map</h2>

            <span>
              Click anywhere on the map to search there
            </span>

          </div>

          <MapContainer
            center={location}
            zoom={15}
            scrollWheelZoom={true}
            className="nearby-map"
          >

            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <MapUpdater center={location} />

            <MapFocus selectedShop={selectedShop} />

            <MapClickHandler onSelect={handleMapLocation} />

            {/* Customer location marker */}
            <CircleMarker
              center={location}
              radius={10}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#2563eb",
                fillOpacity: 1,
                weight: 3
              }}
            >

              <Popup>
                <strong>
                  {locationMode === "current"
                    ? "Your current location"
                    : locationMode === "selected"
                    ? "Selected search location"
                    : "Demo search location"}
                </strong>
              </Popup>

            </CircleMarker>

            {/* Interactive shop markers */}
           {filteredShops.map((shop) => (

              <ShopMarker
                key={shop.id}
                shop={shop}
                selected={selectedShopId === shop.id}
                onSelect={handleShopSelect}
              />

            ))}

          </MapContainer>

        </div>

        {/* Shop list */}
        <div className="shops-section">

          <div className="shops-heading">

            <div>
              <h2>Nearby Shops</h2>

              <p>
                Stores closest to your selected location
              </p>
            </div>
<span className="shops-number">
  {filteredShops.length}
</span>

          </div>

          {loading && (
            <div className="nearby-message">
              Finding nearby shops...
            </div>
          )}

          {!loading && error && (
            <div className="nearby-error">
              {error}
            </div>
          )}

       {!loading && !error && filteredShops.length === 0 && (
  <div className="nearby-message">
    No {selectedCategory === "All" ? "" : selectedCategory + " "}
    shops found within {radius} km.
    Try another category or increase the search radius.
  </div>
)}

         {!loading && !error && filteredShops.map((shop) => (

            <div
              className={`shop-card ${
                selectedShopId === shop.id ? "selected" : ""
              }`}
              key={shop.id}
              onClick={() => handleShopSelect(shop.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleShopSelect(shop.id);
                }
              }}
            >

              <div className="shop-card-top">

                <div className="shop-icon">
                  🏪
                </div>

                {nearestShop && shop.id === nearestShop.id && (
  <span className="nearest-shop-badge">
    ★ NEAREST SHOP
  </span>
)}

                <div className="shop-title">

                  <h3>{shop.shopName}</h3>

                  <span>{shop.category}</span>

                </div>

                <div className="shop-distance">
                  {shop.distanceKm} km
                </div>

              </div>

              <div className="shop-address">

                <span>📍</span>

                <span>
                  {shop.address}, {shop.city}
                </span>

              </div>

              {shop.phone && (
                <div className="shop-phone">
                  <span>☎</span> {shop.phone}
                </div>
              )}

             

<a
  className="directions-link"
  href={`https://www.google.com/maps/dir/?api=1&origin=${location[0]},${location[1]}&destination=${shop.latitude},${shop.longitude}&travelmode=${travelMode}`}
  target="_blank"
  rel="noopener noreferrer"
  onClick={(e) => e.stopPropagation()}
>
  {travelMode === "driving"
    ? "🚗 Driving Directions ↗"
    : travelMode === "walking"
    ? "🚶 Walking Directions ↗"
    : "🚴 Cycling Directions ↗"}
</a>


              <a
  className="view-shop-link"
  href={`/?page=shop-details&id=${shop.id}`}
  onClick={(e) => e.stopPropagation()}
>
  View Shop →
</a>

            </div>

          ))}

        </div>

      </div>

      <div className="nearby-footer">
        Map data © OpenStreetMap contributors
      </div>

    </div>
  );
}

export default NearbyShops;
