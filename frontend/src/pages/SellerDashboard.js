
import "./SellerDashboard.css";

function SellerDashboard() {
  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );

  const goTo = (page) => {
    window.location.href = `/?page=${page}`;
  };

  const logout = () => {
    localStorage.removeItem("salebuyUser");
    localStorage.removeItem("salebuyToken");
    window.location.href = "/";
  };

  const sections = [
    {
      title: "Shop Management",
      description: "Manage your marketplace store.",
      items: [
        {
          icon: "🏪",
          title: "Create Shop",
          description: "Register your shop on SaleBuy.",
          page: "create-shop",
          action: "Create Shop"
        },
        {
          icon: "🏬",
          title: "My Shop",
          description: "Manage shop details and information.",
          page: "my-shop",
          action: "Manage Shop"
        }
      ]
    },
    {
      title: "Product Management",
      description: "Manage your product catalogue.",
      items: [
        {
          icon: "➕",
          title: "Add Product",
          description: "Add products to your shop.",
          page: "add-product",
          action: "Add Product"
        },
        {
          icon: "📦",
          title: "My Products",
          description: "Manage prices, stock and products.",
          page: "my-products",
          action: "View Products"
        }
      ]
    },
    {
      title: "Order Management",
      description: "Manage customer purchases.",
      items: [
        {
          icon: "🛒",
          title: "Seller Orders",
          description: "View and process customer orders.",
          page: "seller-orders",
          action: "Manage Orders"
        }
      ]
    },
    {
      title: "Customer Feedback",
      description: "Build trust through customer feedback.",
      items: [
        {
          icon: "⭐",
          title: "Product Reviews",
          description: "Read product reviews and reply to customers.",
          page: "seller-reviews",
          action: "View Product Reviews"
        },
        {
          icon: "💬",
          title: "Shop Reviews",
          description: "Manage shop ratings and reply to shop reviews.",
          page: "seller-shop-reviews",
          action: "Manage Shop Reviews"
        }
      ]
    }
  ];

  return (
    <div className="seller-dashboard">

      {/* SIDEBAR */}
      <aside className="seller-sidebar">
        <a href="/" className="seller-brand">
          Sale<span>Buy</span>
        </a>

        <div className="seller-sidebar-profile">
          <div className="seller-avatar">
            {(user?.name || "S").charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{user?.name || "Seller"}</strong>
            <span>Seller Account</span>
          </div>
        </div>

        <span className="seller-menu-label">MAIN MENU</span>

        <button
          className="seller-nav-item active"
          onClick={() => goTo("seller")}
        >
          <span>▦</span> Dashboard
        </button>

        <button
          className="seller-nav-item"
          onClick={() => goTo("my-shop")}
        >
          <span>🏪</span> My Shop
        </button>

        <button
          className="seller-nav-item"
          onClick={() => goTo("my-products")}
        >
          <span>📦</span> Products
        </button>

        <button
          className="seller-nav-item"
          onClick={() => goTo("seller-orders")}
        >
          <span>🛒</span> Orders
        </button>

        <button
          className="seller-nav-item"
          onClick={() => goTo("seller-reviews")}
        >
          <span>⭐</span> Product Reviews
        </button>

        <button
          className="seller-nav-item"
          onClick={() => goTo("seller-shop-reviews")}
        >
          <span>💬</span> Shop Reviews
        </button>

        <div className="seller-sidebar-bottom">
          <button
            className="seller-nav-item"
            onClick={() => goTo("dashboard")}
          >
            <span>🌐</span> Customer Dashboard
          </button>

          <button
            className="seller-logout"
            onClick={logout}
          >
            <span>↪</span> Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="seller-main">

        {/* TOPBAR */}
        <header className="seller-topbar">
          <div>
            <span className="seller-topbar-label">SALEBUY MARKETPLACE</span>
            <h2>Seller Dashboard</h2>
          </div>

          <div className="seller-topbar-right">
            <span className="seller-status">
              ● Seller Account
            </span>

            <div className="seller-top-avatar">
              {(user?.name || "S").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* WELCOME BANNER */}
        <section className="seller-welcome-banner">
          <div>
            <span className="seller-banner-label">
              SELLER CONTROL CENTER
            </span>

            <h1>
              Welcome back, {user?.name || "Seller"} 👋
            </h1>

            <p>
              Manage your shop, products, customer orders and reviews
              from one place.
            </p>

            <button onClick={() => goTo("add-product")}>
              + Add New Product
            </button>
          </div>

          <div className="seller-banner-art">
            🛍️
          </div>
        </section>

        {/* QUICK OVERVIEW */}
        <section className="seller-overview">
          <div className="seller-overview-heading">
            <div>
              <h2>Your Workspace</h2>
              <p>Quick access to your business operations.</p>
            </div>
          </div>

          <div className="seller-overview-grid">

            <button
              className="seller-overview-card"
              onClick={() => goTo("my-shop")}
            >
              <span className="seller-overview-icon">🏪</span>
              <div>
                <strong>My Shop</strong>
                <p>Shop information</p>
              </div>
              <span className="seller-card-arrow">→</span>
            </button>

            <button
              className="seller-overview-card"
              onClick={() => goTo("my-products")}
            >
              <span className="seller-overview-icon">📦</span>
              <div>
                <strong>Products</strong>
                <p>Product catalogue</p>
              </div>
              <span className="seller-card-arrow">→</span>
            </button>

            <button
              className="seller-overview-card"
              onClick={() => goTo("seller-orders")}
            >
              <span className="seller-overview-icon">🛒</span>
              <div>
                <strong>Orders</strong>
                <p>Customer purchases</p>
              </div>
              <span className="seller-card-arrow">→</span>
            </button>

            <button
              className="seller-overview-card"
              onClick={() => goTo("seller-shop-reviews")}
            >
              <span className="seller-overview-icon">⭐</span>
              <div>
                <strong>Shop Reviews</strong>
                <p>Customer feedback</p>
              </div>
              <span className="seller-card-arrow">→</span>
            </button>

          </div>
        </section>

        {/* MANAGEMENT SECTIONS */}
        {sections.map((section) => (
          <section className="seller-management-section" key={section.title}>
            <div className="seller-section-heading">
              <div>
                <h2>{section.title}</h2>
                <p>{section.description}</p>
              </div>
            </div>

            <div className="seller-management-grid">
              {section.items.map((item) => (
                <article
                  className="seller-management-card"
                  key={item.title}
                >
                  <div className="seller-management-icon">
                    {item.icon}
                  </div>

                  <h3>{item.title}</h3>
                  <p>{item.description}</p>

                  <button onClick={() => goTo(item.page)}>
                    {item.action} <span>→</span>
                  </button>
                </article>
              ))}
            </div>
          </section>
        ))}

        {/* FOOTER */}
        <footer className="seller-footer">
          <strong>Sale<span>Buy</span></strong>
          <p>Your marketplace. Your business. Your growth.</p>
        </footer>

      </main>
    </div>
  );
}

export default SellerDashboard;
