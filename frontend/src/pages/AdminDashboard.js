
import { useEffect, useState } from "react";
import "./AdminDashboard.css";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

const API = "https://salebuy-z53f.onrender.com";

function AdminDashboard() {
  const [user, setUser] = useState(null);

  const [totalUsers, setTotalUsers] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);

  // ANALYTICS
const [monthlySales, setMonthlySales] = useState([]);
const [yearlyRevenue, setYearlyRevenue] = useState(0);
const [bestMonth, setBestMonth] = useState("N/A");
const [deliveredOrders, setDeliveredOrders] = useState(0);

const [orderStatusCounts, setOrderStatusCounts] = useState({
  PLACED: 0,
  CONFIRMED: 0,
  SHIPPED: 0,
  DELIVERED: 0,
  CANCELLED: 0
});

// ORDER COMPLETION ANALYTICS
const [totalAnalyticsOrders, setTotalAnalyticsOrders] = useState(0);
const [pendingOrders, setPendingOrders] = useState(0);
const [completionRate, setCompletionRate] = useState(0);
const [cancellationRate, setCancellationRate] = useState(0);


const [analyticsYear, setAnalyticsYear] = useState(
  new Date().getFullYear()
);
const [loadingAnalytics, setLoadingAnalytics] = useState(false);

// SELLER MANAGEMENT
const [sellers, setSellers] = useState([]);
const [sellerSearch, setSellerSearch] = useState("");
const [loadingSellers, setLoadingSellers] = useState(false);

// SHOP MANAGEMENT
const [shops, setShops] = useState([]);
const [shopSearch, setShopSearch] = useState("");
const [loadingShops, setLoadingShops] = useState(false);
const [shopError, setShopError] = useState("");


const [analyticsError, setAnalyticsError] = useState("");

  // USER MANAGEMENT
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState("");

  // PRODUCT MONITORING
  const [products, setProducts] = useState([]);
  const [productSearch, setProductSearch] = useState("");
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productError, setProductError] = useState("");
  const [featuredOrderDrafts, setFeaturedOrderDrafts] = useState({});

  // ORDER MANAGEMENT
  const [orders, setOrders] = useState([]);
  const [orderSearch, setOrderSearch] = useState("");
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderItems, setOrderItems] = useState([]);
  const [loadingOrderItems, setLoadingOrderItems] = useState(false);
  const [orderDetailsError, setOrderDetailsError] = useState("");

  
  // COUPON MANAGEMENT
  const [coupons, setCoupons] = useState([]);
  const [couponSearch, setCouponSearch] = useState("");
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [couponError, setCouponError] = useState("");

  const [couponForm, setCouponForm] = useState({
    code: "",
    discountType: "PERCENTAGE",
    discountValue: "",
    minimumOrderAmount: "",
    expiryDate: "",
    active: true
  });

  const token = localStorage.getItem("salebuyToken");

  // FETCH DASHBOARD DATA
  useEffect(() => {
    const savedUser = JSON.parse(
      localStorage.getItem("salebuyUser") || "null"
    );

    setUser(savedUser);

    if (savedUser && savedUser.role === "ADMIN") {
      fetch(`${API}/api/users/count`)
        .then(response => response.json())
        .then(data => setTotalUsers(data.totalUsers))
        .catch(error => console.error("Users error:", error));

      fetch(`${API}/api/products/count`)
        .then(response => response.json())
        .then(data => setTotalProducts(data.totalProducts))
        .catch(error => console.error("Products error:", error));

      fetch(`${API}/api/orders/count`)
        .then(response => response.json())
        .then(data => setTotalOrders(data.totalOrders))
        .catch(error => console.error("Orders error:", error));

      fetch(`${API}/api/orders/revenue`)
        .then(response => response.json())
        .then(data => setTotalRevenue(data.totalRevenue))
        .catch(error => console.error("Revenue error:", error));

    
fetchUsers();
fetchProducts();
fetchOrders();
fetchCoupons();
fetchSellers();
fetchShops();






fetchMonthlySales(new Date().getFullYear());
    }
  }, []);

  // FETCH USERS
  const fetchUsers = async () => {
    const savedToken = localStorage.getItem("salebuyToken");

    if (!savedToken) {
      setError("Admin token not found. Please log in again.");
      return;
    }

    try {
      setLoadingUsers(true);
      setError("");

      const response = await fetch(`${API}/api/admin/users`, {
        headers: {
          Authorization: `Bearer ${savedToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Could not load users. Status: ${response.status}`);
      }

      const data = await response.json();
      setUsers(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoadingUsers(false);
    }
  };

  // FETCH PRODUCTS
  const fetchProducts = async () => {
    const savedToken = localStorage.getItem("salebuyToken");

    if (!savedToken) {
      setProductError("Admin token not found. Please log in again.");
      return;
    }

    try {
      setLoadingProducts(true);
      setProductError("");

      const response = await fetch(`${API}/api/admin/products`, {
        headers: {
          Authorization: `Bearer ${savedToken}`
        }
      });

      if (!response.ok) {
        throw new Error(
          `Could not load products. Status: ${response.status}`
        );
      }

      const data = await response.json();
      setProducts(data);
    } catch (error) {
      setProductError(error.message);
    } finally {
      setLoadingProducts(false);
    }
  };

  // FETCH ALL ORDERS
  const fetchOrders = async () => {
    const savedToken = localStorage.getItem("salebuyToken");

    if (!savedToken) {
      setOrderError("Admin token not found. Please log in again.");
      return;
    }

    try {
      setLoadingOrders(true);
      setOrderError("");

      const response = await fetch(`${API}/api/admin/orders`, {
        headers: {
          Authorization: `Bearer ${savedToken}`
        }
      });

      if (!response.ok) {
        throw new Error(
          `Could not load orders. Status: ${response.status}`
        );
      }

      const data = await response.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      setOrderError(error.message);
    } finally {
      setLoadingOrders(false);
    }
  };


  
  // FETCH COUPONS
  const fetchCoupons = async () => {
    try {
      setLoadingCoupons(true);
      setCouponError("");

      const response = await fetch(`${API}/api/admin/coupons`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
        }
      });

      if (!response.ok) {
        throw new Error("Could not load coupons.");
      }

      const data = await response.json();
      setCoupons(data);

    } catch (error) {
      setCouponError(error.message);
    } finally {
      setLoadingCoupons(false);
    }
  };


  
// FETCH MONTHLY SALES
const fetchMonthlySales = async (year) => {
  try {
    setLoadingAnalytics(true);
    setAnalyticsError("");

    const response = await fetch(
      `${API}/api/admin/analytics/monthly-sales?year=${year}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
        }
      }
    );

    if (!response.ok) {
      throw new Error("Could not load monthly sales.");
    }

    const data = await response.json();

    setMonthlySales(data.monthlySales || []);

    setYearlyRevenue(data.yearlyRevenue || 0);
setBestMonth(data.bestMonth || "N/A");
setDeliveredOrders(data.deliveredOrders || 0);

setOrderStatusCounts(data.orderStatusCounts || {
  PLACED: 0,
  CONFIRMED: 0,
  SHIPPED: 0,
  DELIVERED: 0,
  CANCELLED: 0
});
// ORDER COMPLETION ANALYTICS
setTotalAnalyticsOrders(data.totalOrders || 0);
setPendingOrders(data.pendingOrders || 0);
setCompletionRate(data.completionRate || 0);
setCancellationRate(data.cancellationRate || 0);

  } catch (error) {
    setAnalyticsError(error.message);
  } finally {
    setLoadingAnalytics(false);
  }
};

// FETCH ALL SELLERS
const fetchSellers = async () => {
  try {
    setLoadingSellers(true);

    const response = await fetch(
      `${API}/api/admin/sellers`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
        }
      }
    );

    if (!response.ok) {
      throw new Error("Could not load sellers.");
    }

    const data = await response.json();
    setSellers(data);

  } catch (error) {
    console.error("Seller loading error:", error);
  } finally {
    setLoadingSellers(false);
  }
};
// FETCH ALL SHOPS
const fetchShops = async () => {
  try {
    setLoadingShops(true);
    setShopError("");

    const response = await fetch(`${API}/api/admin/shops`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
      }
    });

    if (!response.ok) {
      throw new Error(`Could not load shops. Status: ${response.status}`);
    }

    const data = await response.json();
    setShops(Array.isArray(data) ? data : []);

  } catch (error) {
    setShopError(error.message);
  } finally {
    setLoadingShops(false);
  }
};  
// HANDLE SHOP STATUS CHANGE
const handleShopStatusChange = async (shopId, active) => {
  try {
    const response = await fetch(`${API}/api/admin/shops/${shopId}/status`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
      },
      body: JSON.stringify({ active })
    });

    if (!response.ok) {
      throw new Error("Failed to update shop status");
    }

    alert(`Shop ${active ? "activated" : "deactivated"} successfully!`);
    fetchShops();

  } catch (error) {
    alert(error.message);
  }
};

// UPDATE SELLER STATUS
const handleSellerStatusChange = async (sellerId, active) => {
  const action = active ? "activate" : "deactivate";

  if (!window.confirm(`Are you sure you want to ${action} this seller?`)) {
    return;
  }

  try {
    const response = await fetch(
      `${API}/api/admin/sellers/${sellerId}/status`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
        },
        body: JSON.stringify({ active })
      }
    );

    if (!response.ok) {
      throw new Error("Could not update seller status.");
    }

    await fetchSellers();
    alert("Seller status updated successfully!");

  } catch (error) {
    alert(error.message);
  }
};




  // VIEW ORDER DETAILS
  const handleViewOrder = async order => {
    if (selectedOrder?.id === order.id) {
      setSelectedOrder(null);
      setOrderItems([]);
      return;
    }

    setSelectedOrder(order);
    setOrderItems([]);
    setOrderDetailsError("");

    try {
      setLoadingOrderItems(true);

      const response = await fetch(
        `${API}/api/order-items/order/${order.id}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Could not load order items.");
      }

      const data = await response.json();
      setOrderItems(Array.isArray(data) ? data : []);
    } catch (error) {
      setOrderDetailsError(error.message);
    } finally {
      setLoadingOrderItems(false);
    }
  };


const handleAdminStatusChange = async (orderId, newStatus) => {
  const confirmed = window.confirm(
    `Change order #${orderId} status to ${newStatus}?`
  );

  if (!confirmed) return;

  try {
    const response = await fetch(
      `${API}/api/admin/orders/${orderId}/status`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
        },
        body: JSON.stringify({ status: newStatus })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not update order status");
    }

    setOrders(previousOrders =>
      previousOrders.map(order =>
        order.id === orderId ? data : order
      )
    );

    setSelectedOrder(previous =>
      previous?.id === orderId ? data : previous
    );

    alert("Order status updated successfully!");

  } catch (error) {
    alert(error.message);
  }
};

  

  // SEARCH USERS
  const filteredUsers = users.filter(item => {
    const searchText = search.toLowerCase();

    return (
      item.name?.toLowerCase().includes(searchText) ||
      item.email?.toLowerCase().includes(searchText) ||
      item.phone?.toLowerCase().includes(searchText)
    );
  });

  // SEARCH PRODUCTS
  const filteredProducts = products.filter(item => {
    const searchText = productSearch.toLowerCase();

    return (
      item.productName?.toLowerCase().includes(searchText) ||
      item.category?.toLowerCase().includes(searchText) ||
      item.shop?.shopName?.toLowerCase().includes(searchText) ||
      item.shop?.seller?.name?.toLowerCase().includes(searchText)
    );
  });

  // SEARCH ORDERS
  const filteredOrders = orders.filter(order => {
    const searchText = orderSearch.toLowerCase();

    return (
      String(order.id).includes(searchText) ||
      order.user?.name?.toLowerCase().includes(searchText) ||
      order.user?.email?.toLowerCase().includes(searchText) ||
      order.status?.toLowerCase().includes(searchText)
    );
  });

  
// SEARCH COUPONS
const filteredCoupons = coupons.filter(coupon =>
  coupon.code?.toLowerCase().includes(couponSearch.toLowerCase())
);


  // FORMAT DATE
  const formatDate = date => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "N/A";

    return parsedDate.toLocaleDateString("en-IN");
  };

  // UPDATE USER ROLE
  const handleRoleChange = async (userId, newRole) => {
    try {
      const response = await fetch(
        `${API}/api/admin/users/${userId}/role`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ role: newRole })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update user role");
      }

      setUsers(previousUsers =>
        previousUsers.map(item =>
          item.id === userId ? data : item
        )
      );

      alert("User role updated successfully!");
    } catch (error) {
      alert(error.message);
    }
  };

  // DELETE USER
  const handleDeleteUser = async userId => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this user?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API}/api/admin/users/${userId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Could not delete user. Check related records.");
      }

      setUsers(previousUsers =>
        previousUsers.filter(item => item.id !== userId)
      );

      setTotalUsers(previous => Math.max(0, previous - 1));

      alert("User deleted successfully!");
    } catch (error) {
      alert(error.message);
    }
  };

  // HIDE OR RESTORE PRODUCT
  const handleProductAvailability = async (productId, available) => {
    const action = available ? "restore" : "hide";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this product?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API}/api/admin/products/${productId}/availability`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ available })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Could not ${action} product`);
      }

      setProducts(previousProducts =>
        previousProducts.map(item =>
          item.id === productId ? data : item
        )
      );

      alert(`Product ${action === "hide" ? "hidden" : "restored"} successfully!`);
    } catch (error) {
      alert(error.message);
    }
  };


  // FEATURE OR REMOVE A PRODUCT FROM HOMEPAGE
  const handleFeaturedStatus = async (productId, featured) => {
    if (featured) {
      const product = products.find(item => item.id === productId);

      if (!product?.available) {
        alert("Unavailable products cannot be featured.");
        return;
      }
    }

    try {
      const response = await fetch(
        `${API}/api/admin/products/${productId}/featured`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
          },
          body: JSON.stringify({ featured })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update featured status.");
      }

      setProducts(previous =>
        previous.map(item =>
          item.id === productId ? data : item
        )
      );

      alert(featured
        ? "Product added to Featured Products!"
        : "Product removed from Featured Products!"
      );

    } catch (error) {
      alert(error.message);
    }
  };

  // UPDATE FEATURED PRODUCT DISPLAY ORDER
  const handleFeaturedOrder = async (productId) => {
    const order = Number(featuredOrderDrafts[productId]);

    if (
      !Number.isInteger(order) ||
      order < 0
    ) {
      alert("Please enter a valid order number (0 or greater).");
      return;
    }

    try {
      const response = await fetch(
        `${API}/api/admin/products/${productId}/featured-order`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
          },
          body: JSON.stringify({ featuredOrder: order })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update display order.");
      }

      setProducts(previous =>
        previous.map(item =>
          item.id === productId ? data : item
        )
      );

      alert("Featured product display order updated!");

    } catch (error) {
      alert(error.message);
    }
  };



  
  // CREATE COUPON
  const handleCreateCoupon = async event => {
    event.preventDefault();

    try {
      const response = await fetch(`${API}/api/admin/coupons/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
        },
        body: JSON.stringify({
          ...couponForm,
          code: couponForm.code.trim().toUpperCase(),
          discountValue: Number(couponForm.discountValue),
          minimumOrderAmount: Number(couponForm.minimumOrderAmount),
          expiryDate: `${couponForm.expiryDate}T23:59:59`
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not create coupon.");
      }

      alert("Coupon created successfully!");

      setCouponForm({
        code: "",
        discountType: "PERCENTAGE",
        discountValue: "",
        minimumOrderAmount: "",
        expiryDate: "",
        active: true
      });

      fetchCoupons();

    } catch (error) {
      alert(error.message);
    }
  };

  // ACTIVATE / DEACTIVATE COUPON
  const handleCouponStatus = async (id, active) => {
    try {
      const response = await fetch(
        `${API}/api/admin/coupons/${id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
          },
          body: JSON.stringify({ active })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update coupon.");
      }

      setCoupons(previous =>
        previous.map(coupon =>
          coupon.id === id ? data : coupon
        )
      );

      alert("Coupon status updated!");

    } catch (error) {
      alert(error.message);
    }
  };

  // DELETE COUPON
  const handleDeleteCoupon = async id => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this coupon?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API}/api/admin/coupons/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("salebuyToken")}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete coupon.");
      }

      setCoupons(previous =>
        previous.filter(coupon => coupon.id !== id)
      );

      alert("Coupon deleted successfully!");

    } catch (error) {
      alert(error.message);
    }
  };



  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("salebuyUser");
    localStorage.removeItem("salebuyToken");
    window.location.href = "/?page=login";
  };

  if (!user || user.role !== "ADMIN") {
    return <h2 className="admin-access-denied">Access Denied</h2>;
  }

  return (
    <div className="admin-page">

      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <h2>SaleBuy</h2>
        <p className="admin-sidebar-subtitle">ADMIN PANEL</p>

        <nav>
          <a href="/?page=admin" className="active">Dashboard</a>
          <a href="#users">Users</a>
          <a href="#products">Products</a>
          <a href="#orders">Orders</a>
          <a href="#coupons">Coupons</a>
          <a href="#shops">Shop Management</a>
          <a href="#featured-products">Featured Products</a>
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-main">

        <header className="admin-header">
          <div>
            <h1>Admin Dashboard</h1>
            <p>Welcome back, {user.name}</p>
          </div>

          <span className="admin-role-badge">ADMIN</span>
        </header>

        <section className="admin-welcome">
          <h2>Welcome to SaleBuy Admin Panel</h2>
          <p>Manage your marketplace from one place.</p>
        </section>

        {/* STATISTICS */}
        <section className="admin-stats">

          <div className="admin-card">
            <h3>Total Users</h3>
            <p>{totalUsers}</p>
          </div>

          <div className="admin-card">
            <h3>Total Products</h3>
            <p>{totalProducts}</p>
          </div>

          <div className="admin-card">
            <h3>Total Orders</h3>
            <p>{totalOrders}</p>
          </div>

          <div className="admin-card">
            <h3>Total Revenue</h3>
            <p>₹{totalRevenue.toLocaleString("en-IN")}</p>
          </div>

        </section>

        {/* USER MANAGEMENT */}
        <section className="admin-users-section" id="users">

          <div className="admin-section-header">
            <div>
              <h2>User Management</h2>
              <p>View and manage registered SaleBuy users.</p>
            </div>

            <button
              className="admin-refresh-btn"
              onClick={fetchUsers}
              disabled={loadingUsers}
            >
              {loadingUsers ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          <div className="admin-search-box">
            <input
              type="text"
              placeholder="Search by name, email or phone..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          {error && <p className="admin-error">{error}</p>}

          {loadingUsers ? (
            <p className="admin-loading">Loading users...</p>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-users-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map(item => (
                      <tr key={item.id}>
                        <td>#{item.id}</td>
                        <td>{item.name}</td>
                        <td>{item.email}</td>
                        <td>{item.phone || "N/A"}</td>

                        <td>
                          <select
                            className="admin-role-select"
                            value={item.role}
                            disabled={item.id === user.id}
                            onChange={event =>
                              handleRoleChange(item.id, event.target.value)
                            }
                          >
                            <option value="CUSTOMER">CUSTOMER</option>
                            <option value="SELLER">SELLER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>

                        <td>
                          <button
                            className="admin-delete-btn"
                            disabled={item.id === user.id}
                            onClick={() => handleDeleteUser(item.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="admin-empty">
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <p className="admin-user-count">
            Showing {filteredUsers.length} of {users.length} users
          </p>

        </section>

        {/* PRODUCT MONITORING */}
        <section className="admin-users-section" id="products">

          <div className="admin-section-header">
            <div>
              <h2>Product Monitoring</h2>
              <p>Monitor products listed by all SaleBuy sellers.</p>
            </div>

            <button
              className="admin-refresh-btn"
              onClick={fetchProducts}
              disabled={loadingProducts}
            >
              {loadingProducts ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          <div className="admin-search-box">
            <input
              type="text"
              placeholder="Search by product, category, shop or seller..."
              value={productSearch}
              onChange={event => setProductSearch(event.target.value)}
            />
          </div>

          {productError && (
            <p className="admin-error">{productError}</p>
          )}

          {loadingProducts ? (
            <p className="admin-loading">Loading products...</p>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-users-table admin-products-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Shop</th>
                    <th>Seller</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map(item => (
                      <tr key={item.id}>
                        <td>#{item.id}</td>

                        <td>
                          <div className="admin-product-info">
                            {item.imageUrl ? (
                              <img
                                src={
                                  item.imageUrl.startsWith("http")
                                    ? item.imageUrl
                                    : `${API}${item.imageUrl}`
                                }
                                alt={item.productName}
                                className="admin-product-image"
                                onError={event => {
                                  event.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <div className="admin-product-placeholder">
                                No image
                              </div>
                            )}

                            <div>
                              <strong>{item.productName}</strong>
                              <small>{item.category || "Uncategorized"}</small>
                            </div>
                          </div>
                        </td>

                        <td>₹{Number(item.price).toLocaleString("en-IN")}</td>
                        <td>{item.stock}</td>
                        <td>{item.shop?.shopName || "No shop"}</td>

                        <td>
                          {item.shop?.seller?.name || "Unknown"}
                          <small className="admin-seller-email">
                            {item.shop?.seller?.email || ""}
                          </small>
                        </td>

                        <td>
                          <span
                            className={
                              item.available
                                ? "admin-product-status available"
                                : "admin-product-status hidden"
                            }
                          >
                            {item.available ? "Available" : "Hidden"}
                          </span>
                        </td>

                        <td>
                          <button
                            className={
                              item.available
                                ? "admin-hide-btn"
                                : "admin-restore-btn"
                            }
                            onClick={() =>
                              handleProductAvailability(
                                item.id,
                                !item.available
                              )
                            }
                          >
                            {item.available ? "Hide" : "Restore"}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="admin-empty">
                        No products found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <p className="admin-user-count">
            Showing {filteredProducts.length} of {products.length} products
          </p>

        </section>


        {/* FEATURED PRODUCTS MANAGEMENT */}
        <section className="admin-users-section" id="featured-products">

          <div className="admin-section-header">
            <div>
              <h2>Featured Products Management</h2>
              <p>
                Select products to display in the SaleBuy homepage
                and manage their display order.
              </p>
            </div>

            <button
              className="admin-refresh-btn"
              onClick={fetchProducts}
              disabled={loadingProducts}
            >
              {loadingProducts ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          <div className="admin-table-wrapper">
            <table className="admin-users-table">

              <thead>
                <tr>
                  <th>Product</th>
                  <th>Shop</th>
                  <th>Availability</th>
                  <th>Featured Status</th>
                  <th>Display Order</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {products.length > 0 ? (
                  products.map(item => (
                    <tr key={item.id}>

                      <td>
                        <strong>{item.productName}</strong>
                        <small>Product #{item.id}</small>
                      </td>

                      <td>{item.shop?.shopName || "No shop"}</td>

                      <td>
                        {item.available ? "Available" : "Hidden"}
                      </td>

                      <td>
                        {item.featured ? "⭐ Featured" : "Not Featured"}
                      </td>

                      <td>
                        {item.featured ? (
                          <input
                            type="number"
                            min="0"
                            value={
                              featuredOrderDrafts[item.id] ??
                              item.featuredOrder ??
                              0
                            }
                            onChange={event =>
                              setFeaturedOrderDrafts(previous => ({
                                ...previous,
                                [item.id]: event.target.value
                              }))
                            }
                            style={{ width: "75px" }}
                          />
                        ) : (
                          "—"
                        )}
                      </td>

                      <td>
                        <button
                          className={
                            item.featured
                              ? "admin-restore-btn"
                              : "admin-hide-btn"
                          }
                          disabled={!item.available && !item.featured}
                          onClick={() =>
                            handleFeaturedStatus(item.id, !item.featured)
                          }
                        >
                          {item.featured
                            ? "Remove Featured"
                            : "Make Featured"}
                        </button>

                        {item.featured && (
                          <button
                            className="admin-view-order-btn"
                            onClick={() => handleFeaturedOrder(item.id)}
                          >
                            Save Order
                          </button>
                        )}
                      </td>

                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="admin-empty">
                      No products available.
                    </td>
                  </tr>
                )}
              </tbody>

            </table>
          </div>

          <p className="admin-user-count">
            Total Featured Products:{" "}
            {products.filter(item => item.featured).length}
          </p>

        </section>


        {/* ORDER MANAGEMENT */}
        <section className="admin-users-section" id="orders">

          <div className="admin-section-header">
            <div>
              <h2>Order Management</h2>
              <p>View and monitor all customer orders.</p>
            </div>

            <button
              className="admin-refresh-btn"
              onClick={fetchOrders}
              disabled={loadingOrders}
            >
              {loadingOrders ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          <div className="admin-search-box">
            <input
              type="text"
              placeholder="Search by order ID, customer, email or status..."
              value={orderSearch}
              onChange={event => setOrderSearch(event.target.value)}
            />
          </div>

          {orderError && <p className="admin-error">{orderError}</p>}

          {loadingOrders ? (
            <p className="admin-loading">Loading orders...</p>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-users-table admin-orders-table">
               
<thead>
  <tr>
    <th>Order ID</th>
    <th>Customer</th>
    <th>Email</th>
    <th>Amount</th>
    <th>Date</th>
    <th>Status</th>
    <th>Update Status</th>
    <th>Details</th>
  </tr>
</thead>

<tbody>
  {filteredOrders.length > 0 ? (
    filteredOrders.map(order => (
      <tr key={order.id}>
        <td>#{order.id}</td>
        <td>{order.user?.name || "Unknown"}</td>
        <td>{order.user?.email || "N/A"}</td>

        <td>
          ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
        </td>

        <td>{formatDate(order.orderDate)}</td>

        <td>
          <span className={`admin-order-status ${String(order.status || "").toLowerCase()}`}>
            {order.status}
          </span>
        </td>

        <td>
<select
  className="admin-order-select"
  value={order.status || "PLACED"}
  onChange={event =>
    handleAdminStatusChange(order.id, event.target.value)
  }
>
  <option value="PLACED">PLACED</option>
  <option value="CONFIRMED">CONFIRMED</option>
  <option value="PREPARING">PREPARING</option>
  <option value="READY_FOR_PICKUP">READY_FOR_PICKUP</option>
  <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
  <option value="SHIPPED">SHIPPED</option>
  <option value="DELIVERED">DELIVERED</option>
  <option value="CANCELLED">CANCELLED</option>
</select>
        </td>

        <td>
          <button
            className="admin-view-order-btn"
            onClick={() => handleViewOrder(order)}
          >
            {selectedOrder?.id === order.id ? "Close" : "View Details"}
          </button>
        </td>
      </tr>
    ))
  ) : (
    <tr>
      <td colSpan="8" className="admin-empty">
        No orders found.
      </td>
    </tr>
  )}
</tbody>

              </table>
            </div>
          )}

          <p className="admin-user-count">
            Showing {filteredOrders.length} of {orders.length} orders
          </p>

          {/* SELECTED ORDER DETAILS */}
          {selectedOrder && (
            <div className="admin-order-details">

              <h3>Order Details - #{selectedOrder.id}</h3>

              <p>
                <strong>Customer:</strong>{" "}
                {selectedOrder.user?.name || "Unknown"}
              </p>

              <p>
                <strong>Email:</strong>{" "}
                {selectedOrder.user?.email || "N/A"}
              </p>

              <p>
                <strong>Total Amount:</strong>{" "}
                ₹{Number(selectedOrder.totalAmount || 0).toLocaleString("en-IN")}
              </p>

              <p>
                <strong>Status:</strong> {selectedOrder.status}
              </p>

              <h4>Purchased Products</h4>

              {loadingOrderItems ? (
                <p className="admin-loading">Loading order items...</p>
              ) : orderDetailsError ? (
                <p className="admin-error">{orderDetailsError}</p>
              ) : orderItems.length > 0 ? (
                <div className="admin-table-wrapper">
                  <table className="admin-users-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Price</th>
                      </tr>
                    </thead>

                    <tbody>
                      {orderItems.map((item, index) => (
                        <tr key={item.id || index}>
                          <td>
                            {item.product?.productName ||
                              item.productName ||
                              "Product"}
                          </td>
                          <td>{item.quantity ?? "N/A"}</td>
                          <td>
                            ₹{Number(
                              item.price ?? item.product?.price ?? 0
                            ).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>No order items found.</p>
              )}

              <button
                className="admin-refresh-btn"
                onClick={() => {
                  setSelectedOrder(null);
                  setOrderItems([]);
                  setOrderDetailsError("");
                }}
              >
                Close Details
              </button>

            </div>
          )}

        </section>

        
{/* COUPON MANAGEMENT */}
<section className="admin-users-section" id="coupons">

  <div className="admin-section-header">
    <div>
      <h2>Coupon Management</h2>
      <p>Create and manage SaleBuy discount coupons.</p>
    </div>

    <button
      className="admin-refresh-btn"
      onClick={fetchCoupons}
      disabled={loadingCoupons}
    >
      {loadingCoupons ? "Loading..." : "↻ Refresh"}
    </button>
  </div>

  {/* CREATE COUPON FORM */}
  <form className="admin-coupon-form" onSubmit={handleCreateCoupon}>

    <h3>Create New Coupon</h3>

    <input
      type="text"
      placeholder="Coupon Code (e.g. SAVE20)"
      value={couponForm.code}
      required
      onChange={event =>
        setCouponForm({
          ...couponForm,
          code: event.target.value.toUpperCase()
        })
      }
    />

    <select
      value={couponForm.discountType}
      onChange={event =>
        setCouponForm({
          ...couponForm,
          discountType: event.target.value
        })
      }
    >
      <option value="PERCENTAGE">Percentage Discount</option>
      <option value="FIXED">Fixed Discount</option>
    </select>

    <input
      type="number"
      placeholder="Discount Value"
      min="0.01"
      required
      value={couponForm.discountValue}
      onChange={event =>
        setCouponForm({
          ...couponForm,
          discountValue: event.target.value
        })
      }
    />

    <input
      type="number"
      placeholder="Minimum Order Amount"
      min="0"
      required
      value={couponForm.minimumOrderAmount}
      onChange={event =>
        setCouponForm({
          ...couponForm,
          minimumOrderAmount: event.target.value
        })
      }
    />

    <label>Expiry Date</label>

    <input
      type="date"
      required
      min={new Date().toISOString().split("T")[0]}
      value={couponForm.expiryDate}
      onChange={event =>
        setCouponForm({
          ...couponForm,
          expiryDate: event.target.value
        })
      }
    />

    <button type="submit" className="admin-create-coupon-btn">
      + Create Coupon
    </button>

  </form>

  {/* SEARCH COUPONS */}
  <input
    type="text"
    placeholder="Search coupon code..."
    value={couponSearch}
    onChange={event => setCouponSearch(event.target.value)}
  />

  {couponError && <p className="admin-error">{couponError}</p>}

  {/* COUPON TABLE */}
  {loadingCoupons ? (
    <p className="admin-loading">Loading coupons...</p>
  ) : (
    <div className="admin-table-wrapper">

      <table className="admin-users-table admin-coupon-table">

        <thead>
          <tr>
            <th>ID</th>
            <th>Code</th>
            <th>Discount</th>
            <th>Minimum Amount</th>
            <th>Expiry</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {filteredCoupons.length > 0 ? (
            filteredCoupons.map(coupon => (
              <tr key={coupon.id}>
                <td>#{coupon.id}</td>

                <td><strong>{coupon.code}</strong></td>

                <td>
                  {coupon.discountType === "PERCENTAGE"
                    ? `${coupon.discountValue}%`
                    : `₹${coupon.discountValue}`}
                </td>

                <td>₹{coupon.minimumOrderAmount}</td>

                <td>
                  {coupon.expiryDate
                    ? new Date(coupon.expiryDate).toLocaleDateString("en-IN")
                    : "N/A"}
                </td>

                <td>
                  <span className={
                    coupon.active
                      ? "admin-product-status available"
                      : "admin-product-status hidden"
                  }>
                    {coupon.active ? "Active" : "Inactive"}
                  </span>
                </td>

                <td>
                  <button
                    className="admin-view-order-btn"
                    onClick={() =>
                      handleCouponStatus(coupon.id, !coupon.active)
                    }
                  >
                    {coupon.active ? "Deactivate" : "Activate"}
                  </button>

                  <button
                    className="admin-delete-btn"
                    onClick={() => handleDeleteCoupon(coupon.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="7" className="admin-empty">
                No coupons found.
              </td>
            </tr>
          )}
        </tbody>

      </table>
    </div>
  )}

  <p className="admin-user-count">
    Showing {filteredCoupons.length} of {coupons.length} coupons
  </p>

</section>



{/* MONTHLY SALES ANALYTICS */}
<section className="admin-users-section" id="analytics">

  {/* ANALYTICS SUMMARY CARDS */}
<div className="admin-analytics-summary">

  <div className="admin-analytics-card">
    <h3>Yearly Revenue</h3>
    <h2>
      ₹{Number(yearlyRevenue).toLocaleString("en-IN")}
    </h2>
    <p>Total delivered sales</p>
  </div>

  <div className="admin-analytics-card">
    <h3>Best Performing Month</h3>
    <h2>{bestMonth}</h2>
    <p>Highest monthly revenue</p>
  </div>

  <div className="admin-analytics-card">
    <h3>Delivered Orders</h3>
    <h2>{deliveredOrders}</h2>
    <p>Successfully delivered</p>
  </div>

</div>
  <div className="admin-section-header">
    <div>
      <h2>Monthly Sales Analytics</h2>
      <p>Revenue from successfully delivered orders.</p>
    </div>

    <select

    
      value={analyticsYear}
      onChange={(event) => {
        const year = Number(event.target.value);
        setAnalyticsYear(year);
        fetchMonthlySales(year);
      }}
      className="admin-order-select"
    >
      {Array.from({ length: 5 }, (_, index) => {
        const year = new Date().getFullYear() - index;
        return (
          <option key={year} value={year}>
            {year}
          </option>
        );
      })}
    </select>
  </div>

  {analyticsError && (
    <p className="admin-error">{analyticsError}</p>
  )}

  {loadingAnalytics ? (
    <p className="admin-loading">Loading sales analytics...</p>
  ) : (
    <div className="admin-chart-container">
      <ResponsiveContainer width="100%" height={350}>
        <BarChart data={monthlySales}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="month" stroke="#94a3b8" />
          <YAxis
            stroke="#94a3b8"
            tickFormatter={(value) =>
              `₹${Number(value).toLocaleString("en-IN")}`
            }
          />
          <Tooltip
            formatter={(value) =>
              `₹${Number(value).toLocaleString("en-IN")}`
            }
            contentStyle={{
              background: "#1e293b",
              border: "1px solid #334155",
              borderRadius: "8px",
              color: "#ffffff"
            }}
          />
          <Legend />
          <Bar
            dataKey="revenue"
            name="Monthly Revenue"
            fill="#3b82f6"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )}
</section>

{/* SELLER MANAGEMENT */}
<section className="admin-users-section" id="sellers">

  <div className="admin-section-header">
    <div>
      <h2>Seller Management</h2>
      <p>Monitor and manage registered sellers.</p>
    </div>
  </div>

  <input
    type="text"
    placeholder="Search seller by name or email..."
    value={sellerSearch}
    onChange={(e) => setSellerSearch(e.target.value)}
    className="admin-search-input"
  />

  {loadingSellers ? (
    <p className="admin-loading">Loading sellers...</p>
  ) : (
    <div className="admin-table-container">
      <table className="admin-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {sellers
            .filter((seller) =>
              `${seller.name} ${seller.email}`
                .toLowerCase()
                .includes(sellerSearch.toLowerCase())
            )
            .map((seller) => (
              <tr key={seller.id}>
                <td>{seller.id}</td>
                <td>{seller.name}</td>
                <td>{seller.email}</td>
                <td>{seller.phone || "N/A"}</td>

                <td>
                  <span className={seller.active
                    ? "admin-status-active"
                    : "admin-status-inactive"
                  }>
                    {seller.active ? "Active" : "Inactive"}
                  </span>
                </td>

                <td>
                  <button
                    className="admin-action-btn"
                    onClick={() =>
                      handleSellerStatusChange(
                        seller.id,
                        !seller.active
                      )
                    }
                  >
                    {seller.active ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}

          {sellers.filter((seller) =>
            `${seller.name} ${seller.email}`
              .toLowerCase()
              .includes(sellerSearch.toLowerCase())
          ).length === 0 && (
            <tr>
              <td colSpan="6">No sellers found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )}

</section>


{/* SHOP MANAGEMENT */}
<section className="admin-users-section" id="shops">

  <div className="admin-section-header">
    <div>
      <h2>Shop Management</h2>
      <p>Monitor and manage registered shops.</p>
    </div>
  </div>

  <input
    type="text"
    placeholder="Search shop by name, ID or category..."
    value={shopSearch}
    onChange={(e) => setShopSearch(e.target.value)}
    className="admin-search-input"
  />

  {shopError && (
    <p className="admin-error">{shopError}</p>
  )}

  {loadingShops ? (
    <p className="admin-loading">Loading shops...</p>
  ) : (
    <div className="admin-table-container">
      <table className="admin-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Shop Name</th>
            <th>Shop ID</th>
            <th>Category</th>
            <th>Location</th>
            <th>Seller</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {shops
            .filter((shop) =>
              `${shop.shopName || ""} ${shop.shopId || ""} ${shop.category || ""}`
                .toLowerCase()
                .includes(shopSearch.toLowerCase())
            )
            .map((shop) => (
              <tr key={shop.id}>
                <td>{shop.id}</td>
                <td>{shop.shopName || "N/A"}</td>
                <td>{shop.shopId || "N/A"}</td>
                <td>{shop.category || "N/A"}</td>
                <td>
                  {[shop.address, shop.city]
                    .filter(Boolean)
                    .join(", ") || "N/A"}
                </td>
                <td>{shop.seller?.name || "N/A"}</td>

                <td>
                  <span className={
                    shop.active
                      ? "admin-status-active"
                      : "admin-status-inactive"
                  }>
                    {shop.active ? "Active" : "Inactive"}
                  </span>
                </td>

                <td>
                  <button
                    className="admin-action-btn"
                    onClick={() =>
                      handleShopStatusChange(
                        shop.id,
                        !shop.active
                      )
                    }
                  >
                    {shop.active ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}

          {shops.filter((shop) =>
            `${shop.shopName || ""} ${shop.shopId || ""} ${shop.category || ""}`
              .toLowerCase()
              .includes(shopSearch.toLowerCase())
          ).length === 0 && (
            <tr>
              <td colSpan="8">No shops found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )}

</section>


{/* ORDER STATUS ANALYTICS */}
<section className="admin-users-section" id="order-analytics">

  {/* ORDER COMPLETION SUMMARY */}
<div className="admin-analytics-summary">

  <div className="admin-analytics-card">
    <h3>Total Orders</h3>
    <h2>{totalAnalyticsOrders}</h2>
    <p>Orders in selected year</p>
  </div>

  <div className="admin-analytics-card">
    <h3>Pending Orders</h3>
    <h2>{pendingOrders}</h2>
    <p>Placed, confirmed and shipped</p>
  </div>

  <div className="admin-analytics-card">
    <h3>Completion Rate</h3>
    <h2>{completionRate.toFixed(2)}%</h2>
    <p>Successfully delivered orders</p>
  </div>

  <div className="admin-analytics-card">
    <h3>Cancellation Rate</h3>
    <h2>{cancellationRate.toFixed(2)}%</h2>
    <p>Cancelled orders</p>
  </div>

</div>

  <div className="admin-section-header">
    <div>
      <h2>Order Status Analytics</h2>
      <p>Distribution of orders by current status.</p>
    </div>
  </div>

  <div className="admin-chart-container">
    <ResponsiveContainer width="100%" height={350}>
      <BarChart
        data={Object.entries(orderStatusCounts).map(([status, count]) => ({
          status,
          count
        }))}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
        <XAxis dataKey="status" stroke="#94a3b8" />
        <YAxis allowDecimals={false} stroke="#94a3b8" />
        <Tooltip
          contentStyle={{
            background: "#1e293b",
            border: "1px solid #334155",
            borderRadius: "8px",
            color: "#ffffff"
          }}
        />
        <Legend />
        <Bar
          dataKey="count"
          name="Total Orders"
          fill="#8b5cf6"
          radius={[6, 6, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  </div>
</section>


      </main>
    </div>
  );
}

export default AdminDashboard;
