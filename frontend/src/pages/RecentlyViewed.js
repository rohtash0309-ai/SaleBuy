
import React, { useEffect, useState } from "react";
import "./RecentlyViewed.css";

function RecentlyViewed() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    const savedProducts = JSON.parse(
      localStorage.getItem("salebuyRecentlyViewed") || "[]"
    );

    setProducts(Array.isArray(savedProducts) ? savedProducts : []);
  }, []);

  const removeProduct = (productId) => {
    const updatedProducts = products.filter(
      (product) => String(product.id) !== String(productId)
    );

    setProducts(updatedProducts);

    localStorage.setItem(
      "salebuyRecentlyViewed",
      JSON.stringify(updatedProducts)
    );
  };

  const clearHistory = () => {
    setProducts([]);
    localStorage.removeItem("salebuyRecentlyViewed");
  };

  return (
    <div className="recently-viewed-page">
      <header className="recently-viewed-header">
        <h1>Recently Viewed Products 👀</h1>
        <p>Products you have explored recently.</p>

        <button
          onClick={() => {
            window.location.href = "/?page=dashboard";
          }}
        >
          Continue Shopping
        </button>
      </header>

      {products.length === 0 ? (
        <div className="recently-empty">
          <h2>No Recently Viewed Products</h2>
          <p>Explore products and they will appear here.</p>
        </div>
      ) : (
        <>
          <div className="recently-actions">
            <h2>Your Browsing History ({products.length})</h2>

            <button onClick={clearHistory}>
              Clear History
            </button>
          </div>

          <div className="recently-grid">
            {products.map((product) => (
              <div className="recently-card" key={product.id}>
                <img
                  src={
                    product.imageUrl ||
                    "/product-placeholder.svg"
                  }
                  alt={product.productName}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src =
                      "/product-placeholder.svg";
                  }}
                />

                <h3>{product.productName}</h3>

                <h4>₹{product.price}</h4>

                <p>
                  Category: {product.category || "Not specified"}
                </p>

                <button
                  className="recently-view-button"
                  onClick={() => {
                    window.location.href =
                      `/?page=product-details&id=${product.id}`;
                  }}
                >
                  View Product
                </button>

                <button
                  className="recently-remove-button"
                  onClick={() => removeProduct(product.id)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default RecentlyViewed;
