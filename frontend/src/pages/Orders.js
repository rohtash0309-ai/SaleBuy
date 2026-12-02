
import { useEffect, useState } from "react";
import "./Orders.css";

const API = "https://salebuy-z53f.onrender.com";

const fallbackImage = "/product-placeholder.svg";

function Orders() {
  const [orders, setOrders] = useState([]);
  const [orderItems, setOrderItems] = useState({});
  const [deliveryOtps, setDeliveryOtps] = useState({});
  const [loadingDeliveryOtp, setLoadingDeliveryOtp] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [expandedOrder, setExpandedOrder] = useState(null);
  const [trackingOrder, setTrackingOrder] = useState(null);

  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );

  const userId = user?.id;
  const token = localStorage.getItem("salebuyToken");

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  // LOAD ORDERS AND THEIR PRODUCTS
  useEffect(() => {
    const loadOrders = async () => {
      if (!userId || !token) {
        setMessage("Please login first.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `${API}/api/orders/user/${userId}`,
          { headers }
        );

        if (!response.ok) {
          throw new Error("Unable to load your orders.");
        }

        const data = await response.json();
        setOrders(data);

        const itemsByOrder = {};

        await Promise.all(
          data.map(async (order) => {
            try {
              const itemResponse = await fetch(
                `${API}/api/order-items/order/${order.id}`,
                { headers }
              );

              itemsByOrder[order.id] = itemResponse.ok
                ? await itemResponse.json()
                : [];
            } catch (error) {
              console.error("Order items error:", error);
              itemsByOrder[order.id] = [];
            }
          })
        );

        setOrderItems(itemsByOrder);
        setMessage("");
      } catch (error) {
        console.error("Orders loading failed:", error);
        setMessage(error.message);
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [userId, token]);

  // PRODUCT IMAGE
  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return fallbackImage;

    if (
      imageUrl.startsWith("http://") ||
      imageUrl.startsWith("https://") ||
      imageUrl.startsWith("data:")
    ) {
      return imageUrl;
    }

    return `${API}/${imageUrl.replace(/^\/+/, "")}`;
  };

  // DELIVERY OTP
  const showDeliveryOtp = async (orderId) => {
    setLoadingDeliveryOtp((previous) => ({
      ...previous,
      [orderId]: true,
    }));

    setDeliveryOtps((previous) => ({
      ...previous,
      [orderId]: "",
    }));

    try {
      const response = await fetch(
        `${API}/api/deliveries/customer/${orderId}/delivery-otp`,
        {
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.error ||
          "Delivery OTP is not available yet."
        );
      }

      if (!data.deliveryOtp) {
        throw new Error("Delivery OTP was not returned.");
      }

      setDeliveryOtps((previous) => ({
        ...previous,
        [orderId]: String(data.deliveryOtp),
      }));
    } catch (error) {
      alert(error.message);
    } finally {
      setLoadingDeliveryOtp((previous) => ({
        ...previous,
        [orderId]: false,
      }));
    }
  };

  // DOWNLOAD INVOICE
  const downloadInvoice = (order) => {
    const items = orderItems[order.id] || [];
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to download your invoice.");
      return;
    }

    const productRows = items.map((item) => `
      <tr>
        <td>${item.product?.productName || "Product"}</td>
        <td>${item.quantity}</td>
        <td>Rs. ${Number(item.price || 0).toFixed(2)}</td>
        <td>Rs. ${(Number(item.price || 0) * Number(item.quantity || 0)).toFixed(2)}</td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>SaleBuy Invoice ${order.id}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 35px;
            color: #26324d;
          }
          h1 { color: #41458f; }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 25px;
          }
          th, td {
            border: 1px solid #ddd;
            padding: 12px;
            text-align: left;
          }
          th { background: #eef0f8; }
          .total {
            margin-top: 25px;
            text-align: right;
            font-size: 20px;
            font-weight: bold;
          }
        </style>
      </head>
      <body>
        <h1>SaleBuy</h1>
        <h2>Invoice #${order.id}</h2>
        <p>Date: ${order.orderDate ? new Date(order.orderDate).toLocaleString() : "Not available"}</p>
        <p>Status: ${order.status}</p>
        <p>Customer: ${user?.name || "Customer"}</p>
        <p>Email: ${user?.email || "Not available"}</p>

        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Quantity</th>
              <th>Price</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>${productRows}</tbody>
        </table>

        <p class="total">
          Total: Rs. ${Number(order.totalAmount || 0).toFixed(2)}
        </p>

        <p>Thank you for shopping with SaleBuy!</p>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  };

  // TRACKING STEPS
  const getTrackingSteps = (order) => {
    if (order.fulfillmentType === "PICKUP") {
      return [
        "PLACED",
        "CONFIRMED",
        "PREPARING",
        "READY_FOR_PICKUP",
        "COMPLETED",
      ];
    }

    return [
      "PLACED",
      "CONFIRMED",
      "PREPARING",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
    ];
  };

  const getStatusIndex = (order) => {
    const status = (order.status || "PLACED").toUpperCase();

    if (status === "CANCELLED") return -1;

    return getTrackingSteps(order).indexOf(status);
  };

  // SEARCH AND FILTER
  const filteredOrders = orders.filter((order) => {
    const search = searchTerm.trim().toLowerCase();

    const matchesSearch =
      !search ||
      String(order.id).includes(search) ||
      (orderItems[order.id] || []).some((item) =>
        (item.product?.productName || "")
          .toLowerCase()
          .includes(search)
      );

    const matchesStatus =
      statusFilter === "ALL" ||
      (order.status || "").toUpperCase() === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("ALL");
  };

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const toggleDetails = (orderId) => {
    setExpandedOrder((previous) =>
      previous === orderId ? null : orderId
    );
  };

  const toggleTracking = (orderId) => {
    setTrackingOrder((previous) =>
      previous === orderId ? null : orderId
    );
  };

  return (
    <div className="orders-page">
      <div className="orders-container">

        {/* PAGE HEADER */}
        <div className="orders-heading">
          <div>
            <h1>My Orders</h1>
            <p>Manage and track your SaleBuy purchases.</p>
          </div>

          <div className="orders-total-count">
            {orders.length} Orders
          </div>
        </div>

        {/* SEARCH */}
        {!loading && userId && token && (
          <div className="orders-toolbar">
            <input
              type="search"
              placeholder="Search order ID or product..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Orders</option>
              <option value="PLACED">Placed</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="PREPARING">Preparing</option>
              <option value="READY_FOR_PICKUP">Ready for Pickup</option>
              <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
              <option value="DELIVERED">Delivered</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <span>{filteredOrders.length} found</span>

            {(searchTerm || statusFilter !== "ALL") && (
              <button
                className="clear-order-filters"
                onClick={resetFilters}
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* LOGIN */}
        {!userId || !token ? (
          <div className="orders-empty">
            <span>🔐</span>
            <h3>Please login first</h3>
            <p>Login to see your orders.</p>
          </div>
        ) : loading ? (
          <div className="orders-empty">
            <span>📦</span>
            <h3>Loading orders...</h3>
          </div>
        ) : orders.length === 0 ? (
          <div className="orders-empty">
            <span>🛍️</span>
            <h3>No orders yet</h3>
            <p>Your purchases will appear here after checkout.</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="orders-empty">
            <span>🔎</span>
            <h3>No matching orders</h3>
            <p>Try another search or status.</p>
            <button
              className="clear-order-filters"
              onClick={resetFilters}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="orders-list">

            {filteredOrders.map((order) => {
              const status = (order.status || "PLACED").toUpperCase();
              const items = orderItems[order.id] || [];
              const isCancelled = status === "CANCELLED";
              const isDelivery = order.fulfillmentType === "DELIVERY";
              const isOutForDelivery = status === "OUT_FOR_DELIVERY";
              const isDelivered = status === "DELIVERED";

              const trackingSteps = getTrackingSteps(order);
              const statusIndex = getStatusIndex(order);

              const detailsOpen = expandedOrder === order.id;
              const trackingOpen = trackingOrder === order.id;

              return (
                <article className="order-history-card" key={order.id}>

                  {/* ORDER TOP BAR */}
                  <div className="order-history-top">
                    <div>
                      <h2>Order #{order.id}</h2>
                      <p>
                        Ordered on{" "}
                        {order.orderDate
                          ? new Date(order.orderDate).toLocaleString()
                          : "Date unavailable"}
                      </p>
                    </div>

                    <span className={`order-status status-${status.toLowerCase()}`}>
                      {status.replaceAll("_", " ")}
                    </span>
                  </div>

                  {/* ORDER BODY */}
                  <div className="order-history-body">

                    {/* PRODUCTS LEFT */}
                    <div className="order-history-products">

                      {items.length === 0 ? (
                        <p className="order-loading-products">
                          {Object.prototype.hasOwnProperty.call(orderItems, order.id)
                            ? "No product details available."
                            : "Loading products..."}
                        </p>
                      ) : (
                        items.map((item) => (
                          <div className="order-history-product" key={item.id}>

                            <img
                              src={getImageUrl(item.product?.imageUrl)}
                              alt={item.product?.productName || "Product"}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = fallbackImage;
                              }}
                            />

                            <div className="order-history-product-info">
                              <h3>
                                {item.product?.productName || "Product"}
                              </h3>

                              <p>Quantity: {item.quantity}</p>

                              <p>
                                Price: {formatPrice(item.price)}
                              </p>

                              <strong>
                                Subtotal:{" "}
                                {formatPrice(
                                  Number(item.price || 0) *
                                  Number(item.quantity || 0)
                                )}
                              </strong>
                            </div>

                          </div>
                        ))
                      )}

                    </div>

                    {/* ACTIONS RIGHT */}
                    <div className="order-history-actions">

                      <div className="order-history-total">
                        <small>Order Total</small>
                        <strong>{formatPrice(order.totalAmount)}</strong>
                      </div>

                      <button
  type="button"
  className="order-action-primary"
  onClick={() => {
    window.location.href =
      `/?page=track-delivery&orderId=${order.id}`;
  }}
>
  Track Order
</button>

                      <button
                        type="button"
                        className="order-action-secondary"
                        onClick={() => toggleDetails(order.id)}
                      >
                        {detailsOpen ? "Hide Details" : "View Order Details"}
                      </button>

                      <button
                        type="button"
                        className="order-action-text"
                        onClick={() => downloadInvoice(order)}
                        disabled={!Object.prototype.hasOwnProperty.call(
                          orderItems,
                          order.id
                        )}
                      >
                        Download Invoice
                      </button>

                    </div>
                  </div>

                  {/* TRACKING EXPANSION */}
                  {trackingOpen && (
                    <div className="order-expanded-section">
                      <h3>Order Tracking</h3>

                      {isCancelled ? (
                        <p className="cancelled-message">
                          This order has been cancelled.
                        </p>
                      ) : (
                        <div className="tracking-progress">
                          {trackingSteps.map((step, index) => (
                            <div className="tracking-step" key={step}>
                              <div className={`tracking-circle ${
                                index <= statusIndex ? "completed" : ""
                              }`}>
                                {index <= statusIndex ? "✓" : index + 1}
                              </div>

                              <p className={
                                index <= statusIndex ? "tracking-active" : ""
                              }>
                                {step.replaceAll("_", " ")}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {isDelivery && isOutForDelivery && (
                        <div className="customer-delivery-otp">
                          <h3>Your Delivery OTP</h3>
                          <p>
                            Share this OTP with the delivery partner
                            when your order arrives.
                          </p>

                          <button
                            type="button"
                            className="show-delivery-otp-btn"
                            onClick={() => showDeliveryOtp(order.id)}
                            disabled={Boolean(loadingDeliveryOtp[order.id])}
                          >
                            {loadingDeliveryOtp[order.id]
                              ? "Loading OTP..."
                              : deliveryOtps[order.id]
                                ? "Refresh OTP"
                                : "Show Delivery OTP"}
                          </button>

                          {deliveryOtps[order.id] && (
                            <div className="customer-delivery-otp-code">
                              <p>Your delivery code:</p>
                              <strong>{deliveryOtps[order.id]}</strong>
                              <p>Keep this code private until delivery.</p>
                            </div>
                          )}
                        </div>
                      )}

                      {isDelivery && isDelivered && (
                        <p className="delivery-completed-message">
                          ✓ Your order has been delivered successfully.
                        </p>
                      )}
                    </div>
                  )}

                  {/* ORDER DETAILS EXPANSION */}
                  {detailsOpen && (
                    <div className="order-expanded-section">
                      <div className="order-details-grid">

                        <div className="payment-details">
                          <h3>Payment Details</h3>
                          <p>
                            Payment Method:{" "}
                            <strong>
                              {order.paymentMethod === "COD"
                                ? "Cash on Delivery"
                                : order.paymentMethod === "CASHFREE"
                                  ? "Cashfree Online Payment"
                                  : "Not available"}
                            </strong>
                          </p>
                          <p>
                            Payment Status:{" "}
                            <strong>
                              {order.paymentStatus || "Not available"}
                            </strong>
                          </p>
                        </div>

                        <div className="order-fulfillment">
                          <h3>Fulfillment Details</h3>
                          <p>
                            Method:{" "}
                            <strong>
                              {order.fulfillmentType || "Not specified"}
                            </strong>
                          </p>

                          {isDelivery && (
                            <p>
                              Delivery Address:{" "}
                              {order.deliveryAddress || "Not available"}
                            </p>
                          )}

                          {order.fulfillmentType === "PICKUP" && (
                            <>
                              <p>
                                Pickup Time:{" "}
                                {order.pickupTime
                                  ? new Date(order.pickupTime).toLocaleString()
                                  : "Not specified"}
                              </p>

                              <p>Your Pickup Code:</p>
                              <strong className="pickup-code">
                                {order.pickupCode || "Not available"}
                              </strong>

                              <p>
                                Show this code to the seller when collecting
                                your order.
                              </p>
                            </>
                          )}
                        </div>

                      </div>
                    </div>
                  )}

                </article>
              );
            })}

          </div>
        )}

        {message && !loading && (
          <p className="orders-message">{message}</p>
        )}

      </div>
    </div>
  );
}

export default Orders;
