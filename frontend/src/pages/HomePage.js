
import React, { useEffect, useState } from "react";
import "./HomePage.css";

const API = "https://salebuy-z53f.onrender.com";

const categories = [
  ["📱", "Electronics"],
  ["👕", "Fashion"],
  ["🏠", "Home & Living"],
  ["🥫", "Grocery"],
  ["💄", "Beauty"],
  ["⚽", "Sports"]
];

const fallbackImage =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">
      <rect width="100%" height="100%" fill="#f1f3f6"/>
      <text x="50%" y="48%" text-anchor="middle" font-size="55">📦</text>
      <text x="50%" y="68%" text-anchor="middle" font-size="18" fill="#64748b">
        Image unavailable
      </text>
    </svg>
  `);

function HomePage() {
  const [products, setProducts] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedShop, setSelectedShop] = useState(null);
  const [loading, setLoading] = useState(true);

  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );

  const role = user?.role?.toUpperCase();

  const dashboardPage = {
    CUSTOMER: "dashboard",
    SELLER: "seller",
    ADMIN: "admin"
  }[role];

  const handleLogout = () => {
    localStorage.removeItem("salebuyUser");
    localStorage.removeItem("salebuyToken");
    window.location.href = "/";
  };

  const requireLogin = (page) => {
    if (!user) {
      window.location.href = "/?page=login";
      return;
    }

    window.location.href = `/?page=${page}`;
  };

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [productsRes, featuredRes, shopsRes] = await Promise.all([
          fetch(`${API}/api/products/public`),
          fetch(`${API}/api/products/featured`),
          fetch(`${API}/api/shops/public`)
        ]);

        if (productsRes.ok) {
          setProducts(await productsRes.json());
        }

        if (featuredRes.ok) {
          setFeaturedProducts(await featuredRes.json());
        }

        if (shopsRes.ok) {
          setShops(await shopsRes.json());
        }
      } catch (error) {
        console.error("Homepage loading error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  const openProduct = (product) => {
    window.location.href = `/?page=product-details&id=${product.id}`;
  };

  const getImageUrl = (imageUrl) => {
    if (!imageUrl || typeof imageUrl !== "string") {
      return fallbackImage;
    }

    const path = imageUrl.trim();

    if (
      path.startsWith("http://") ||
      path.startsWith("https://") ||
      path.startsWith("data:")
    ) {
      return path;
    }

    return `${API}/${path.replace(/^\/+/, "")}`;
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.productName?.toLowerCase().includes(search.toLowerCase());

    const productCategory = (product.category || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    const selected = selectedCategory
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    const matchesCategory =
      !selectedCategory ||
      productCategory.includes(selected) ||
      selected.includes(productCategory);

    const matchesShop =
      !selectedShop ||
      String(product.shop?.id) === String(selectedShop.id);

    return matchesSearch && matchesCategory && matchesShop;
  });

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const selectCategory = (category) => {
    setSelectedCategory(category);
    setSelectedShop(null);

    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth"
    });
  };

  const selectShop = (shop) => {
    // Open a dedicated shop page
    window.location.href = `/?page=shop-details&id=${shop.id}`;
  };

  const clearFilters = () => {
    setSelectedCategory("");
    setSelectedShop(null);
    setSearch("");
  };

  const ProductCard = ({ product }) => (
    <article className="sb-home-product-card">
      <div
        className="sb-home-product-image"
        onClick={() => openProduct(product)}
      >
        <img
          src={getImageUrl(product.imageUrl)}
          alt={product.productName || "Product"}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = fallbackImage;
          }}
        />
      </div>

      <div className="sb-home-product-info">
        <h3 onClick={() => openProduct(product)}>
          {product.productName}
        </h3>

        <p className="sb-home-product-shop">
          {product.shop?.shopName || "SaleBuy Shop"}
        </p>

        <strong>{formatPrice(product.price)}</strong>

        <button onClick={() => openProduct(product)}>
          View Product
        </button>
      </div>
    </article>
  );

  return (
    <div className="sb-home">

      {/* HEADER */}
      <header className="sb-home-header">

        <a href="/" className="sb-home-logo">
          Sale<span>Buy</span>
        </a>

       <button
  type="button"
  className="sb-home-location"
  onClick={() => {
    window.location.href = "/?page=nearby-shops";
  }}
>
  📍 Deliver to
  <strong>Find Nearby Shops</strong>
</button>

        <form
          className="sb-home-search"
          onSubmit={(e) => {
            e.preventDefault();
            document.getElementById("products")?.scrollIntoView({
              behavior: "smooth"
            });
          }}
        >
          <input
            type="search"
            placeholder="Search products on SaleBuy..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button type="submit">🔍</button>
        </form>

        {/* ACCOUNT SECTION */}
        <div className="sb-home-account">

          {user ? (
            <div className="sb-home-user-menu">

              <div className="sb-home-user-info">
                <span>Hello, {user.name || "User"}</span>
                <strong className={`sb-home-role ${role?.toLowerCase()}`}>
                  {role || "USER"}
                </strong>
              </div>

              {dashboardPage && (
                <button
                  type="button"
                  className="sb-home-dashboard-btn"
                  onClick={() => {
                    window.location.href = `/?page=${dashboardPage}`;
                  }}
                >
                  {role === "CUSTOMER"
                    ? "My Dashboard"
                    : role === "SELLER"
                    ? "Seller Dashboard"
                    : "Admin Dashboard"}
                </button>
              )}

              {role === "CUSTOMER" && (
                <button
                  type="button"
                  className="sb-home-account-btn"
                  onClick={() => requireLogin("orders")}
                >
                  My Orders
                </button>
              )}

              {role === "SELLER" && (
                <button
                  type="button"
                  className="sb-home-account-btn"
                  onClick={() => requireLogin("my-shop")}
                >
                  My Shop
                </button>
              )}

              <button
                type="button"
                className="sb-home-logout"
                onClick={handleLogout}
              >
                Logout
              </button>

            </div>
          ) : (
            <div className="sb-home-auth-buttons">
              <a href="/?page=login">Login</a>
              <a href="/?page=register">Register</a>
            </div>
          )}

        </div>

        <button
          className="sb-home-cart"
          onClick={() => requireLogin("cart")}
        >
          🛒 Cart
        </button>

      </header>

     
<nav className="sb-home-nav">
  <a href="#categories">All Categories</a>
  <a href="#featured">Featured Products</a>
  <a href="#shops">Popular Shops</a>
  <a href="#products">All Products</a>
  <a href="#shops">Explore Shops</a>
  <a href="/?page=nearby-shops" className="nearby-nav-link">
    📍 Nearby Shops
  </a>
</nav>


      {/* HERO BANNER */}
      <section className="sb-home-hero">
        <div className="sb-home-hero-content">
          <p>WELCOME TO SALEBUY</p>
          <h1>Everything You Need, All in One Place.</h1>
          <span>
            Discover products, explore shops and enjoy a better
            shopping experience.
          </span>
          <a href="#products">Explore Products →</a>
        </div>

        <div className="sb-home-hero-art">🛍️</div>
      </section>

      {/* CATEGORIES */}
      <section className="sb-home-section" id="categories">
        <div className="sb-home-section-heading">
          <div>
            <h2>Shop by Category</h2>
            <p>Explore products from different categories</p>
          </div>
        </div>

        <div className="sb-home-category-grid">
          {categories.map(([icon, name]) => (
            <button
              type="button"
              className="sb-home-category"
              key={name}
              onClick={() => selectCategory(name)}
            >
              <span>{icon}</span>
              <strong>{name}</strong>
            </button>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="sb-home-section" id="featured">
        <div className="sb-home-section-heading">
          <div>
            <h2>Featured Products</h2>
            <p>Handpicked products from SaleBuy</p>
          </div>
        </div>

        {loading ? (
          <p>Loading featured products...</p>
        ) : featuredProducts.length > 0 ? (
          <div className="sb-home-product-grid">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p>
            No featured products available right now.
            Admin can select products from the Admin Dashboard.
          </p>
        )}
      </section>

      {/* POPULAR SHOPS */}
      <section className="sb-home-section" id="shops">
        <div className="sb-home-section-heading">
          <div>
            <h2>Popular Shops</h2>
            <p>Discover shops on SaleBuy</p>
          </div>
        </div>

        <div className="sb-home-shop-grid">
          {shops.map((shop) => (
            <button
              type="button"
              className="sb-home-shop-card"
              key={shop.id}
              onClick={() => selectShop(shop)}
            >
              <div className="sb-home-shop-icon">🏪</div>
              <h3>{shop.shopName}</h3>
              <p>{shop.description || "Explore this shop"}</p>
              <span>Explore Shop →</span>
            </button>
          ))}

          {!loading && shops.length === 0 && (
            <p>No shops available right now.</p>
          )}
        </div>
      </section>

      {/* ALL PRODUCTS */}
      <section className="sb-home-section" id="products">
        <div className="sb-home-section-heading">
          <div>
            <h2>
              {selectedShop
                ? `Products from ${selectedShop.shopName}`
                : selectedCategory
                ? `${selectedCategory} Products`
                : "Explore All Products"}
            </h2>
            <p>Find something you love</p>
          </div>

          {(selectedShop || selectedCategory || search) && (
            <button
              type="button"
              onClick={clearFilters}
              className="sb-home-clear-filter"
            >
              Clear Filters ✕
            </button>
          )}
        </div>

        {loading ? (
          <p>Loading products...</p>
        ) : filteredProducts.length > 0 ? (
          <div className="sb-home-product-grid">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p>No products found. Try another search or category.</p>
        )}
      </section>

      {/* FOOTER */}
      <footer className="sb-home-footer">
        <h2>Sale<span>Buy</span></h2>
        <p>Your marketplace. Your choice. Your SaleBuy.</p>
        <p>
          © {new Date().getFullYear()} SaleBuy. All rights reserved.
        </p>
      </footer>

    </div>
  );
}

export default HomePage;
