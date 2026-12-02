
import { useEffect, useState } from "react";
import "./SellerShopReviews.css";

const API = "https://salebuy-z53f.onrender.com";

function SellerShopReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [editingIds, setEditingIds] = useState([]);
  const [savingId, setSavingId] = useState(null);

  const token = localStorage.getItem("salebuyToken");
  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );

  const loadReviews = async () => {
    if (!token) {
      setError("Please login with your seller account.");
      setLoading(false);
      return;
    }

    try {
      setError("");

      const response = await fetch(`${API}/api/shop-reviews/seller`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        throw new Error("Your session has expired. Please login again.");
      }

      if (response.status === 403) {
        throw new Error("Only sellers can access shop reviews.");
      }

      if (!response.ok) {
        throw new Error("Unable to load shop reviews.");
      }

      const data = await response.json();
      const reviewList = Array.isArray(data) ? data : [];

      setReviews(reviewList);

      const drafts = {};
      reviewList.forEach((review) => {
        drafts[review.id] = review.sellerReply || "";
      });
      setReplyDrafts(drafts);
    } catch (err) {
      console.error("Seller shop reviews error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const groupedShops = reviews.reduce((groups, review) => {
    const key = String(review.shopId);

    if (!groups[key]) {
      groups[key] = {
        shopId: review.shopId,
        shopName: review.shopName || "My Shop",
        reviews: []
      };
    }

    groups[key].reviews.push(review);
    return groups;
  }, {});

  const shopGroups = Object.values(groupedShops);

  const totalReviews = reviews.length;

  const overallAverage = totalReviews
    ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) /
      totalReviews
    : 0;

  const repliedCount = reviews.filter(
    (review) => review.sellerReply?.trim()
  ).length;

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const updateDraft = (reviewId, value) => {
    setReplyDrafts((previous) => ({
      ...previous,
      [reviewId]: value
    }));
  };

  const toggleEdit = (review) => {
    setReplyDrafts((previous) => ({
      ...previous,
      [review.id]: review.sellerReply || ""
    }));

    setEditingIds((previous) =>
      previous.includes(review.id)
        ? previous.filter((id) => id !== review.id)
        : [...previous, review.id]
    );

    setMessage("");
    setError("");
  };

  const saveReply = async (reviewId) => {
    const sellerReply = (replyDrafts[reviewId] || "").trim();

    if (!sellerReply) {
      setError("Please write a reply before saving.");
      return;
    }

    if (sellerReply.length > 1000) {
      setError("Your reply cannot exceed 1000 characters.");
      return;
    }

    setSavingId(reviewId);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/api/shop-reviews/${reviewId}/reply`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ sellerReply })
        }
      );

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(responseText || "Unable to save seller reply.");
      }

      const updatedReview = JSON.parse(responseText);

      setReviews((previous) =>
        previous.map((review) =>
          review.id === reviewId ? updatedReview : review
        )
      );

      setReplyDrafts((previous) => ({
        ...previous,
        [reviewId]: updatedReview.sellerReply || sellerReply
      }));

      setEditingIds((previous) =>
        previous.filter((id) => id !== reviewId)
      );

      setMessage("Your reply has been saved successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="ssr-page">

      {/* HEADER */}
      <header className="ssr-header">
        <a href="/?page=seller" className="ssr-brand">
          Sale<span>Buy</span>
        </a>

        <div className="ssr-header-right">
          <div className="ssr-seller-info">
            <strong>{user?.name || "Seller"}</strong>
            <span>Seller Account</span>
          </div>

          <button
            onClick={() => window.location.href = "/?page=seller"}
          >
            Dashboard
          </button>
        </div>
      </header>

      <main className="ssr-container">

        {/* BREADCRUMB */}
        <div className="ssr-breadcrumb">
          <a href="/?page=seller">Dashboard</a>
          <span>/</span>
          <strong>Shop Reviews</strong>
        </div>

        {/* PAGE TITLE */}
        <section className="ssr-page-heading">
          <div>
            <span className="ssr-eyebrow">CUSTOMER EXPERIENCE</span>
            <h1>Shop Reviews & Replies</h1>
            <p>
              Read customer feedback and respond to reviews of your shops.
            </p>
          </div>

          <button
            className="ssr-refresh"
            onClick={loadReviews}
            disabled={loading}
          >
            ↻ Refresh Reviews
          </button>
        </section>

        {/* SUMMARY */}
        <section className="ssr-summary-grid">
          <div className="ssr-summary-card">
            <span className="ssr-summary-icon">💬</span>
            <div>
              <strong>{totalReviews}</strong>
              <p>Total Shop Reviews</p>
            </div>
          </div>

          <div className="ssr-summary-card">
            <span className="ssr-summary-icon">⭐</span>
            <div>
              <strong>{overallAverage.toFixed(1)} / 5</strong>
              <p>Average Rating</p>
            </div>
          </div>

          <div className="ssr-summary-card">
            <span className="ssr-summary-icon">↩️</span>
            <div>
              <strong>{repliedCount}</strong>
              <p>Replies Sent</p>
            </div>
          </div>

          <div className="ssr-summary-card">
            <span className="ssr-summary-icon">⏳</span>
            <div>
              <strong>{totalReviews - repliedCount}</strong>
              <p>Awaiting Reply</p>
            </div>
          </div>
        </section>

        {message && (
          <div className="ssr-success">{message}</div>
        )}

        {error && (
          <div className="ssr-error">{error}</div>
        )}

        {/* REVIEW CONTENT */}
        {loading ? (
          <div className="ssr-empty">
            <h2>Loading Shop Reviews...</h2>
            <p>Please wait while we load your customer feedback.</p>
          </div>
        ) : error && reviews.length === 0 ? (
          <div className="ssr-empty">
            <h2>Unable to Load Reviews</h2>
            <p>{error}</p>
            <button onClick={loadReviews}>Try Again</button>
          </div>
        ) : reviews.length === 0 ? (
          <div className="ssr-empty">
            <span>⭐</span>
            <h2>No Shop Reviews Yet</h2>
            <p>
              Customer reviews for your shop will appear here.
            </p>
          </div>
        ) : (
          shopGroups.map((group) => {
            const average =
              group.reviews.reduce(
                (sum, review) => sum + Number(review.rating || 0),
                0
              ) / group.reviews.length;

            return (
              <section className="ssr-shop-group" key={group.shopId}>

                <div className="ssr-shop-heading">
                  <div className="ssr-shop-icon">🏪</div>

                  <div>
                    <span>YOUR SHOP</span>
                    <h2>{group.shopName}</h2>
                    <p>
                      {group.reviews.length} customer review
                      {group.reviews.length !== 1 ? "s" : ""}
                    </p>
                  </div>

                  <div className="ssr-shop-rating">
                    <strong>{average.toFixed(1)}</strong>
                    <span>★★★★★</span>
                    <small>Average rating</small>
                  </div>
                </div>

                <div className="ssr-review-list">
                  {group.reviews.map((review) => {
                    const isEditing = editingIds.includes(review.id);
                    const hasReply = Boolean(review.sellerReply?.trim());

                    return (
                      <article className="ssr-review-card" key={review.id}>

                        <div className="ssr-review-top">
                          <div className="ssr-customer-avatar">
                            {(review.customerName || "C")
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div className="ssr-customer-details">
                            <strong>
                              {review.customerName || "Customer"}
                            </strong>
                            <span>{formatDate(review.createdAt)}</span>
                          </div>

                          <div className="ssr-review-rating">
                            {"★".repeat(review.rating)}
                            {"☆".repeat(5 - review.rating)}
                          </div>
                        </div>

                        <p className="ssr-review-comment">
                          {review.comment}
                        </p>

                        {hasReply && !isEditing && (
                          <div className="ssr-existing-reply">
                            <strong>↳ Your Reply</strong>
                            <p>{review.sellerReply}</p>
                            {review.sellerReplyAt && (
                              <span>
                                Replied on {formatDate(review.sellerReplyAt)}
                              </span>
                            )}
                          </div>
                        )}

                        {isEditing && (
                          <div className="ssr-reply-editor">
                            <label htmlFor={`reply-${review.id}`}>
                              {hasReply ? "Edit Your Reply" : "Write Your Reply"}
                            </label>

                            <textarea
                              id={`reply-${review.id}`}
                              rows={4}
                              maxLength={1000}
                              value={replyDrafts[review.id] || ""}
                              onChange={(event) =>
                                updateDraft(review.id, event.target.value)
                              }
                              placeholder="Write a polite response to your customer..."
                            />

                            <div className="ssr-editor-footer">
                              <span>
                                {(replyDrafts[review.id] || "").length}/1000
                              </span>

                              <div>
                                <button
                                  type="button"
                                  className="ssr-cancel-button"
                                  onClick={() => toggleEdit(review)}
                                >
                                  Cancel
                                </button>

                                <button
                                  type="button"
                                  className="ssr-save-button"
                                  disabled={savingId === review.id}
                                  onClick={() => saveReply(review.id)}
                                >
                                  {savingId === review.id
                                    ? "Saving..."
                                    : "Save Reply"}
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {!isEditing && (
                          <div className="ssr-review-actions">
                            <span className={hasReply ? "ssr-replied" : "ssr-pending"}>
                              {hasReply ? "✓ Replied" : "● Awaiting Reply"}
                            </span>

                            <button
                              type="button"
                              onClick={() => toggleEdit(review)}
                            >
                              {hasReply ? "Edit Reply" : "Reply to Customer"}
                              {" →"}
                            </button>
                          </div>
                        )}

                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })
        )}

        <footer className="ssr-footer">
          <strong>Sale<span>Buy</span></strong>
          <p>Your marketplace. Your business. Your growth.</p>
        </footer>

      </main>
    </div>
  );
}

export default SellerShopReviews;
