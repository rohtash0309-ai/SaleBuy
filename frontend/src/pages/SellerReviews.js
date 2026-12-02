
import { useEffect, useState } from "react";
import "./SellerReviews.css";

const API = "https://salebuy-z53f.onrender.com";

function SellerReviews() {
  const [reviews, setReviews] = useState([]);
  const [replies, setReplies] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState("");

  const token = localStorage.getItem("salebuyToken");

  const loadReviews = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/api/reviews/seller`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to load reviews. Please login again.");
      }

      const data = await response.json();
      setReviews(data);

      const existingReplies = {};
      data.forEach((review) => {
        existingReplies[review.id] = review.sellerReply || "";
      });

      setReplies(existingReplies);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      setError("Please login with your seller account.");
      setLoading(false);
      return;
    }

    loadReviews();
  }, []);

  const handleReply = async (reviewId) => {
    const reply = replies[reviewId]?.trim();

    if (!reply) {
      alert("Please write a reply first.");
      return;
    }

    try {
      setSaving(reviewId);

      const response = await fetch(
        `${API}/api/reviews/${reviewId}/reply`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            sellerReply: reply,
          }),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Failed to save reply.");
      }

      const updatedReview = await response.json();

      setReviews((previous) =>
        previous.map((review) =>
          review.id === reviewId ? updatedReview : review
        )
      );

      setReplies((previous) => ({
        ...previous,
        [reviewId]: updatedReview.sellerReply || "",
      }));

      alert("Seller reply saved successfully!");
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="seller-reviews-page">

      <header className="seller-reviews-header">
        <div>
          <h1>⭐ Customer Reviews</h1>
          <p>Read customer feedback and manage your replies.</p>
        </div>

        <button
          onClick={() => {
            window.location.href = "/?page=seller";
          }}
        >
          Back to Dashboard
        </button>
      </header>

      <main className="seller-reviews-content">

        <div className="seller-reviews-summary">
          <h2>{reviews.length} Customer Reviews</h2>
          <p>Feedback received for products in your shop.</p>
        </div>

        {loading && <p>Loading reviews...</p>}

        {!loading && error && (
          <div className="seller-reviews-error">
            {error}
          </div>
        )}

        {!loading && !error && reviews.length === 0 && (
          <div className="seller-reviews-empty">
            <h3>No Reviews Yet</h3>
            <p>Customer reviews will appear here when customers review your products.</p>
          </div>
        )}

        {!loading && !error && reviews.map((review) => (
          <article className="seller-review-card" key={review.id}>

            <div className="seller-review-top">
              <div>
                <h3>{review.customerName || "Customer"}</h3>
                <span>Product ID: {review.productId}</span>
              </div>

              <span className="seller-review-date">
                {review.createdAt
                  ? new Date(review.createdAt).toLocaleDateString()
                  : ""}
              </span>
            </div>

            <div className="seller-review-stars">
              {"★".repeat(review.rating)}
              {"☆".repeat(5 - review.rating)}
              <span>{review.rating}/5</span>
            </div>

            <p className="seller-review-comment">
              {review.comment}
            </p>

            {review.sellerReply && (
              <div className="seller-existing-reply">
                <strong>Your previous reply</strong>
                <p>{review.sellerReply}</p>

                {review.sellerReplyAt && (
                  <small>
                    Replied on:{" "}
                    {new Date(review.sellerReplyAt).toLocaleString()}
                  </small>
                )}
              </div>
            )}

            <div className="seller-reply-section">
              <label>
                {review.sellerReply ? "Edit Your Reply" : "Write a Reply"}
              </label>

              <textarea
                value={replies[review.id] || ""}
                onChange={(e) =>
                  setReplies((previous) => ({
                    ...previous,
                    [review.id]: e.target.value,
                  }))
                }
                placeholder="Write a helpful response to your customer..."
                maxLength={1000}
              />

              <div className="seller-reply-footer">
                <small>
                  {(replies[review.id] || "").length}/1000 characters
                </small>

                <button
                  onClick={() => handleReply(review.id)}
                  disabled={saving === review.id}
                >
                  {saving === review.id
                    ? "Saving..."
                    : review.sellerReply
                    ? "Update Reply"
                    : "Send Reply"}
                </button>
              </div>
            </div>

          </article>
        ))}

      </main>
    </div>
  );
}

export default SellerReviews;
