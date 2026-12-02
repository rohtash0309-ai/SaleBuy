
import { useCallback, useEffect, useMemo, useState } from "react";
import "./Cart.css";

const API = "https://salebuy-z53f.onrender.com";

const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem("salebuyUser") || "null");
  } catch {
    return null;
  }
};

const getProductImage = (imageUrl) => {
  if (!imageUrl) return "/product-placeholder.svg";
  if (
    imageUrl.startsWith("http://") ||
    imageUrl.startsWith("https://") ||
    imageUrl.startsWith("data:")
  ) {
    return imageUrl;
  }
  return `${API}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
};

const formatPrice = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

function Cart() {
  const user = getCurrentUser();
  const userId = user?.id;

  const [cartItems, setCartItems] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const [orderSuccess, setOrderSuccess] = useState(false);
  const [createdOrders, setCreatedOrders] = useState([]);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("CASHFREE");
  const [paymentMessage, setPaymentMessage] = useState("");

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  const [shopOptions, setShopOptions] = useState({});

  const groupedShops = useMemo(() => {
    const groups = {};

    cartItems.forEach((item) => {
      const shop = item.product?.shop;
      if (!shop?.id) return;

      if (!groups[shop.id]) {
        groups[shop.id] = { shop, items: [] };
      }

      groups[shop.id].items.push(item);
    });

    return Object.values(groups);
  }, [cartItems]);

  const loadCart = useCallback(async () => {
    if (!userId) {
      setMessage("Please login to view your shopping cart.");
      setCartItems([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API}/api/cart/${userId}`);

      if (!response.ok) {
        throw new Error("Cart loading failed.");
      }

      const data = await response.json();
      setCartItems(Array.isArray(data) ? data : []);
      setMessage("");
    } catch (error) {
      console.error("Cart loading failed:", error);
      setMessage("Unable to load your cart. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  useEffect(() => {
    setShopOptions((previous) => {
      const updated = {};

      groupedShops.forEach(({ shop }) => {
        updated[shop.id] = previous[shop.id] || {
          fulfillmentType: "PICKUP",
          deliveryAddress: "",
          pickupTime: ""
        };
      });

      return updated;
    });
  }, [groupedShops]);

  const updateShopOption = (shopId, field, value) => {
    setShopOptions((previous) => ({
      ...previous,
      [shopId]: {
        ...previous[shopId],
        [field]: value
      }
    }));
  };

  const refreshCart = async () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponMessage("");
    await loadCart();
  };

  const updateQuantity = async (cartId, quantity) => {
    if (quantity < 1) return;

    try {
      const response = await fetch(
        `${API}/api/cart/update/${cartId}?quantity=${quantity}`,
        { method: "PUT" }
      );

      if (!response.ok) {
        alert("Quantity update failed. Please check available stock.");
        return;
      }

      await refreshCart();
    } catch (error) {
      console.error("Quantity update failed:", error);
      alert("Server connection failed.");
    }
  };

  const removeItem = async (cartId) => {
    try {
      const response = await fetch(`${API}/api/cart/remove/${cartId}`, {
        method: "DELETE"
      });

      if (response.ok) {
        await refreshCart();
      } else {
        alert("Unable to remove product.");
      }
    } catch (error) {
      console.error("Remove item failed:", error);
      alert("Server connection failed.");
    }
  };

  const applyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponMessage("Please enter a coupon code.");
      return;
    }

    setIsApplyingCoupon(true);
    setCouponMessage("");

    try {
      const response = await fetch(
        `${API}/api/coupons/validate?userId=${userId}&code=${encodeURIComponent(
          couponCode.trim()
        )}`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invalid coupon code.");
      }

      setAppliedCoupon(data);
      setCouponCode(data.couponCode);
      setCouponMessage(data.message || "Coupon applied successfully.");
    } catch (error) {
      setAppliedCoupon(null);
      setCouponMessage(error.message || "Unable to apply coupon.");
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponMessage("Coupon removed.");
  };

  const validateShopOptions = () => {
    for (const { shop } of groupedShops) {
      const option = shopOptions[shop.id];

      if (!option) {
        alert(`Please select a collection method for ${shop.shopName}.`);
        return false;
      }

      if (option.fulfillmentType === "DELIVERY") {
        if (!option.deliveryAddress.trim()) {
          alert(`Please enter a delivery address for ${shop.shopName}.`);
          return false;
        }
      }

      if (option.fulfillmentType === "PICKUP") {
        if (!option.pickupTime) {
          alert(`Please select a pickup time for ${shop.shopName}.`);
          return false;
        }

        if (new Date(option.pickupTime) <= new Date()) {
          alert("Pickup time must be in the future.");
          return false;
        }
      }
    }

    return true;
  };

  const showOrderSuccess = async (orders) => {
    setCreatedOrders(Array.isArray(orders) ? orders : []);
    setOrderSuccess(true);
    setAppliedCoupon(null);
    setPaymentMessage("");
    await loadCart();
  };

  const verifyPayment = async (paymentId, token) => {
    const response = await fetch(
      `${API}/api/payments/verify/${paymentId}/${userId}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Payment verification failed.");
    }

    return data;
  };

  const handleCheckout = async () => {
    if (!userId || isCheckingOut || cartItems.length === 0) return;

    const token = localStorage.getItem("salebuyToken");

    if (!token) {
      alert("Your login session is missing. Please login again.");
      return;
    }

    if (groupedShops.length === 0) {
      alert("Your cart contains products without valid shop information.");
      return;
    }

    if (!validateShopOptions()) return;

    setIsCheckingOut(true);
    setPaymentMessage("");

    try {
      const requestBody = {
        couponCode: appliedCoupon?.couponCode || null,
        paymentMethod,
        shopOptions: groupedShops.map(({ shop }) => {
          const option = shopOptions[shop.id];

          return {
            shopId: shop.id,
            fulfillmentType: option.fulfillmentType,
            deliveryAddress:
              option.fulfillmentType === "DELIVERY"
                ? option.deliveryAddress.trim()
                : null,
            pickupTime:
              option.fulfillmentType === "PICKUP"
                ? option.pickupTime
                : null
          };
        })
      };

      const response = await fetch(`${API}/api/payments/create/${userId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to create checkout.");
      }

      if (paymentMethod === "COD") {
        await showOrderSuccess(data.orders || []);
        return;
      }

      if (paymentMethod === "CASHFREE") {
        if (!data.paymentSessionId || !data.paymentId) {
          throw new Error("Cashfree payment session was not received.");
        }

        if (typeof window.Cashfree !== "function") {
          throw new Error("Cashfree SDK not loaded. Please refresh the page.");
        }

        const cashfree = window.Cashfree({ mode: "sandbox" });

        const checkoutResult = await cashfree.checkout({
          paymentSessionId: data.paymentSessionId,
          redirectTarget: "_modal"
        });

        if (checkoutResult?.redirect) {
          setPaymentMessage(
            "Cashfree redirected the payment. Return to SaleBuy to check the payment status."
          );
          return;
        }

        const verification = await verifyPayment(data.paymentId, token);

        if (verification.status === "SUCCESS") {
          await showOrderSuccess(verification.orders || []);
        } else {
          setPaymentMessage(
            verification.message ||
              "Payment is still pending. Please check again."
          );
        }
      }
    } catch (error) {
      console.error("Checkout failed:", error);
      setPaymentMessage(error.message || "Checkout failed.");
      alert(error.message || "Server connection failed.");
    } finally {
      setIsCheckingOut(false);
    }
  };

  const grandTotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.product?.price || 0) * Number(item.quantity || 0),
    0
  );

  const discountAmount = appliedCoupon
    ? Number(appliedCoupon.discountAmount || 0)
    : 0;

  const finalTotal = appliedCoupon
    ? Number(appliedCoupon.finalAmount || 0)
    : grandTotal;

  const continueShopping = () => {
    window.location.href = "/?page=home";
  };

  // ORDER CONFIRMATION
  if (orderSuccess) {
    return (
      <div className="cart-page">
        <div className="order-success-card">
          <div className="success-icon">✓</div>
          <span className="cart-eyebrow">SALEBUY ORDER CONFIRMATION</span>
          <h1>Orders Placed Successfully!</h1>

          <p className="success-message">
            Thank you for shopping with SaleBuy. Your shop-wise orders have
            been created.
          </p>

          <p className="success-payment">
            Payment Method:{" "}
            {createdOrders.length > 0 &&
            createdOrders[0].paymentStatus === "PENDING"
              ? "Cash on Delivery"
              : paymentMethod === "COD"
                ? "Cash on Delivery"
                : "Cashfree Online Payment"}
          </p>

          <div className="created-orders-list">
            {createdOrders.map((order) => (
              <div className="created-order-item" key={order.id}>
                <h3>Order #{order.id}</h3>
                <p>Shop: {order.shop?.shopName || "SaleBuy Shop"}</p>
                <p>Fulfillment: {order.fulfillmentType}</p>
                <p>Status: {order.status}</p>

                {order.fulfillmentType === "PICKUP" && (
                  <>
                    <p className="pickup-code-label">Your Pickup Code</p>
                    <h2 className="pickup-code">{order.pickupCode}</h2>
                    <p>
                      Pickup Time:{" "}
                      {order.pickupTime
                        ? new Date(order.pickupTime).toLocaleString()
                        : "Not specified"}
                    </p>
                  </>
                )}

                {order.fulfillmentType === "DELIVERY" && (
                  <p>Delivery Address: {order.deliveryAddress}</p>
                )}

                <strong>Total: {formatPrice(order.totalAmount)}</strong>
              </div>
            ))}
          </div>

          <p className="success-note">
            You can track each shop's order independently in your My Orders
            section.
          </p>

          <div className="success-buttons">
            <button
              className="view-orders-button"
              onClick={() => {
                window.location.href = "/?page=orders";
              }}
            >
              View My Orders
            </button>

            <button
              className="continue-shopping-button"
              onClick={continueShopping}
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="cart-shell">
        <div className="cart-top-heading">
          <div>
            <span className="cart-eyebrow">SALEBUY SHOPPING</span>
            <h1>My Shopping Cart</h1>
            <p>Review your items and place your order.</p>
          </div>

          {!loading && cartItems.length > 0 && (
            <div className="cart-count-pill">
              <span>{cartItems.reduce((sum, item) => sum + item.quantity, 0)}</span>
              {cartItems.reduce((sum, item) => sum + item.quantity, 0) === 1
                ? "Item in Cart"
                : "Items in Cart"}
            </div>
          )}
        </div>

        {!userId ? (
          <div className="cart-empty-card">
            <div className="empty-cart-icon">
              <span>🛒</span>
            </div>
            <h2>Please login to view your cart</h2>
            <p>Sign in to see your saved products and continue shopping.</p>
            <button
              className="cart-primary-button"
              onClick={() => {
                window.location.href = "/?page=login";
              }}
            >
              Login to SaleBuy <span>→</span>
            </button>
          </div>
        ) : loading ? (
          <div className="cart-loading-card">
            <div className="cart-spinner" />
            <h2>Loading your cart...</h2>
            <p>Getting your selected products ready.</p>
          </div>
        ) : message && cartItems.length === 0 ? (
          <div className="cart-empty-card">
            <div className="empty-cart-icon">
              <span>!</span>
            </div>
            <h2>We couldn't load your cart</h2>
            <p>{message}</p>
            <button className="cart-primary-button" onClick={loadCart}>
              Try Again <span>↻</span>
            </button>
          </div>
        ) : cartItems.length === 0 ? (
          <div className="empty-cart-layout">
            <section className="cart-empty-card">
              <div className="empty-cart-illustration" aria-hidden="true">
                <div className="empty-cart-circle">
                  <span className="empty-cart-bag">🛍️</span>
                  <span className="empty-cart-basket">🛒</span>
                </div>
                <span className="empty-spark spark-one">✦</span>
                <span className="empty-spark spark-two">✧</span>
              </div>

              <span className="cart-eyebrow">YOUR NEXT FIND IS WAITING</span>
              <h2>Your Cart is Empty!</h2>
              <p>
                Looks like you haven't added anything to your cart yet.
                Explore SaleBuy and find something you love.
              </p>

              <div className="empty-cart-benefits">
                <div>
                  <span>🏪</span>
                  <strong>Trusted Shops</strong>
                </div>
                <div>
                  <span>🛡️</span>
                  <strong>Secure Payments</strong>
                </div>
                <div>
                  <span>🚚</span>
                  <strong>Flexible Delivery</strong>
                </div>
              </div>

              <button
                className="cart-primary-button empty-shop-button"
                onClick={continueShopping}
              >
                Continue Shopping <span>→</span>
              </button>
            </section>

            <section className="empty-cart-discover">
              <div className="discover-heading">
                <div>
                  <span className="cart-eyebrow">FIND YOUR NEXT FAVORITE</span>
                  <h2>Explore Popular Categories</h2>
                </div>
                <button onClick={continueShopping}>View All Products →</button>
              </div>

              <div className="category-shortcuts">
                {[
                  ["📱", "Mobiles"],
                  ["💻", "Laptops"],
                  ["🎧", "Electronics"],
                  ["🏠", "Home Appliances"],
                  ["👕", "Fashion"],
                  ["🍳", "Home & Kitchen"],
                  ["⚽", "Sports"],
                  ["✦", "More"]
                ].map(([emoji, label]) => (
                  <button
                    className="category-shortcut"
                    key={label}
                    onClick={continueShopping}
                  >
                    <span>{emoji}</span>
                    <strong>{label}</strong>
                  </button>
                ))}
              </div>
              <p className="category-hint">
                Choose a category to continue exploring products on SaleBuy.
              </p>
            </section>
          </div>
        ) : (
          <div className="cart-content-grid">
            <div className="cart-main-column">
              {groupedShops.map(({ shop, items }) => {
                const option = shopOptions[shop.id] || {
                  fulfillmentType: "PICKUP",
                  deliveryAddress: "",
                  pickupTime: ""
                };

                const shopTotal = items.reduce(
                  (total, item) =>
                    total +
                    Number(item.product?.price || 0) *
                      Number(item.quantity || 0),
                  0
                );

                return (
                  <section className="shop-cart-section" key={shop.id}>
                    <div className="shop-cart-heading">
                      <div className="shop-heading-name">
                        <span className="shop-heading-icon">🏪</span>
                        <div>
                          <h2>{shop.shopName}</h2>
                          <span>Verified SaleBuy Seller</span>
                        </div>
                      </div>
                      <span className="shop-number">Shop #{shop.id}</span>
                    </div>

                    <div className="shop-products-list">
                      {items.map((item) => {
                        const product = item.product || {};
                        const stock = Number(product.stock || 0);
                        const quantity = Number(item.quantity || 1);

                        return (
                          <article className="cart-item" key={item.id}>
                            <div className="cart-product-image-wrap">
                              <img
                                className="cart-product-image"
                                src={getProductImage(product.imageUrl)}
                                alt={product.productName || "Product"}
                                onError={(event) => {
                                  event.currentTarget.src =
                                    "/product-placeholder.svg";
                                }}
                              />
                            </div>

                            <div className="cart-product-details">
                              <span className="product-shop-label">
                                {shop.shopName}
                              </span>
                              <h3>{product.productName}</h3>
                              <p className="cart-product-description">
                                {product.description || "Quality product from SaleBuy."}
                              </p>
                              <p className="cart-product-unit-price">
                                Price: {formatPrice(product.price)}
                              </p>
                              <span
                                className={
                                  stock > 0
                                    ? "stock-indicator in-stock"
                                    : "stock-indicator out-of-stock"
                                }
                              >
                                <span />
                                {stock > 0 ? "In Stock" : "Out of Stock"}
                              </span>
                            </div>

                            <div className="cart-product-actions">
                              <span className="quantity-label">Quantity</span>
                              <div className="quantity-controls">
                                <button
                                  aria-label="Decrease quantity"
                                  onClick={() =>
                                    updateQuantity(item.id, quantity - 1)
                                  }
                                  disabled={quantity <= 1}
                                >
                                  −
                                </button>
                                <span>{quantity}</span>
                                <button
                                  aria-label="Increase quantity"
                                  onClick={() =>
                                    updateQuantity(item.id, quantity + 1)
                                  }
                                  disabled={quantity >= stock}
                                >
                                  +
                                </button>
                              </div>

                              <strong className="cart-line-total">
                                {formatPrice(
                                  Number(product.price || 0) * quantity
                                )}
                              </strong>

                              <button
                                className="remove-button"
                                onClick={() => removeItem(item.id)}
                              >
                                <span>♧</span> Remove
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    <div className="shop-fulfillment-section">
                      <div className="fulfillment-title">
                        <span>🚚</span>
                        <h3>Choose Delivery Method</h3>
                      </div>

                      <div className="fulfillment-options">
                        <label
                          className={
                            option.fulfillmentType === "PICKUP"
                              ? "fulfillment-option selected"
                              : "fulfillment-option"
                          }
                        >
                          <input
                            type="radio"
                            name={`fulfillment-${shop.id}`}
                            value="PICKUP"
                            checked={option.fulfillmentType === "PICKUP"}
                            onChange={() =>
                              updateShopOption(
                                shop.id,
                                "fulfillmentType",
                                "PICKUP"
                              )
                            }
                          />
                          <span className="fulfillment-icon">🏪</span>
                          <span className="fulfillment-copy">
                            <strong>Pickup from Shop</strong>
                            <small>Collect your order directly from the seller.</small>
                          </span>
                        </label>

                        <label
                          className={
                            option.fulfillmentType === "DELIVERY"
                              ? "fulfillment-option selected"
                              : "fulfillment-option"
                          }
                        >
                          <input
                            type="radio"
                            name={`fulfillment-${shop.id}`}
                            value="DELIVERY"
                            checked={option.fulfillmentType === "DELIVERY"}
                            onChange={() =>
                              updateShopOption(
                                shop.id,
                                "fulfillmentType",
                                "DELIVERY"
                              )
                            }
                          />
                          <span className="fulfillment-icon">🚚</span>
                          <span className="fulfillment-copy">
                            <strong>Home Delivery</strong>
                            <small>Get your order delivered to your address.</small>
                          </span>
                        </label>
                      </div>

                      {option.fulfillmentType === "PICKUP" && (
                        <div className="fulfillment-input">
                          <label>Select Pickup Date and Time</label>
                          <input
                            type="datetime-local"
                            min={new Date(Date.now() + 60000)
                              .toISOString()
                              .slice(0, 16)}
                            value={option.pickupTime}
                            onChange={(event) =>
                              updateShopOption(
                                shop.id,
                                "pickupTime",
                                event.target.value
                              )
                            }
                          />
                        </div>
                      )}

                      {option.fulfillmentType === "DELIVERY" && (
                        <div className="fulfillment-input">
                          <label>Complete Delivery Address</label>
                          <textarea
                            rows="3"
                            placeholder="Enter your house number, street, area and city..."
                            value={option.deliveryAddress}
                            onChange={(event) =>
                              updateShopOption(
                                shop.id,
                                "deliveryAddress",
                                event.target.value
                              )
                            }
                          />
                        </div>
                      )}

                      <p className="shop-subtotal">
                        Shop Subtotal: {formatPrice(shopTotal)}
                      </p>
                    </div>
                  </section>
                );
              })}

              <button className="back-shopping-link" onClick={continueShopping}>
                ← Continue Shopping
              </button>
            </div>

            <aside className="cart-sidebar">
              <div className="cart-total">
                <div className="summary-heading">
                  <span>◇</span>
                  <h2>Price Summary</h2>
                </div>

                <div className="summary-line">
                  <span>Subtotal</span>
                  <strong>{formatPrice(grandTotal)}</strong>
                </div>

                {appliedCoupon && (
                  <div className="summary-line discount-text">
                    <span>Discount</span>
                    <strong>- {formatPrice(discountAmount)}</strong>
                  </div>
                )}

                <div className="summary-final">
                  <span>Final Total</span>
                  <strong>{formatPrice(finalTotal)}</strong>
                </div>

                <div className="coupon-section">
                  <h3>🏷️ Apply Coupon</h3>

                  {!appliedCoupon ? (
                    <div className="coupon-input-group">
                      <input
                        type="text"
                        placeholder="Enter coupon code"
                        value={couponCode}
                        onChange={(event) =>
                          setCouponCode(event.target.value)
                        }
                      />
                      <button
                        onClick={applyCoupon}
                        disabled={isApplyingCoupon}
                      >
                        {isApplyingCoupon ? "..." : "Apply"}
                      </button>
                    </div>
                  ) : (
                    <div className="applied-coupon">
                      <p>
                        ✓ {appliedCoupon.couponCode} applied
                      </p>
                      <button onClick={removeCoupon}>Remove</button>
                    </div>
                  )}

                  {couponMessage && (
                    <p className="coupon-message">{couponMessage}</p>
                  )}
                </div>

                <div className="payment-method-section">
                  <h3>Select Payment Method</h3>

                  <label className="payment-option">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="CASHFREE"
                      checked={paymentMethod === "CASHFREE"}
                      onChange={() => setPaymentMethod("CASHFREE")}
                    />
                    <span className="payment-icon">💳</span>
                    <span>
                      <strong>Online Payment</strong>
                      <small>UPI, Cards, Net Banking and more</small>
                    </span>
                  </label>

                  <label className="payment-option">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="COD"
                      checked={paymentMethod === "COD"}
                      onChange={() => setPaymentMethod("COD")}
                    />
                    <span className="payment-icon">💵</span>
                    <span>
                      <strong>Cash on Delivery</strong>
                      <small>Pay when you receive your order</small>
                    </span>
                  </label>
                </div>

                {paymentMessage && (
                  <p className="payment-message">{paymentMessage}</p>
                )}

                <button
                  className="checkout-button"
                  onClick={handleCheckout}
                  disabled={isCheckingOut}
                >
                  {isCheckingOut
                    ? "Processing..."
                    : paymentMethod === "COD"
                      ? "Place COD Orders"
                      : "Proceed to Checkout"}
                  {!isCheckingOut && <span>→</span>}
                </button>

                <div className="secure-checkout-note">
                  <span>🔒</span>
                  Secure checkout with SaleBuy
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export default Cart;
