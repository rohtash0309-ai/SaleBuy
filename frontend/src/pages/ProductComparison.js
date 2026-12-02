
import React, { useEffect, useState } from "react";
import "./ProductComparison.css";

function ProductComparison() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadComparison = async () => {
    try {
      const savedIds = JSON.parse(
        localStorage.getItem("salebuyCompare") || "[]"
      );

      if (!Array.isArray(savedIds) || savedIds.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }

      const response = await fetch(
        "https://salebuy-z53f.onrender.com/api/products/filter"
      );

      if (!response.ok) {
        throw new Error("Unable to load products.");
      }

      const data = await response.json();

      const selectedProducts = data.filter((product) =>
        savedIds.some((id) => String(id) === String(product.id))
      );

      setProducts(selectedProducts);
    } catch (err) {
      console.error("Comparison loading failed:", err);
      setError("Unable to load comparison. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComparison();
  }, []);

  const removeProduct = (productId) => {
    const updatedProducts = products.filter(
      (product) => String(product.id) !== String(productId)
    );

    setProducts(updatedProducts);

    localStorage.setItem(
      "salebuyCompare",
      JSON.stringify(updatedProducts.map((product) => product.id))
    );
  };

  const clearComparison = () => {
    setProducts([]);
    localStorage.removeItem("salebuyCompare");
  };

  if (loading) {
    return (
      <div className="comparison-page">
        <h2>Loading comparison...</h2>
      </div>
    );
  }

  return (
    <div className="comparison-page">
      <header className="comparison-header">
        <h1>Compare Products ⚖️</h1>
        <p>Compare products before making your purchase.</p>

        <button
          onClick={() => {
            window.location.href = "/?page=dashboard";
          }}
        >
          Continue Shopping
        </button>
      </header>

      {error ? (
        <div className="comparison-empty">
          <h2>{error}</h2>
        </div>
      ) : products.length === 0 ? (
        <div className="comparison-empty">
          <h2>No Products Selected</h2>
          <p>Go to the dashboard and select products to compare.</p>

          <button
            onClick={() => {
              window.location.href = "/?page=dashboard";
            }}
          >
            Explore Products
          </button>
        </div>
      ) : (
        <>
          <div className="comparison-actions">
            <h2>Selected Products ({products.length}/3)</h2>

            <button onClick={clearComparison}>
              Clear All
            </button>
          </div>

          <div className="comparison-table-wrapper">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th>Product Details</th>

                  {products.map((product) => (
                    <th key={product.id}>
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

                      <button
                        className="comparison-remove"
                        onClick={() => removeProduct(product.id)}
                      >
                        Remove
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                <tr>
                  <td>Price</td>
                  {products.map((product) => (
                    <td key={product.id}>
                      ₹{product.price}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td>Category</td>
                  {products.map((product) => (
                    <td key={product.id}>
                      {product.category || "Not specified"}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td>Shop Name</td>
                  {products.map((product) => (
                    <td key={product.id}>
                      {product.shop?.shopName || "Not available"}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td>Available Stock</td>
                  {products.map((product) => (
                    <td key={product.id}>
                      {product.stock > 0
                        ? `${product.stock} available`
                        : "Out of Stock"}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td>Description</td>
                  {products.map((product) => (
                    <td key={product.id}>
                      {product.description || "No description"}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td>Action</td>
                  {products.map((product) => (
                    <td key={product.id}>
                      <button
                        className="comparison-view-button"
                        onClick={() => {
                          window.location.href =
                            `/?page=product-details&id=${product.id}`;
                        }}
                      >
                        View Product
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default ProductComparison;
