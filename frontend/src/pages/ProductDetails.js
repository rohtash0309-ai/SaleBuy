import { useCallback, useEffect, useMemo, useState } from "react";
import "./ProductDetails.css";

const API = "https://salebuy-z53f.onrender.com";

function ProductDetails() {
  const params = new URLSearchParams(window.location.search);
  const productId = params.get("id");

  const user = JSON.parse(localStorage.getItem("salebuyUser") || "null");
  const userId = user?.id ?? null;

  const [product, setProduct] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [adding, setAdding] = useState(false);

  const [activeTab, setActiveTab] = useState("description");
  const [activeImage, setActiveImage] = useState(0);
  const [imageZoom, setImageZoom] = useState(false);

  // Review states
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [deletingReviewId, setDeletingReviewId] = useState(null);

  // Format price
  const money = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });

  // Product images
  const productImages = useMemo(() => {
    if (!product?.imageUrl) {
      return ["/product-placeholder.svg"];
    }

    const extraImages = Array.isArray(product.images)
      ? product.images
          .map((image) =>
            typeof image === "string" ? image : image?.imageUrl
          )
          .filter(Boolean)
      : [];

    return [...new Set([product.imageUrl, ...extraImages])];
  }, [product]);

  // Related products
  const relatedProducts = useMemo(() => {
    if (!product) return [];

    return allProducts
      .filter((item) => String(item.id) !== String(product.id))
      .filter((item) =>
        item.category && product.category
          ? item.category.toLowerCase() === product.category.toLowerCase()
          : true
      )
      .slice(0, 4);
  }, [allProducts, product]);

  // Load cart count
  const loadCartCount = useCallback(async () => {
    if (!userId) {
      setCartCount(0);
      return;
    }

    try {
      const response = await fetch(`${API}/api/cart/${userId}`);

      if (!response.ok) return;

      const data = await response.json();

      setCartCount(
        Array.isArray(data)
          ? data.reduce(
              (total, item) => total + Number(item.quantity || 0),
              0
            )
          : 0
      );
    } catch (err) {
      console.error("Cart count loading failed:", err);
    }
  }, [userId]);

  // Load product
  const loadProduct = useCallback(async () => {
    if (!productId) {
      setError("Product ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/products/filter`);

      if (!response.ok) {
        throw new Error("Unable to load products.");
      }

      const data = await response.json();
      const products = Array.isArray(data) ? data : [];

      setAllProducts(products);

      const selectedProduct = products.find(
        (item) => String(item.id) === String(productId)
      );

      if (!selectedProduct) {
        setProduct(null);
        setError("Product not found.");
      } else {
        setProduct(selectedProduct);
        setQuantity(1);
        setActiveImage(0);
      }
    } catch (err) {
      console.error("Product loading failed:", err);
      setError("Unable to load product. Please check your backend.");
    } finally {
      setLoading(false);
    }
  }, [productId]);

  // Load reviews
  const loadReviews = useCallback(async () => {
    if (!productId) return;

    try {
      const [reviewsResponse, averageResponse] = await Promise.all([
        fetch(`${API}/api/reviews/product/${productId}`),
        fetch(`${API}/api/reviews/product/${productId}/average`)
      ]);

      if (reviewsResponse.ok) {
        const data = await reviewsResponse.json();
        setReviews(Array.isArray(data) ? data : []);
      }

      if (averageResponse.ok) {
        const data = await averageResponse.json();
        setAverageRating(Number(data.averageRating || 0));
      }
    } catch (err) {
      console.error("Review loading failed:", err);
    }
  }, [productId]);

  useEffect(() => {
    loadProduct();
    loadCartCount();
    loadReviews();
  }, [loadProduct, loadCartCount, loadReviews]);

  // Save recently viewed products
  useEffect(() => {
    if (!product) return;

    try {
      const saved = JSON.parse(
        localStorage.getItem("salebuyRecentlyViewed") || "[]"
      );

      const list = Array.isArray(saved) ? saved : [];

      const updated = [
        product,
        ...list.filter(
          (item) => String(item.id) !== String(product.id)
        )
      ].slice(0, 10);

      localStorage.setItem(
        "salebuyRecentlyViewed",
        JSON.stringify(updated)
      );
    } catch (err) {
      console.error("Recently viewed saving failed:", err);
    }
  }, [product]);

  // Navigation
  const goTo = (page) => {
    window.location.href = `/?page=${page}`;
  };

  // Quantity controls
  const increaseQuantity = () => {
    if (quantity < Number(product?.stock || 0)) {
      setQuantity((current) => current + 1);
    }
  };

  const decreaseQuantity = () => {
    setQuantity((current) => Math.max(1, current - 1));
  };

  // Add to cart / Buy Now
  const handleAddToCart = async (goToCart = false) => {
    if (!userId) {
      alert("Please login first.");
      window.location.href = "/";
      return;
    }

    if (
      !product ||
      quantity < 1 ||
      quantity > Number(product.stock || 0)
    ) {
      alert("Please select a valid quantity.");
      return;
    }

    setAdding(true);

    try {
      const response = await fetch(
        `${API}/api/cart/add?userId=${userId}&productId=${product.id}&quantity=${quantity}`,
        { method: "POST" }
      );

      if (!response.ok) {
        alert("Unable to add product. Please check available stock.");
        return;
      }

      await loadCartCount();

      if (goToCart) {
        window.location.href = "/?page=cart";
      } else {
        alert(`${quantity} product(s) added to cart successfully!`);
      }
    } catch (err) {
      console.error("Add to cart failed:", err);
      alert("Server connection failed.");
    } finally {
      setAdding(false);
    }
  };

  // Add to wishlist
  const handleAddToWishlist = async () => {
    if (!userId) {
      alert("Please login first.");
      window.location.href = "/";
      return;
    }

    try {
      const response = await fetch(
        `${API}/api/wishlist/add?userId=${userId}&productId=${product.id}`,
        { method: "POST" }
      );

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        alert("Product added to wishlist!");
      } else {
        alert(data.message || "Unable to add product to wishlist.");
      }
    } catch (err) {
      console.error("Wishlist error:", err);
      alert("Server connection failed.");
    }
  };

  // Submit or update review
  const handleSubmitReview = async (event) => {
    event.preventDefault();

    if (!userId) {
      alert("Please login first to write a review.");
      window.location.href = "/";
      return;
    }

    if (!reviewComment.trim()) {
      setReviewError("Please write your review.");
      return;
    }

    if (reviewComment.trim().length > 1000) {
      setReviewError("Review cannot exceed 1000 characters.");
      return;
    }

    setSubmittingReview(true);
    setReviewError("");
    setReviewMessage("");

    try {
      const isEditing = editingReviewId !== null;

      const response = await fetch(
        isEditing
          ? `${API}/api/reviews/${editingReviewId}?userId=${userId}`
          : `${API}/api/reviews`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(
            isEditing
              ? {
                  rating: reviewRating,
                  comment: reviewComment.trim()
                }
              : {
                  userId,
                  productId: Number(productId),
                  rating: reviewRating,
                  comment: reviewComment.trim()
                }
          )
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.error ||
            "Unable to submit review. You may need to purchase this product first."
        );
      }

      setReviewMessage(
        isEditing
          ? "Review updated successfully!"
          : "Your review has been submitted successfully!"
      );

      setReviewComment("");
      setReviewRating(5);
      setEditingReviewId(null);

      await loadReviews();
    } catch (err) {
      console.error("Review submission failed:", err);
      setReviewError(err.message || "Something went wrong.");
    } finally {
      setSubmittingReview(false);
    }
  };

  // Edit review
  const handleEditReview = (review) => {
    setEditingReviewId(review.id);
    setReviewRating(Number(review.rating) || 5);
    setReviewComment(review.comment || "");
    setReviewMessage("");
    setReviewError("");
    setActiveTab("reviews");

    window.setTimeout(() => {
      document.getElementById("write-review")?.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
    }, 0);
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditingReviewId(null);
    setReviewRating(5);
    setReviewComment("");
    setReviewError("");
    setReviewMessage("");
  };

  // Delete review
  const handleDeleteReview = async (reviewId) => {
    if (!userId) {
      alert("Please login first.");
      return;
    }

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this review?"
    );

    if (!confirmDelete) return;

    setDeletingReviewId(reviewId);

    try {
      const response = await fetch(
        `${API}/api/reviews/${reviewId}?userId=${userId}`,
        { method: "DELETE" }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete review.");
      }

      if (editingReviewId === reviewId) {
        handleCancelEdit();
      }

      await loadReviews();
    } catch (err) {
      console.error("Delete review failed:", err);
      alert(err.message || "Unable to delete review.");
    } finally {
      setDeletingReviewId(null);
    }
  };

  const ratingCount = reviews.length;
  const stock = Number(product?.stock || 0);
  const inStock = stock > 0;

  // Loading screen
  if (loading) {
    return (
      <div className="pd-state-page">
        <div className="pd-state-card">
          <span className="pd-loader" />
          <h2>Loading product...</h2>
          <p>Getting the product details ready for you.</p>
        </div>
      </div>
    );
  }

  // Error screen
  if (error || !product) {
    return (
      <div className="pd-state-page">
        <div className="pd-state-card">
          <div className="pd-state-icon">!</div>
          <h2>{error || "Product not found."}</h2>
          <p>Please return to the store and try another product.</p>

          <button
            className="pd-primary-button"
            onClick={() => goTo("dashboard")}
          >
            Back to Products
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pd-page">

      {/* HEADER */}
      <header className="pd-header">
        <button
          className="pd-brand"
          onClick={() => goTo("home")}
          aria-label="SaleBuy home"
        >
          <span className="pd-brand-mark">▣</span>
          SaleBuy
        </button>

        <nav className="pd-main-nav" aria-label="Main navigation">
          <button onClick={() => goTo("home")}>Home</button>
          <button onClick={() => goTo("dashboard")}>Products</button>
          <button onClick={() => goTo("shops")}>Shops</button>
          <button onClick={() => goTo("orders")}>Orders</button>
          <button onClick={() => goTo("help")}>Help</button>
        </nav>

        <div className="pd-header-actions">
          <button
            className="pd-header-button"
            onClick={() => goTo("cart")}
          >
            🛒 <span>Cart</span>
            <b>{cartCount}</b>
          </button>

          <button
            className="pd-header-button"
            onClick={() => goTo("wishlist")}
          >
            ♡ <span>Wishlist</span>
          </button>

          <button
            className="pd-avatar"
            onClick={() => goTo("profile")}
            aria-label="Profile"
          >
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </button>
        </div>
      </header>

      <main className="pd-container">

        {/* BREADCRUMB */}
        <div className="pd-breadcrumb">
          <button onClick={() => goTo("home")}>Home</button>
          <span>›</span>
          <button onClick={() => goTo("dashboard")}>Products</button>
          <span>›</span>
          <span>{product.category || "General"}</span>
          <span>›</span>
          <strong>{product.productName}</strong>
        </div>

        <button
          className="pd-back-button"
          onClick={() => goTo("dashboard")}
        >
          ← Back to Products
        </button>

        {/* PRODUCT DETAILS */}
        <section className="pd-product-layout">

          {/* IMAGE GALLERY */}
          <div className="pd-gallery">
            <div className="pd-thumbnails">
              {productImages.map((image, index) => (
                <button
                  type="button"
                  key={`${image}-${index}`}
                  className={`pd-thumbnail ${
                    activeImage === index ? "active" : ""
                  }`}
                  onClick={() => setActiveImage(index)}
                  aria-label={`View product image ${index + 1}`}
                >
                  <img
                    src={image}
                    alt={`${product.productName} view ${index + 1}`}
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src =
                        "/product-placeholder.svg";
                    }}
                  />
                </button>
              ))}
            </div>

            <div className="pd-main-image">
              <button
                className="pd-image-favorite"
                type="button"
                onClick={handleAddToWishlist}
                aria-label="Add to wishlist"
              >
                ♡
              </button>

              <img
                className={imageZoom ? "zoomed" : ""}
                src={
                  productImages[activeImage] ||
                  "/product-placeholder.svg"
                }
                alt={product.productName}
                onClick={() =>
                  setImageZoom((value) => !value)
                }
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src =
                    "/product-placeholder.svg";
                }}
              />

              <button
                className="pd-zoom-hint"
                type="button"
                onClick={() =>
                  setImageZoom((value) => !value)
                }
                aria-label="Toggle image zoom"
              >
                ⌕
              </button>

              <span className="pd-image-caption">
                {imageZoom
                  ? "Click to fit image"
                  : "Click image to zoom"}
              </span>
            </div>
          </div>

          {/* PRODUCT INFORMATION */}
          <div className="pd-product-info">
            <span className="pd-category-pill">
              {product.category || "General"}
            </span>

            <h1>{product.productName}</h1>

            <p className="pd-short-description">
              {product.description ||
                "Explore product details and shop with confidence."}
            </p>

            <div className="pd-rating-stock">
              <span className="pd-rating-star">★</span>
              <strong>{averageRating.toFixed(1)}</strong>
              <span>({ratingCount} reviews)</span>
              <i />
              <span
                className={
                  inStock ? "pd-stock in" : "pd-stock out"
                }
              >
                {inStock ? `In Stock: ${stock}` : "Out of Stock"}
              </span>
            </div>

            <div className="pd-price-line">
              <strong>₹{money(product.price)}</strong>
            </div>

            {/* SHOP INFORMATION */}
            <div className="pd-seller-card">
              <span className="pd-seller-icon">▣</span>

              <div>
                <strong>
                  {product.shop?.shopName || "SaleBuy Seller"}
                </strong>
                <span>Verified SaleBuy Seller</span>
              </div>

              {product.shop?.id && (
                <small>Shop #{product.shop.id}</small>
              )}
            </div>

            {/* BENEFITS */}
            <div className="pd-benefits">
              <div>
                <span>♢</span>
                <strong>Trusted</strong>
                <small>Seller</small>
              </div>

              <div>
                <span>↗</span>
                <strong>Secure</strong>
                <small>Checkout</small>
              </div>

              <div>
                <span>↻</span>
                <strong>Easy</strong>
                <small>Returns</small>
              </div>

              <div>
                <span>✓</span>
                <strong>Genuine</strong>
                <small>Product</small>
              </div>
            </div>
          </div>

          {/* PURCHASE CARD */}
          <aside className="pd-buy-card">
            <h3>Select Quantity</h3>

            <div className="pd-quantity-control">
              <button
                onClick={decreaseQuantity}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                −
              </button>

              <strong>{quantity}</strong>

              <button
                onClick={increaseQuantity}
                disabled={!inStock || quantity >= stock}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <div className="pd-subtotal">
              <span>Subtotal</span>
              <strong>
                ₹{money(Number(product.price) * quantity)}
              </strong>
            </div>

            <button
              className="pd-add-button"
              onClick={() => handleAddToCart(false)}
              disabled={adding || !inStock}
            >
              🛒 {adding ? "Adding..." : "Add to Cart"}
            </button>

            <button
              className="pd-wishlist-button"
              onClick={handleAddToWishlist}
            >
              ♥ Add to Wishlist
            </button>

            <button
              className="pd-buy-button"
              onClick={() => handleAddToCart(true)}
              disabled={adding || !inStock}
            >
              ⚡ {adding ? "Processing..." : "Buy Now"}
            </button>

            <div className="pd-delivery-box">
              <span>♧</span>

              <div>
                <strong>Delivery & Pickup</strong>
                <small>Options available at checkout</small>
              </div>

              <span className="pd-delivery-arrow">›</span>
            </div>

            {!inStock && (
              <p className="pd-out-message">
                This product is currently unavailable.
              </p>
            )}

            <p className="pd-secure-note">
              🔒 Secure checkout with SaleBuy
            </p>
          </aside>
        </section>

        {/* PRODUCT TABS */}
        <section className="pd-tabs-card">
          <div
            className="pd-tabs"
            role="tablist"
            aria-label="Product information"
          >
            <button
              role="tab"
              aria-selected={activeTab === "description"}
              className={
                activeTab === "description" ? "active" : ""
              }
              onClick={() => setActiveTab("description")}
            >
              ▤ Description
            </button>

            <button
              role="tab"
              aria-selected={activeTab === "specifications"}
              className={
                activeTab === "specifications" ? "active" : ""
              }
              onClick={() => setActiveTab("specifications")}
            >
              ⚙ Specifications
            </button>

            <button
              role="tab"
              aria-selected={activeTab === "reviews"}
              className={
                activeTab === "reviews" ? "active" : ""
              }
              onClick={() => setActiveTab("reviews")}
            >
              ☆ Reviews ({ratingCount})
            </button>
          </div>

          {/* DESCRIPTION TAB */}
          {activeTab === "description" && (
            <div className="pd-tab-content pd-description-content">
              <div>
                <h2>Product Description</h2>

                <p>
                  {product.description ||
                    "No detailed description has been provided for this product yet."}
                </p>

                <ul className="pd-feature-list">
                  <li>
                    ✓ Product information provided by the seller
                  </li>
                  <li>✓ Secure checkout through SaleBuy</li>
                  <li>
                    ✓ Pickup or delivery selection at checkout
                  </li>
                </ul>
              </div>

              <div className="pd-description-art">
                <span>SaleBuy</span>
                <strong>{product.productName}</strong>
                <small>Quality shopping, made simple.</small>
              </div>
            </div>
          )}

          {/* SPECIFICATIONS TAB */}
          {activeTab === "specifications" && (
            <div className="pd-tab-content">
              <h2>Product Specifications</h2>

              <div className="pd-spec-grid">
                <div>
                  <span>Product</span>
                  <strong>{product.productName}</strong>
                </div>

                <div>
                  <span>Category</span>
                  <strong>{product.category || "General"}</strong>
                </div>

                <div>
                  <span>Price</span>
                  <strong>₹{money(product.price)}</strong>
                </div>

                <div>
                  <span>Availability</span>
                  <strong>
                    {inStock ? `${stock} in stock` : "Out of stock"}
                  </strong>
                </div>

                <div>
                  <span>Seller</span>
                  <strong>
                    {product.shop?.shopName || "SaleBuy Seller"}
                  </strong>
                </div>

                {product.brand && (
                  <div>
                    <span>Brand</span>
                    <strong>{product.brand}</strong>
                  </div>
                )}

                {product.sku && (
                  <div>
                    <span>SKU</span>
                    <strong>{product.sku}</strong>
                  </div>
                )}
              </div>

              <p className="pd-spec-note">
                Only information available for this product is shown here.
              </p>
            </div>
          )}

          {/* REVIEWS TAB */}
          {activeTab === "reviews" && (
            <div className="pd-tab-content pd-reviews-tab">
              <h2>Customer Reviews & Ratings</h2>

              <div className="pd-review-summary">
                <div className="pd-review-score">
                  <strong>{averageRating.toFixed(1)}</strong>

                  <span>
                    {"★".repeat(Math.round(averageRating))}
                    {"☆".repeat(5 - Math.round(averageRating))}
                  </span>

                  <small>
                    Based on {ratingCount} review(s)
                  </small>
                </div>

                <div className="pd-review-summary-copy">
                  <strong>Customer feedback</strong>
                  <p>
                    Reviews from customers who have shared their
                    experience with this product.
                  </p>
                </div>
              </div>

              <div className="pd-review-columns">

                {/* CUSTOMER REVIEWS */}
                <div className="pd-reviews-list">
                  <h3>What Customers Say</h3>

                  {reviews.length === 0 ? (
                    <div className="pd-no-reviews">
                      <span>☆</span>
                      <strong>No reviews yet</strong>
                      <p>
                        Be the first to share your experience with
                        this product.
                      </p>
                    </div>
                  ) : (
                    reviews.map((review) => {
                      const rating = Math.min(
                        5,
                        Math.max(0, Number(review.rating) || 0)
                      );

                      return (
                        <article
                          className="pd-review-item"
                          key={review.id}
                        >
                          <div className="pd-review-avatar">
                            {(review.customerName || "C")
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div className="pd-review-body">
                            <div className="pd-review-heading">
                              <strong>
                                {review.customerName || "Customer"}
                              </strong>

                              <time>
                                {review.createdAt
                                  ? new Date(
                                      review.createdAt
                                    ).toLocaleDateString()
                                  : ""}
                              </time>
                            </div>

                            <div className="pd-review-stars">
                              {"★".repeat(rating)}
                              {"☆".repeat(5 - rating)}
                            </div>

                            <p>{review.comment}</p>

                            {/* Seller Reply */}
                            {review.sellerReply && (
                              <div className="pd-seller-reply">
                                <strong>▣ Seller Response</strong>

                                <p>{review.sellerReply}</p>

                                {review.sellerReplyAt && (
                                  <small>
                                    Replied on{" "}
                                    {new Date(
                                      review.sellerReplyAt
                                    ).toLocaleDateString()}
                                  </small>
                                )}
                              </div>
                            )}

                            {/* Edit / Delete Own Review */}
                            {userId &&
                              String(review.userId) ===
                                String(userId) && (
                                <div className="pd-review-actions">
                                  <button
                                    onClick={() =>
                                      handleEditReview(review)
                                    }
                                  >
                                    Edit review
                                  </button>

                                  <button
                                    onClick={() =>
                                      handleDeleteReview(review.id)
                                    }
                                    disabled={
                                      deletingReviewId === review.id
                                    }
                                  >
                                    {deletingReviewId === review.id
                                      ? "Deleting..."
                                      : "Delete review"}
                                  </button>
                                </div>
                              )}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>

                {/* WRITE REVIEW */}
                <div
                  className="pd-write-review"
                  id="write-review"
                >
                  <h3>
                    {editingReviewId !== null
                      ? "Edit Your Review"
                      : "Write Your Review"}
                  </h3>

                  <form onSubmit={handleSubmitReview}>
                    <label>Your Rating</label>

                    <div className="pd-star-picker">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={
                            star <= reviewRating ? "selected" : ""
                          }
                          onClick={() => setReviewRating(star)}
                          aria-label={`Rate ${star} out of 5`}
                        >
                          ★
                        </button>
                      ))}
                    </div>

                    <label htmlFor="pd-review-comment">
                      Your Comments
                    </label>

                    <textarea
                      id="pd-review-comment"
                      value={reviewComment}
                      onChange={(event) =>
                        setReviewComment(event.target.value)
                      }
                      placeholder="Share your experience with this product..."
                      maxLength={1000}
                      rows={5}
                    />

                    <div className="pd-character-count">
                      {reviewComment.length}/1000 characters
                    </div>

                    {reviewError && (
                      <p className="pd-form-error">
                        {reviewError}
                      </p>
                    )}

                    {reviewMessage && (
                      <p className="pd-form-success">
                        {reviewMessage}
                      </p>
                    )}

                    <div className="pd-review-form-actions">
                      <button
                        className="pd-submit-review"
                        type="submit"
                        disabled={submittingReview}
                      >
                        {submittingReview
                          ? "Please wait..."
                          : editingReviewId !== null
                          ? "Update Review"
                          : "Submit Review"}
                      </button>

                      {editingReviewId !== null && (
                        <button
                          className="pd-cancel-review"
                          type="button"
                          onClick={handleCancelEdit}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <p className="pd-review-note">
                    Only customers who have purchased this product
                    can submit a review.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* RELATED PRODUCTS */}
        {relatedProducts.length > 0 && (
          <section className="pd-related-section">
            <div className="pd-section-heading">
              <div>
                <h2>Related Products</h2>
                <p>More products you may like</p>
              </div>

              <button onClick={() => goTo("dashboard")}>
                View all →
              </button>
            </div>

            <div className="pd-related-grid">
              {relatedProducts.map((item) => (
                <button
                  className="pd-related-card"
                  key={item.id}
                  onClick={() => {
                    window.location.href =
                      `/?page=product-details&id=${item.id}`;
                  }}
                >
                  <img
                    src={
                      item.imageUrl ||
                      "/product-placeholder.svg"
                    }
                    alt={item.productName}
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src =
                        "/product-placeholder.svg";
                    }}
                  />

                  <strong>{item.productName}</strong>
                  <span>₹{money(item.price)}</span>
                  <small>{item.category || "General"}</small>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default ProductDetails;