
import { useEffect, useState } from "react";
import "./ShopDetails.css";

const API = "https://salebuy-z53f.onrender.com";

const fallbackImage =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">
      <rect width="100%" height="100%" fill="#f2eee5"/>
      <text x="50%" y="50%" text-anchor="middle" font-size="55">📦</text>
    </svg>
  `);

function ShopDetails() {
  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [productLoading, setProductLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("default");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Shop reviews
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const params = new URLSearchParams(window.location.search);
  const shopDatabaseId = params.get("id");

  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );
  const token = localStorage.getItem("salebuyToken");
  const isCustomer = user?.role?.toUpperCase() === "CUSTOMER";

  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  useEffect(() => {
    const loadShop = async () => {
      try {
        if (!shopDatabaseId) {
          throw new Error("Shop ID is missing.");
        }

        const response = await fetch(`${API}/api/shops/public`);

        if (!response.ok) {
          throw new Error("Unable to load shops.");
        }

        const shops = await response.json();

        const selectedShop = shops.find(
          (item) => String(item.id) === String(shopDatabaseId)
        );

        if (!selectedShop) {
          throw new Error("Shop not found or currently unavailable.");
        }

        setShop(selectedShop);

        if (!selectedShop.shopId) {
          throw new Error("Shop information is incomplete.");
        }

        setProductLoading(true);

        const productsResponse = await fetch(
          `${API}/api/products/shop/${encodeURIComponent(selectedShop.shopId)}`
        );

        if (!productsResponse.ok) {
          throw new Error("Unable to load this shop's products.");
        }

        const productData = await productsResponse.json();

        setProducts(
          Array.isArray(productData)
            ? productData.filter((product) => product.available !== false)
            : []
        );
      } catch (err) {
        console.error("Shop details loading failed:", err);
        setError(err.message);
      } finally {
        setLoading(false);
        setProductLoading(false);
      }
    };

    loadShop();
  }, [shopDatabaseId]);

  // Load shop reviews and rating
  const loadShopReviews = async () => {
    if (!shopDatabaseId) return;

    setReviewsLoading(true);
    setReviewError("");

    try {
      const [reviewsResponse, averageResponse] = await Promise.all([
        fetch(`${API}/api/shop-reviews/shop/${shopDatabaseId}`),
        fetch(`${API}/api/shop-reviews/shop/${shopDatabaseId}/average`)
      ]);

      if (!reviewsResponse.ok || !averageResponse.ok) {
        throw new Error("Unable to load shop reviews.");
      }

      const reviewsData = await reviewsResponse.json();
      const averageData = await averageResponse.json();

      setReviews(Array.isArray(reviewsData) ? reviewsData : []);
      setAverageRating(Number(averageData.averageRating || 0));
      setTotalReviews(Number(averageData.totalReviews || 0));
    } catch (err) {
      console.error("Shop reviews loading failed:", err);
      setReviewError(err.message);
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    loadShopReviews();
  }, [shopDatabaseId]);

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

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const openProduct = (product) => {
    window.location.href = `/?page=product-details&id=${product.id}`;
  };

  const filteredProducts = products
    .filter((product) =>
      product.productName?.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sort === "low") return a.price - b.price;
      if (sort === "high") return b.price - a.price;
      if (sort === "name") {
        return (a.productName || "").localeCompare(b.productName || "");
      }
      return 0;
    });

    const shopCategories = [
  "All",
  ...new Set(
    products
      .map((product) => product.category)
      .filter(Boolean)
  )
];

const categoryFilteredProducts = filteredProducts.filter((product) => {
  return (
    selectedCategory === "All" ||
    product.category === selectedCategory
  );
});

  const myReview = reviews.find(
    (review) => String(review.userId) === String(user?.id)
  );

  const resetReviewForm = () => {
    setReviewRating(5);
    setReviewComment("");
    setEditingReviewId(null);
    setReviewMessage("");
    setReviewError("");
  };

  const startEditReview = (review) => {
    setEditingReviewId(review.id);
    setReviewRating(review.rating);
    setReviewComment(review.comment || "");
    setReviewMessage("");
    setReviewError("");

    document.getElementById("sd-review-form")?.scrollIntoView({
      behavior: "smooth"
    });
  };

  const submitReview = async (event) => {
    event.preventDefault();

    setReviewMessage("");
    setReviewError("");

    if (!token || !user) {
      setReviewError("Please login to submit a shop review.");
      return;
    }

    if (!isCustomer) {
      setReviewError("Only customer accounts can review shops.");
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

    setReviewSubmitting(true);

    try {
      const isEditing = editingReviewId !== null;

      const url = isEditing
        ? `${API}/api/shop-reviews/${editingReviewId}`
        : `${API}/api/shop-reviews`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: authHeaders,
        body: JSON.stringify({
          shopId: Number(shopDatabaseId),
          rating: reviewRating,
          comment: reviewComment.trim()
        })
      });

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(responseText || "Unable to submit review.");
      }

      resetReviewForm();
      setReviewMessage(
        isEditing
          ? "Your review has been updated successfully."
          : "Thank you! Your shop review has been submitted."
      );

      await loadShopReviews();
    } catch (err) {
      setReviewError(err.message);
    } finally {
      setReviewSubmitting(false);
    }
  };

  const deleteReview = async (reviewId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete your shop review?"
    );

    if (!confirmed) return;

    setReviewError("");
    setReviewMessage("");

    try {
      const response = await fetch(
        `${API}/api/shop-reviews/${reviewId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(responseText || "Unable to delete review.");
      }

      resetReviewForm();
      setReviewMessage("Your review has been deleted.");
      await loadShopReviews();
    } catch (err) {
      setReviewError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="sd-message">
        <h2>Loading Shop...</h2>
        <p>Please wait while we prepare your shopping experience.</p>
      </div>
    );
  }

  if (error || !shop) {
    return (
      <div className="sd-message">
        <h2>Shop Unavailable</h2>
        <p>{error || "We couldn't find this shop."}</p>
        <button onClick={() => window.location.href = "/"}>
          Back to SaleBuy
        </button>
      </div>
    );
  }

  return (
    <div className="sd-page">
      <header className="sd-header">
        <a href="/" className="sd-logo">
          Sale<span>Buy</span>
        </a>

        <div className="sd-header-search">
          <input
            type="search"
            placeholder={`Search products in ${shop.shopName}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span>⌕</span>
        </div>

        <button
          className="sd-home-button"
          onClick={() => window.location.href = "/"}
        >
          Home
        </button>
      </header>

      <div className="sd-breadcrumb">
        <span onClick={() => window.location.href = "/"}>Home</span>
        <span>/</span>
        <span>Shops</span>
        <span>/</span>
        <strong>{shop.shopName}</strong>
      </div>

      <main className="sd-container">
     
  

{/* SHOP HERO SECTION */}
<section className="sd-shop-profile">

  <div className="sd-hero-content">

    <span className="sd-hero-tag">
      ✦ WELCOME TO {shop.shopName.toUpperCase()}
    </span>

    <h1>
      Quality Products.
      <br />
      <span>Trusted Shopping.</span>
    </h1>

    <p className="sd-hero-description">
      {shop.description ||
        `Discover quality products at ${shop.shopName}. Explore our collection on SaleBuy.`}
    </p>

    <div className="sd-hero-buttons">
      <button
        onClick={() =>
          document.getElementById("sd-products")
            ?.scrollIntoView({ behavior: "smooth" })
        }
      >
        Explore Products →
      </button>

      {shop.phone && (
        <a href={`tel:${shop.phone}`}>
          ☎ Contact Shop
        </a>
      )}
    </div>

    <div className="sd-hero-stats">
      <div>
        <strong>{products.length}+</strong>
        <span>Products</span>
      </div>

      <div>
        <strong>{shop.category || "General"}</strong>
        <span>Category</span>
      </div>

      <div>
        <strong>{shop.city || "Local"}</strong>
        <span>Location</span>
      </div>
    </div>

    <div className="sd-hero-shop-identity">
      {shop.logoUrl && (
        <img
          src={getImageUrl(shop.logoUrl)}
          alt={`${shop.shopName} logo`}
        />
      )}

      <div>
        <strong>{shop.shopName}</strong>
        <span>● Verified active shop</span>
      </div>
    </div>

  </div>

  <div className="sd-hero-image">
    {shop.bannerUrl ? (
      <img
        src={getImageUrl(shop.bannerUrl)}
        alt={`${shop.shopName} banner`}
      />
    ) : (
      <div className="sd-hero-image-placeholder">
        <span>🏪</span>
        <h2>{shop.shopName}</h2>
      </div>
    )}
  </div>

</section>
  


{/* SHOP BENEFITS STRIP */}
<section className="sd-benefits-strip">

  <div className="sd-benefit">
    <span>✓</span>
    <div>
      <strong>Shop Collection</strong>
      <p>Products from this shop</p>
    </div>
  </div>

  <div className="sd-benefit">
    <span>☎</span>
    <div>
      <strong>Direct Contact</strong>
      <p>Contact the shop directly</p>
    </div>
  </div>

  <div className="sd-benefit">
    <span>★</span>
    <div>
      <strong>Customer Reviews</strong>
      <p>Read customer feedback</p>
    </div>
  </div>

  <div className="sd-benefit">
    <span>📍</span>
    <div>
      <strong>Shop Location</strong>
      <p>Find the physical shop</p>
    </div>
  </div>

</section>



        {/* SHOP STATISTICS */}
        <section className="sd-stat-grid">
          <div className="sd-stat-card">
            <span>📦</span>
            <div>
              <strong>{products.length}</strong>
              <p>Available Products</p>
            </div>
          </div>

          <div className="sd-stat-card">
            <span>🏪</span>
            <div>
              <strong>{shop.category || "General"}</strong>
              <p>Shop Category</p>
            </div>
          </div>

          <div className="sd-stat-card">
            <span>📍</span>
            <div>
              <strong>{shop.city || "Not specified"}</strong>
              <p>Shop City</p>
            </div>
          </div>
        </section>



{/* SHOP PRODUCT CATEGORIES */}
<section className="sd-category-section">
  <div className="sd-category-heading">
    <span className="sd-section-label">EXPLORE OUR COLLECTION</span>
    <h2>Shop by Category</h2>
    <p>Find the products you need from this shop.</p>
  </div>

  <div className="sd-category-list">
    {shopCategories.map((category) => (
      <button
        key={category}
        type="button"
        className={
          selectedCategory === category
            ? "sd-category-button selected"
            : "sd-category-button"
        }
        onClick={() => {
          setSelectedCategory(category);
          document.getElementById("sd-products")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
      >
        {category === "All" ? "✦ All Products" : category}
      </button>
    ))}
  </div>
</section>


        {/* PRODUCTS */}
        <section className="sd-products-section" id="sd-products">
          <div className="sd-products-heading">
            <div>
              <span className="sd-section-label">SHOP COLLECTION</span>
              <h2>Explore {shop.shopName}</h2>
              <p>Discover products available from this shop.</p>
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="default">Sort: Recommended</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>

          {productLoading ? (
            <div className="sd-empty">Loading shop products...</div>
         ) : categoryFilteredProducts.length > 0 ? (
            <div className="sd-product-grid">
             {categoryFilteredProducts.map((product) => (
                <article className="sd-product-card" key={product.id}>
                  <div
                    className="sd-product-image"
                    onClick={() => openProduct(product)}
                  >
                    <img
                      src={getImageUrl(product.imageUrl)}
                      alt={product.productName}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = fallbackImage;
                      }}
                    />
                  </div>

                  <div className="sd-product-information">
                    <span className="sd-product-category">
                      {product.category || "General"}
                    </span>

                    <h3 onClick={() => openProduct(product)}>
                      {product.productName}
                    </h3>

                    <p className="sd-product-description">
                      {product.description ||
                        "Quality product available at this shop."}
                    </p>

                    <div className="sd-product-bottom">
                      <strong>{formatPrice(product.price)}</strong>

                      <span className={
                        product.stock > 0 ? "sd-stock" : "sd-out-stock"
                      }>
                        {product.stock > 0 ? "In Stock" : "Out of Stock"}
                      </span>
                    </div>

                    <button
                      className="sd-product-button"
                      onClick={() => openProduct(product)}
                    >
                      View Product →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="sd-empty">
              <span>📦</span>
              <h3>No Products Found</h3>
              <p>
                {search
  ? "Try another product name."
  : selectedCategory !== "All"
  ? `No products found in ${selectedCategory}.`
  : "This shop has not added any available products yet."}
              </p>
            </div>
          )}
        </section>

        {/* SHOP RATINGS AND REVIEWS */}
        <section className="sd-reviews-section" id="sd-reviews">
          <div className="sd-reviews-heading">
            <div>
              <span className="sd-section-label">CUSTOMER FEEDBACK</span>
              <h2>Shop Ratings & Reviews</h2>
              <p>See what customers say about {shop.shopName}.</p>
            </div>
          </div>

          <div className="sd-rating-summary">
            <div className="sd-rating-number">
              <strong>{averageRating.toFixed(1)}</strong>
              <div className="sd-stars-display">
                {"★".repeat(Math.round(averageRating))}
                {"☆".repeat(5 - Math.round(averageRating))}
              </div>
              <span>Based on {totalReviews} reviews</span>
            </div>

            <div className="sd-rating-summary-text">
              <strong>Customer satisfaction</strong>
              <p>
                {totalReviews > 0
                  ? "Ratings and feedback shared by SaleBuy customers."
                  : "Be the first customer to review this shop."}
              </p>
            </div>
          </div>

          {/* REVIEW FORM */}
         {isCustomer && token && (!myReview || editingReviewId !== null) ? (
            <form
              id="sd-review-form"
              className="sd-review-form"
              onSubmit={submitReview}
            >
              <h3>
                {editingReviewId ? "Edit Your Review" : "Write a Shop Review"}
              </h3>

              <label>Your Rating</label>

              <div className="sd-rating-picker">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={star <= reviewRating ? "selected" : ""}
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} out of 5`}
                  >
                    ★
                  </button>
                ))}
                <span>{reviewRating} out of 5</span>
              </div>

              <label htmlFor="sd-review-comment">Your Review</label>

              <textarea
                id="sd-review-comment"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with this shop..."
                maxLength={1000}
                rows={4}
                required
              />

              <div className="sd-review-form-footer">
                <span>{reviewComment.length}/1000 characters</span>

                <div>
                  {editingReviewId && (
                    <button
                      type="button"
                      className="sd-review-cancel"
                      onClick={resetReviewForm}
                    >
                      Cancel
                    </button>
                  )}

                  <button
                    type="submit"
                    className="sd-review-submit"
                    disabled={reviewSubmitting}
                  >
                    {reviewSubmitting
                      ? "Please wait..."
                      : editingReviewId
                      ? "Update Review"
                      : "Submit Review"}
                  </button>
                </div>
              </div>
            </form>
         
) : isCustomer && myReview ? (
  <div className="sd-review-login">
    <p>
      You have already reviewed this shop.
      You can edit or delete your review below.
    </p>
  </div>
) : (
  <div className="sd-review-login">
    <p>Login with a customer account to rate and review this shop.</p>
    <button
      onClick={() => {
        window.location.href = "/?page=login";
      }}
    >
      Login to Review
    </button>
  </div>
)}

          {reviewMessage && (
            <p className="sd-review-success">{reviewMessage}</p>
          )}

          {reviewError && (
            <p className="sd-review-error">{reviewError}</p>
          )}

          {/* REVIEW LIST */}
          <div className="sd-review-list">
            <h3>Customer Reviews ({totalReviews})</h3>

            {reviewsLoading ? (
              <p className="sd-review-empty">Loading reviews...</p>
            ) : reviews.length === 0 ? (
              <div className="sd-review-empty">
                <span>⭐</span>
                <p>No reviews yet. Be the first to review this shop!</p>
              </div>
            ) : (
              reviews.map((review) => {
                const isMyReview =
                  String(review.userId) === String(user?.id);

                return (
                  <article className="sd-review-card" key={review.id}>
                    <div className="sd-review-card-top">
                      <div className="sd-review-avatar">
                        {(review.customerName || "C")
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div className="sd-review-customer">
                        <strong>{review.customerName || "Customer"}</strong>
                        <span>{formatDate(review.createdAt)}</span>
                      </div>

                      <div className="sd-review-stars">
                        {"★".repeat(review.rating)}
                        {"☆".repeat(5 - review.rating)}
                      </div>
                    </div>

                    <p className="sd-review-comment">{review.comment}</p>

                    {review.sellerReply && (
                      <div className="sd-seller-reply">
                        <strong>Seller Response</strong>
                        <p>{review.sellerReply}</p>
                        {review.sellerReplyAt && (
                          <span>{formatDate(review.sellerReplyAt)}</span>
                        )}
                      </div>
                    )}

                    {isMyReview && (
                      <div className="sd-review-actions">
                        <button
                          type="button"
                          onClick={() => startEditReview(review)}
                        >
                          Edit Review
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteReview(review.id)}
                        >
                          Delete Review
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* LOCATION */}
        <section className="sd-location-section">
          <div>
            <span className="sd-section-label">VISIT OUR SHOP</span>
            <h2>Shop Location</h2>
            <p>
              {shop.address || "Address not available"}
              {shop.city ? `, ${shop.city}` : ""}
            </p>
          </div>

          {shop.latitude != null && shop.longitude != null ? (
            <div className="sd-map-preview">
              <span>📍</span>
              <p>{shop.shopName}</p>
              <button
                onClick={() =>
                  window.open(
                    `https://www.google.com/maps?q=${shop.latitude},${shop.longitude}`,
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
              >
                Open in Google Maps →
              </button>
            </div>
          ) : (
            <p className="sd-no-location">
              Exact shop coordinates have not been added yet.
            </p>
          )}
        </section>
      </main>

      <footer className="sd-footer">
        <h2>Sale<span>Buy</span></h2>
        <p>Your marketplace. Your choice. Your SaleBuy.</p>
        <button onClick={() => window.location.href = "/"}>
          Back to Homepage
        </button>
      </footer>
    </div>
  );
}

export default ShopDetails;
