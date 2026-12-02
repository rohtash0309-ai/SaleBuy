
import React, { useEffect, useState } from "react";
import "./Wishlist.css";

function Wishlist() {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const user = JSON.parse(localStorage.getItem("salebuyUser"));

  const fetchWishlist = async () => {
    if (!user?.id) {
      setMessage("Please login to view your wishlist.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `https://salebuy-z53f.onrender.com/api/wishlist/${user.id}`
      );

      if (!response.ok) throw new Error("Unable to load wishlist");

      const data = await response.json();
      setWishlist(data);
    } catch (error) {
      setMessage("Unable to load wishlist. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishlist();
  }, []);

  const removeFromWishlist = async (productId) => {
    try {
      const response = await fetch(
        `https://salebuy-z53f.onrender.com/api/wishlist/remove?userId=${user.id}&productId=${productId}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Unable to remove product");
        return;
      }

      setWishlist((previous) =>
        previous.filter((item) => item.productId !== productId)
      );

      alert("Product removed from wishlist");
    } catch (error) {
      alert("Something went wrong");
    }
  };

  const moveToCart = async (productId) => {
    try {
      const response = await fetch(
        `https://salebuy-z53f.onrender.com/api/cart/add?userId=${user.id}&productId=${productId}&quantity=1`,
        { method: "POST" }
      );

      if (!response.ok) {
        const data = await response.json();
        alert(data.message || "Unable to add product to cart");
        return;
      }

      await removeFromWishlist(productId);
    } catch (error) {
      alert("Unable to move product to cart");
    }
  };

  if (loading) {
    return <div className="wishlist-page">Loading wishlist...</div>;
  }

  return (
    <div className="wishlist-page">
      <div className="wishlist-header">
        <h1>My Wishlist ❤️</h1>
        <p>Your favourite products in one place</p>
      </div>

      {message && <p className="wishlist-message">{message}</p>}

      {!message && wishlist.length === 0 ? (
        <div className="empty-wishlist">
          <h2>Your Wishlist is Empty ❤️</h2>
          <p>Save products you love and find them here later.</p>
        </div>
      ) : (
        <div className="wishlist-grid">
          {wishlist.map((item) => (
            <div className="wishlist-card" key={item.id}>
              <img
                src={item.imageUrl}
                alt={item.productName}
                className="wishlist-image"
              />

              <div className="wishlist-details">
                <h3>{item.productName}</h3>
                <h4>₹{item.price}</h4>

                <button
                  className="wishlist-cart-btn"
                  onClick={() => moveToCart(item.productId)}
                >
                  Move to Cart
                </button>

                <button
                  className="wishlist-remove-btn"
                  onClick={() => removeFromWishlist(item.productId)}
                >
                  Remove ❤️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Wishlist;
