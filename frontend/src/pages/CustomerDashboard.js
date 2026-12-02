
import { useState, useEffect, useCallback } from "react";
import "./CustomerDashboard.css";

function CustomerDashboard() {
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [shopName, setShopName] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
const [showNotifications, setShowNotifications] = useState(false);
const [notificationLoading, setNotificationLoading] = useState(false);

  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );

  const userId = user ? user.id : null;

  // Load the total quantity of items in the cart
  const loadCartCount = useCallback(async () => {
  if (!userId) {
    setCartCount(0);
    return;
  }

  try {
    const response = await fetch(
      `https://salebuy-z53f.onrender.com/api/cart/${userId}`
    );

    if (!response.ok) return;

    const data = await response.json();

    const count = Array.isArray(data)
      ? data.reduce(
          (total, item) =>
            total + Number(item.quantity || 0),
          0
        )
      : 0;

    setCartCount(count);
  } catch (error) {
    console.error("Cart count loading failed:", error);
  }
}, [userId]);


// Load customer notifications
const loadNotifications = useCallback(async () => {
  if (!userId) return;

  setNotificationLoading(true);

  try {
    const response = await fetch(
      `https://salebuy-z53f.onrender.com/api/notifications/${userId}`
    );

    if (!response.ok) {
      throw new Error("Unable to load notifications");
    }

    const data = await response.json();
    setNotifications(data);
  } catch (error) {
    console.error("Notification loading failed:", error);
  } finally {
    setNotificationLoading(false);
  }
}, [userId]);

// Count unread notifications
const unreadCount = notifications.filter(
  (notification) =>
    !(notification.read ?? notification.isRead)
).length;

// Mark notification as read
const markNotificationAsRead = async (notificationId) => {
  try {
    const response = await fetch(
      `https://salebuy-z53f.onrender.com/api/notifications/${notificationId}/read`,
      { method: "PUT" }
    );

    if (!response.ok) {
      throw new Error("Unable to mark notification as read");
    }

    await loadNotifications();
  } catch (error) {
    console.error("Mark as read failed:", error);
    alert("Unable to update notification.");
  }
};

  // Load cart count when the dashboard opens
 useEffect(() => {
  loadCartCount();
}, [loadCartCount]);

useEffect(() => {
  loadNotifications();
}, [loadNotifications]);

  // Search products using selected filters
  const handleSearch = async () => {
    if (minPrice !== "" && Number(minPrice) < 0) {
      alert("Minimum price cannot be negative.");
      return;
    }

    if (maxPrice !== "" && Number(maxPrice) < 0) {
      alert("Maximum price cannot be negative.");
      return;
    }

    if (
      minPrice !== "" &&
      maxPrice !== "" &&
      Number(minPrice) > Number(maxPrice)
    ) {
      alert("Minimum price cannot exceed maximum price.");
      return;
    }

    const params = new URLSearchParams();

    if (search.trim()) params.append("name", search.trim());
    if (category) params.append("category", category);
    if (minPrice !== "") params.append("minPrice", minPrice);
    if (maxPrice !== "") params.append("maxPrice", maxPrice);
    if (shopName.trim()) params.append("shopName", shopName.trim());

    setLoading(true);
    setSearched(true);

    try {
      const response = await fetch(
        `https://salebuy-z53f.onrender.com/api/products/filter?${params.toString()}`
      );

      if (!response.ok) {
        throw new Error("Unable to fetch products.");
      }

      const data = await response.json();
      setProducts(data);
    } catch (error) {
      console.error("Product search failed:", error);
      setProducts([]);
      alert(
        "Unable to load products. Please check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  // Reset filters and search results
  const handleReset = () => {
    setSearch("");
    setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setShopName("");
    setProducts([]);
    setSearched(false);
  };

  // Add product to cart and refresh cart count
  const handleAddToCart = async (productId) => {
    if (!userId) {
      alert("Please login first.");
      return;
    }

    try {
      const response = await fetch(
        `https://salebuy-z53f.onrender.com/api/cart/add?userId=${userId}&productId=${productId}&quantity=1`,
        { method: "POST" }
      );

      if (response.ok) {
        await loadCartCount();
        alert("Product added to cart!");
      } else {
        alert("Failed to add product to cart.");
      }
    } catch (error) {
      console.error("Cart error:", error);
      alert("Server connection failed.");
    }
  };

  
  // Add product to wishlist
  const handleAddToWishlist = async (productId) => {
    if (!userId) {
      alert("Please login first.");
      return;
    }

    try {
      const response = await fetch(
        `https://salebuy-z53f.onrender.com/api/wishlist/add?userId=${userId}&productId=${productId}`,
        { method: "POST" }
      );

      const data = await response.json();

      if (response.ok) {
        alert("❤️ Product added to wishlist!");
      } else {
        alert(data.message || "Unable to add product to wishlist.");
      }
    } catch (error) {
      console.error("Wishlist error:", error);
      alert("Server connection failed.");
    }
  };

  
  // Add product to comparison
  const handleAddToCompare = (productId) => {
    const savedIds = JSON.parse(
      localStorage.getItem("salebuyCompare") || "[]"
    );

    if (savedIds.some((id) => String(id) === String(productId))) {
      alert("Product is already in comparison!");
      return;
    }

    if (savedIds.length >= 3) {
      alert("You can compare maximum 3 products.");
      return;
    }

    const updatedIds = [...savedIds, productId];

    localStorage.setItem(
      "salebuyCompare",
      JSON.stringify(updatedIds)
    );

    alert("Product added to comparison!");
  };



  // Select category and search automatically
  const handleCategoryClick = (selectedCategory) => {
    setCategory(selectedCategory);

    const params = new URLSearchParams();
    params.append("category", selectedCategory);

    setLoading(true);
    setSearched(true);
    setProducts([]);

    fetch(
      `https://salebuy-z53f.onrender.com/api/products/filter?${params.toString()}`
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to fetch products.");
        }

        return response.json();
      })
      .then((data) => setProducts(data))
      .catch((error) => {
        console.error("Category search failed:", error);
        setProducts([]);
        alert("Unable to load products. Please check the backend.");
      })
      .finally(() => setLoading(false));

    document.getElementById("product-search")?.scrollIntoView({
      behavior: "smooth"
    });
  };

  return (
    <div className="dashboard">
  <header className="dashboard-header">
  <h1>SaleBuy</h1>

  <div className="dashboard-header-actions">

    {/* Notification Bell */}
    <div className="notification-wrapper">
      <button
        className="notification-bell"
        onClick={() => {
          setShowNotifications(!showNotifications);
          if (!showNotifications) loadNotifications();
        }}
      >
        🔔

        {unreadCount > 0 && (
          <span className="notification-count">
            {unreadCount}
          </span>
        )}
      </button>

      {showNotifications && (
        <div className="notification-dropdown">

          <div className="notification-heading">
            <h3>Notifications</h3>
            <button onClick={loadNotifications}>↻</button>
          </div>

          {notificationLoading ? (
            <p className="notification-empty">Loading notifications...</p>
          ) : notifications.length === 0 ? (
            <p className="notification-empty">No notifications yet.</p>
          ) : (
            notifications.map((notification) => {
              const isRead = notification.read ?? notification.isRead;

              return (
                <div
                  className={`notification-item ${isRead ? "read" : "unread"}`}
                  key={notification.id}
                >
                  <p>{notification.message}</p>

                  <small>
                    {notification.createdAt
                      ? new Date(notification.createdAt).toLocaleString()
                      : ""}
                  </small>

                  {!isRead && (
                    <button
                      className="mark-read-button"
                      onClick={() => markNotificationAsRead(notification.id)}
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>

    {/* Cart */}
    <button
      className="action-button"
      onClick={() => window.location.href = "/?page=cart"}
    >
      🛒 Cart ({cartCount})
    </button>

    {/* Wishlist */}
<button
  className="action-button"
  onClick={() => {
    window.location.href = "/?page=wishlist";
  }}
>
  ❤️ Wishlist
</button>

    <span>{user ? user.name : "Customer"}</span>

    {/* Logout */}
    <button
      className="logout-button"
      onClick={() => {
        localStorage.removeItem("salebuyUser");
        window.location.href = "/";
      }}
    >
      Logout
    </button>

  </div>
</header>

      <main className="dashboard-content">
        {/* Welcome banner */}
       
{/* Welcome banner */}
<section className="customer-hero">

  <div className="hero-text">

    <span className="hero-tag">WELCOME TO SALEBUY</span>

    <h2>Hello, {user ? user.name : "Customer"}! 👋</h2>

    <p>
      Discover local shops, explore products, and find
      everything you need in one place.
    </p>

    <div className="hero-buttons">

      <button
        className="hero-button"
        onClick={() => {
          document
            .getElementById("product-search")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
      >
        Explore Products →
      </button>

      <button
        className="hero-button nearby-hero-button"
        onClick={() => {
          window.location.href = "/?page=nearby-shops";
        }}
      >
        📍 Find Nearby Shops
      </button>

    </div>

  </div>

  <div className="hero-art" aria-hidden="true">
    🛍️
  </div>

</section>


        {/* Product search and filters */}
        <section className="filter-section" id="product-search">
          <h2>Search &amp; Filter Products</h2>

          <div className="search-box">
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSearch();
              }}
            />

            <button onClick={handleSearch} disabled={loading}>
              {loading ? "Searching..." : "Search"}
            </button>
          </div>

          <div className="filter-grid">
            <div className="filter-field">
              <label htmlFor="category">Category</label>

              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                <option value="Grocery">Grocery</option>
                <option value="Electronics">Electronics</option>
                <option value="Petrol Pump">Petrol Pump</option>
                <option value="Construction">Construction</option>
                <option value="Paint">Paint</option>
                <option value="Printer">Printer</option>
                <option value="Plumbing">Plumbing</option>
              </select>
            </div>

            <div className="filter-field">
              <label htmlFor="minPrice">Minimum Price (₹)</label>

              <input
                id="minPrice"
                type="number"
                min="0"
                placeholder="e.g. 50"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
            </div>

            <div className="filter-field">
              <label htmlFor="maxPrice">Maximum Price (₹)</label>

              <input
                id="maxPrice"
                type="number"
                min="0"
                placeholder="e.g. 500"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>

            <div className="filter-field">
              <label htmlFor="shopName">Shop Name</label>

              <input
                id="shopName"
                type="text"
                placeholder="Enter shop name..."
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
              />
            </div>
          </div>

          <button
            className="action-button"
            onClick={handleReset}
            disabled={loading}
          >
            Reset Filters
          </button>
        </section>

        {/* Search results */}
        <section className="results-section">
          <div className="results-heading">
            <div>
              <h2>Search Results</h2>
              <p>Find the right products from SaleBuy shops.</p>
            </div>

            {searched && !loading && (
              <span className="results-count">
                {products.length} product(s)
              </span>
            )}
          </div>

          {loading ? (
            <div className="results-state">
              <div className="loading-spinner"></div>
              <h3>Finding products...</h3>
              <p>Please wait while we search SaleBuy.</p>
            </div>
          ) : products.length === 0 ? (
            <div className="results-state">
              <div className="empty-state-icon">
                {searched ? "🔎" : "🛍️"}
              </div>

              <h3>
                {searched ? "No products found" : "Ready to explore?"}
              </h3>

              <p>
                {searched
                  ? "Try a different product name or adjust your filters."
                  : "Search for a product or choose a category to get started."}
              </p>

              {searched && (
                <button
                  className="action-button"
                  onClick={handleReset}
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="product-grid">
              {products.map((product) => (
                <div className="product-card" key={product.id}>
                  <img
                    src={product.imageUrl || "/product-placeholder.svg"}
                    alt={product.productName || "SaleBuy product"}
                    className="product-image"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/product-placeholder.svg";
                    }}
                  />

                  <h3>{product.productName}</h3>
                  <p>{product.description}</p>

                  <p className="product-shop">
                    🏪 Shop: {product.shop?.shopName || "Shop name unavailable"}
                  </p>

                  <p>
                    Category: {product.category || "Not specified"}
                  </p>

                  <p className="product-price">₹{product.price}</p>
                  <p className="product-stock">Stock: {product.stock}</p>

                  <button
  className="action-button"
  onClick={() => handleAddToWishlist(product.id)}
>
  ❤️ Add to Wishlist
</button>

<button
  className="action-button"
  onClick={() => handleAddToCompare(product.id)}
>
  ⚖️ Compare Product
</button>

                  <button
                    className="action-button"
                    onClick={() => handleAddToCart(product.id)}
                  >
                    🛒 Add to Cart
                  </button>

                  <button
                    className="action-button"
                    onClick={() => {
                      window.location.href =
                        `/?page=product-details&id=${product.id}`;
                    }}
                  >
                    👁️ View Details
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Shop categories */}
        <section className="categories-section">
          <h2>Shop by Category</h2>

          <div className="category-grid">
            <button
              type="button"
              className="category-card"
              onClick={() => handleCategoryClick("Grocery")}
            >
              🛒
              <h3>Grocery</h3>
            </button>

            <button
              type="button"
              className="category-card"
              onClick={() => handleCategoryClick("Petrol Pump")}
            >
              ⛽
              <h3>Petrol Pump</h3>
            </button>

            <button
              type="button"
              className="category-card"
              onClick={() => handleCategoryClick("Construction")}
            >
              🧱
              <h3>Construction</h3>
            </button>

            <button
              type="button"
              className="category-card"
              onClick={() => handleCategoryClick("Paint")}
            >
              🎨
              <h3>Paint</h3>
            </button>

            <button
              type="button"
              className="category-card"
              onClick={() => handleCategoryClick("Printer")}
            >
              🖨️
              <h3>Printer</h3>
            </button>

            <button
              type="button"
              className="category-card"
              onClick={() => handleCategoryClick("Plumbing")}
            >
              🔧
              <h3>Plumbing</h3>
            </button>
          </div>
        </section>

        {/* Quick actions */}
        <section className="quick-actions-section">
          <h2>Quick Actions</h2>

          <div className="action-container">
            <button
  className="action-button"
  onClick={() => {
    window.location.href = "/?page=nearby-shops";
  }}
>
  📍 Nearby Shops
</button>

            
<button
  className="action-button"
  onClick={() => {
    window.location.href = "/?page=recently-viewed";
  }}
>
  👀 Recently Viewed
</button>


            <button
  className="action-button"
  onClick={() => {
    window.location.href = "/?page=compare";
  }}
>
  ⚖️ Compare Products
</button>

            <button
  className="action-button"
  onClick={() => {
    window.location.href = "/?page=wishlist";
  }}
>
  ❤️ My Wishlist
</button>


            <button
              className="action-button"
              onClick={() => {
                window.location.href = "/?page=cart";
              }}
            >
              🛒 My Cart ({cartCount})
            </button>

            <button
              className="action-button"
              onClick={() => {
                window.location.href = "/?page=orders";
              }}
            >
              📦 My Orders
            </button>

            <button
              className="action-button"
              onClick={() => {
                window.location.href = "/?page=profile";
              }}
            >
              👤 My Profile
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default CustomerDashboard;
