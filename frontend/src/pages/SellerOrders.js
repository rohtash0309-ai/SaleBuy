
import { useEffect, useState } from "react";
import "./SellerOrders.css";

const API = "https://salebuy-z53f.onrender.com";

function SellerOrders() {
  const [orders, setOrders] = useState([]);
  const [orderItems, setOrderItems] = useState({});
  const [selectedStatuses, setSelectedStatuses] = useState({});
  const [pickupCodes, setPickupCodes] = useState({});
  const [pickupOtps, setPickupOtps] = useState({});
  const [loadingPickupOtp, setLoadingPickupOtp] = useState({});
  const [updatingOrders, setUpdatingOrders] = useState({});
  const [verifyingOrders, setVerifyingOrders] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );

  const sellerId = user ? user.id : null;
  const token = localStorage.getItem("salebuyToken");

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  // LOAD SELLER ORDERS
  useEffect(() => {
    const loadSellerOrders = async () => {
      if (!sellerId || !token) {
        setMessage("Please login as a seller.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `${API}/api/orders/seller/${sellerId}`,
          { headers: authHeaders }
        );

        if (!response.ok) {
          throw new Error("Unable to load seller orders.");
        }

        const data = await response.json();
        setOrders(data);

        const initialStatuses = {};

        data.forEach((order) => {
          initialStatuses[order.id] = order.status || "PLACED";
        });

        setSelectedStatuses(initialStatuses);

        const itemsByOrder = {};

        await Promise.all(
          data.map(async (order) => {
            const itemResponse = await fetch(
              `${API}/api/order-items/order/${order.id}`,
              { headers: authHeaders }
            );

            itemsByOrder[order.id] = itemResponse.ok
              ? await itemResponse.json()
              : [];
          })
        );

        setOrderItems(itemsByOrder);
      } catch (error) {
        console.error(error);
        setMessage(error.message || "Unable to load orders.");
      } finally {
        setLoading(false);
      }
    };

    loadSellerOrders();
  }, [sellerId, token]);

  // SELLER-ALLOWED STATUSES
  const getStatuses = () => [
    "PLACED",
    "CONFIRMED",
    "PREPARING",
    "READY_FOR_PICKUP",
    "CANCELLED",
  ];

  // SELECT STATUS
  const handleStatusChange = (orderId, status) => {
    setSelectedStatuses((previous) => ({
      ...previous,
      [orderId]: status,
    }));
  };

  // UPDATE ORDER STATUS
  const updateOrderStatus = async (orderId) => {
    const newStatus = selectedStatuses[orderId];

    if (!newStatus) {
      alert("Please select a status.");
      return;
    }

    setUpdatingOrders((previous) => ({
      ...previous,
      [orderId]: true,
    }));

    try {
      const response = await fetch(
        `${API}/api/orders/${orderId}/status?status=${encodeURIComponent(newStatus)}`,
        {
          method: "PUT",
          headers: authHeaders,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update order status."
        );
      }

      setOrders((previous) =>
        previous.map((order) =>
          order.id === orderId ? data : order
        )
      );

      setSelectedStatuses((previous) => ({
        ...previous,
        [orderId]: data.status,
      }));

      alert(`Order #${orderId} updated to ${data.status}.`);
    } catch (error) {
      alert(error.message);
    } finally {
      setUpdatingOrders((previous) => ({
        ...previous,
        [orderId]: false,
      }));
    }
  };

  // GET PICKUP OTP FOR SELLER
  const showPickupOtp = async (orderId) => {
    setLoadingPickupOtp((previous) => ({
      ...previous,
      [orderId]: true,
    }));

    setPickupOtps((previous) => ({
      ...previous,
      [orderId]: "",
    }));

    try {
      const response = await fetch(
        `${API}/api/deliveries/seller/${orderId}/pickup-otp`,
        {
          method: "GET",
          headers: authHeaders,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.error ||
          "Pickup OTP is not available yet. Ask a delivery partner to accept this order."
        );
      }

      if (!data.pickupOtp) {
        throw new Error("Pickup OTP was not returned by the server.");
      }

      setPickupOtps((previous) => ({
        ...previous,
        [orderId]: String(data.pickupOtp),
      }));
    } catch (error) {
      alert(error.message);
    } finally {
      setLoadingPickupOtp((previous) => ({
        ...previous,
        [orderId]: false,
      }));
    }
  };

  // VERIFY CUSTOMER PICKUP CODE
  const verifyPickup = async (orderId) => {
    const pickupCode = pickupCodes[orderId]?.trim();

    if (!pickupCode) {
      alert("Enter the customer's pickup code.");
      return;
    }

    setVerifyingOrders((previous) => ({
      ...previous,
      [orderId]: true,
    }));

    try {
      const response = await fetch(
        `${API}/api/orders/${orderId}/verify-pickup`,
        {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({ pickupCode }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Pickup verification failed."
        );
      }

      setOrders((previous) =>
        previous.map((order) =>
          order.id === orderId ? data : order
        )
      );

      setPickupCodes((previous) => ({
        ...previous,
        [orderId]: "",
      }));

      alert(`Pickup verified! Order #${orderId} completed.`);
    } catch (error) {
      alert(error.message);
    } finally {
      setVerifyingOrders((previous) => ({
        ...previous,
        [orderId]: false,
      }));
    }
  };

  return (
    <div className="seller-orders-page">
      <div className="seller-orders-container">

        {/* HEADER */}
        <div className="seller-orders-header">
          <div>
            <h1>Seller Orders</h1>
            <p>
              Manage pickup and delivery orders for your shop.
            </p>
          </div>

          <button
            className="seller-orders-back"
            onClick={() => {
              window.location.href = "/?page=seller";
            }}
          >
            ← Dashboard
          </button>
        </div>

        {/* LOADING */}
        {loading ? (
          <div className="seller-orders-message">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="seller-orders-message">
            {message || "No orders found."}
          </div>
        ) : (
          <div className="seller-orders-list">

            {orders.map((order) => {
              const status = (
                order.status || "PLACED"
              ).toUpperCase();

              const isPickup =
                order.fulfillmentType === "PICKUP";

              const isReadyForPickup =
                status === "READY_FOR_PICKUP";

              const isCompleted =
                status === "COMPLETED";

              const isDelivered =
                status === "DELIVERED";

              const isCancelled =
                status === "CANCELLED";

              const isOutForDelivery =
                status === "OUT_FOR_DELIVERY";

              const isFinal =
                isCompleted || isDelivered || isCancelled;

              return (
                <div
                  className="seller-order-card"
                  key={order.id}
                >

                  {/* ORDER HEADER */}
                  <div className="seller-order-top">
                    <div>
                      <h2>Order #{order.id}</h2>

                      <p>
                        {new Date(
                          order.orderDate
                        ).toLocaleString()}
                      </p>
                    </div>

                    <span
                      className={`order-status status-${status.toLowerCase()}`}
                    >
                      {status.replaceAll("_", " ")}
                    </span>
                  </div>

                  {/* ORDER DETAILS */}
                  <div className="seller-order-bottom">
                    <div>
                      <span>Order Total</span>

                      <strong>
                        ₹
                        {Number(
                          order.totalAmount
                        ).toFixed(2)}
                      </strong>
                    </div>

                    <div>
                      <span>Fulfillment Method</span>

                      <strong>
                        {isPickup
                          ? "Shop Pickup"
                          : "Home Delivery"}
                      </strong>
                    </div>
                  </div>

                  {/* PRODUCTS */}
                  <div className="seller-order-items">
                    <h3>Ordered Products</h3>

                    {!orderItems[order.id] ? (
                      <p>Loading products...</p>
                    ) : orderItems[order.id].length === 0 ? (
                      <p>No product details available.</p>
                    ) : (
                      orderItems[order.id].map((item) => (
                        <div
                          className="seller-order-item"
                          key={item.id}
                        >
                          <h4>
                            {item.product?.productName || "Product"}
                          </h4>

                          <p>Quantity: {item.quantity}</p>

                          <p>
                            Price per item: ₹{item.price}
                          </p>

                          <p>
                            Subtotal: ₹
                            {(
                              item.price * item.quantity
                            ).toFixed(2)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* STATUS UPDATE */}
                  {!isFinal && !isOutForDelivery && (
                    <div className="seller-order-status-control">
                      <label htmlFor={`status-${order.id}`}>
                        Update Order Status
                      </label>

                      <select
                        id={`status-${order.id}`}
                        value={
                          selectedStatuses[order.id] || status
                        }
                        onChange={(event) =>
                          handleStatusChange(
                            order.id,
                            event.target.value
                          )
                        }
                        disabled={Boolean(
                          updatingOrders[order.id]
                        )}
                      >
                        {getStatuses(order).map((item) => (
                          <option
                            key={item}
                            value={item}
                          >
                            {item.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        className="seller-order-update-btn"
                        onClick={() =>
                          updateOrderStatus(order.id)
                        }
                        disabled={Boolean(
                          updatingOrders[order.id]
                        )}
                      >
                        {updatingOrders[order.id]
                          ? "Updating..."
                          : "Update Status"}
                      </button>
                    </div>
                  )}

                  {/* DELIVERY PARTNER PICKUP OTP */}
                  {!isPickup && isReadyForPickup && (
                    <div className="pickup-verification">
                      <h3>Ready for Delivery Partner</h3>

                      <p>
                        Your product is packed and ready.
                        A delivery partner can now accept this order.
                      </p>

                      <button
                        type="button"
                        className="pickup-verify-btn"
                        onClick={() => showPickupOtp(order.id)}
                        disabled={Boolean(
                          loadingPickupOtp[order.id]
                        )}
                      >
                        {loadingPickupOtp[order.id]
                          ? "Loading OTP..."
                          : pickupOtps[order.id]
                            ? "Refresh Pickup OTP"
                            : "Show Pickup OTP"}
                      </button>

                      {pickupOtps[order.id] && (
                        <div className="seller-pickup-otp">
                          <p>Share this code with the delivery partner:</p>
                          <strong>{pickupOtps[order.id]}</strong>
                          <p>
                            Keep this OTP private. Share it only when
                            the delivery partner arrives to collect the order.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* CUSTOMER SHOP PICKUP CODE */}
                  {isPickup && isReadyForPickup && (
                    <div className="pickup-verification">
                      <h3>Verify Customer Pickup</h3>

                      <p>
                        Ask the customer to show their
                        six-digit pickup code.
                      </p>

                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="Enter 6-digit pickup code"
                        value={pickupCodes[order.id] || ""}
                        onChange={(event) =>
                          setPickupCodes((previous) => ({
                            ...previous,
                            [order.id]:
                              event.target.value.replace(/\D/g, ""),
                          }))
                        }
                        disabled={Boolean(
                          verifyingOrders[order.id]
                        )}
                      />

                      <button
                        type="button"
                        className="pickup-verify-btn"
                        onClick={() =>
                          verifyPickup(order.id)
                        }
                        disabled={Boolean(
                          verifyingOrders[order.id]
                        )}
                      >
                        {verifyingOrders[order.id]
                          ? "Verifying..."
                          : "Verify Pickup Code"}
                      </button>
                    </div>
                  )}

                  {/* DELIVERY PARTNER HAS PICKED UP */}
                  {!isPickup && isOutForDelivery && (
                    <p className="pickup-completed-message">
                      The delivery partner has picked up this order.
                      Delivery is in progress.
                    </p>
                  )}

                  {/* COMPLETED */}
                  {isCompleted && (
                    <p className="pickup-completed-message">
                      ✓ Order completed successfully.
                    </p>
                  )}

                  {isDelivered && (
                    <p className="pickup-completed-message">
                      ✓ Order delivered successfully.
                    </p>
                  )}

                  {/* CANCELLED */}
                  {isCancelled && (
                    <p className="pickup-cancelled-message">
                      This order has been cancelled.
                    </p>
                  )}

                </div>
              );
            })}

          </div>
        )}
      </div>
    </div>
  );
}

export default SellerOrders;
