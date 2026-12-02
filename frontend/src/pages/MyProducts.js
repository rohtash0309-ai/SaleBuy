
import { useEffect, useMemo, useState } from "react";
import "./MyProducts.css";
import EditProduct from "./EditProduct";

const API = "https://salebuy-z53f.onrender.com";

function MyProducts() {
  const [products, setProducts] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [savingId, setSavingId] = useState(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("NEWEST");
  const [viewMode, setViewMode] = useState("grid");

  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );
  const sellerId = user?.id;
  const token = localStorage.getItem("salebuyToken");

  const authHeaders = {
    Authorization: `Bearer ${token}`
  };

  // LOAD SELLER PRODUCTS
  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      if (!sellerId) {
        setMessage("Please login as a seller first.");
        setLoading(false);
        return;
      }

      try {
        const shopResponse = await fetch(
          `${API}/api/shops/seller/${sellerId}`,
          { headers: authHeaders }
        );

        if (!shopResponse.ok) {
          throw new Error("Shop not found.");
        }

        const shop = await shopResponse.json();

        const productResponse = await fetch(
          `${API}/api/products/shop/${shop.shopId}`,
          { headers: authHeaders }
        );

        if (!productResponse.ok) {
          throw new Error("Products not found.");
        }

        const data = await productResponse.json();

        if (active) {
          setProducts(Array.isArray(data) ? data : []);
          setMessage("");
        }
      } catch (error) {
        console.error("Products loading failed:", error);
        if (active) setMessage(error.message || "Unable to load products.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProducts();

    return () => {
      active = false;
    };
  }, [sellerId]);

  // PRODUCT STATISTICS
  const stats = useMemo(() => {
    const total = products.length;
    const available = products.filter(
      (p) => p.available && Number(p.stock) > 0
    ).length;
    const outOfStock = products.filter(
      (p) => p.available && Number(p.stock) <= 0
    ).length;
    const unavailable = products.filter(
      (p) => !p.available
    ).length;

    return { total, available, outOfStock, unavailable };
  }, [products]);

  // CATEGORY OPTIONS
  const categories = useMemo(() => {
    return [...new Set(
      products.map((p) => p.category).filter(Boolean)
    )].sort();
  }, [products]);

  // SEARCH, FILTER AND SORT
  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (search.trim()) {
      const query = search.toLowerCase();
      result = result.filter((product) =>
        `${product.productName || ""} ${product.description || ""} ${product.category || ""}`
          .toLowerCase()
          .includes(query)
      );
    }

    if (categoryFilter !== "ALL") {
      result = result.filter(
        (p) => p.category === categoryFilter
      );
    }

    if (statusFilter === "AVAILABLE") {
      result = result.filter(
        (p) => p.available && Number(p.stock) > 0
      );
    } else if (statusFilter === "OUT_OF_STOCK") {
      result = result.filter(
        (p) => p.available && Number(p.stock) <= 0
      );
    } else if (statusFilter === "UNAVAILABLE") {
      result = result.filter((p) => !p.available);
    }

    switch (sortBy) {
      case "PRICE_LOW":
        result.sort((a, b) => Number(a.price) - Number(b.price));
        break;
      case "PRICE_HIGH":
        result.sort((a, b) => Number(b.price) - Number(a.price));
        break;
      case "STOCK":
        result.sort((a, b) => Number(b.stock) - Number(a.stock));
        break;
      case "NAME":
        result.sort((a, b) =>
          (a.productName || "").localeCompare(b.productName || "")
        );
        break;
      default:
        result.sort((a, b) => Number(b.id) - Number(a.id));
    }

    return result;
  }, [products, search, categoryFilter, statusFilter, sortBy]);

  // UPDATE PRODUCT AVAILABILITY
  const updateAvailability = async (product, available) => {
    try {
      setMessage("");

      const response = await fetch(
        `${API}/api/products/${product.id}`,
        {
          method: "PUT",
          headers: {
            ...authHeaders,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            productName: product.productName,
            description: product.description,
            price: product.price,
            stock: product.stock,
            category: product.category,
            available
          })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Unable to update product.");
      }

      const updatedProduct = await response.json();

      setProducts((current) =>
        current.map((item) =>
          item.id === updatedProduct.id ? updatedProduct : item
        )
      );

      setMessage(
        available
          ? `${product.productName} restored successfully.`
          : `${product.productName} is now unavailable.`
      );
    } catch (error) {
      console.error(error);
      setMessage(error.message || "Product update failed.");
    }
  };

  // DELETE / MARK UNAVAILABLE
  const handleDeleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove "${product.productName}"?`
    );

    if (!confirmed) return;

    await updateAvailability(product, false);
  };

  // RESTORE PRODUCT
  const handleRestoreProduct = async (product) => {
    await updateAvailability(product, true);
  };

  // CHANGE PRODUCT IMAGE
  const handleImageChange = async (product, file) => {
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Only JPG, PNG and WEBP images are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image size must be 5 MB or less.");
      return;
    }

    setMessage("");
    setUploadingId(product.id);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        `${API}/api/products/${product.id}/upload-image`,
        {
          method: "POST",
          headers: authHeaders,
          body: formData
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Image upload failed.");
      }

      const data = await response.json();

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id
            ? { ...item, imageUrl: data.imageUrl }
            : item
        )
      );

      setMessage(`Image updated for ${product.productName}.`);
    } catch (error) {
      console.error(error);
      setMessage(error.message || "Unable to update image.");
    } finally {
      setUploadingId(null);
    }
  };

  // IMAGE URL
  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return "";
    if (imageUrl.startsWith("http") || imageUrl.startsWith("data:")) {
      return imageUrl;
    }
    return `${API}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
  };

  // EDIT PRODUCT
  const handleEdit = (product) => {
    setMessage("");
    setEditingProduct({ ...product });
  };

  // SAVE PRODUCT
  const handleSaveProduct = async (updatedProduct) => {
    if (!updatedProduct) return;

    if (!updatedProduct.productName?.trim()) {
      setMessage("Product name is required.");
      return;
    }

    if (!updatedProduct.description?.trim()) {
      setMessage("Product description is required.");
      return;
    }

    if (
      !Number.isFinite(Number(updatedProduct.price)) ||
      Number(updatedProduct.price) < 0 ||
      !Number.isFinite(Number(updatedProduct.stock)) ||
      Number(updatedProduct.stock) < 0
    ) {
      setMessage("Enter valid price and stock values.");
      return;
    }

    setSavingId(updatedProduct.id);
    setMessage("");

    try {
      const response = await fetch(
        `${API}/api/products/${updatedProduct.id}`,
        {
          method: "PUT",
          headers: {
            ...authHeaders,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            productName: updatedProduct.productName.trim(),
            description: updatedProduct.description.trim(),
            price: Number(updatedProduct.price),
            stock: Number(updatedProduct.stock),
            category: updatedProduct.category
          })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to update product.");
      }

      const savedProduct = await response.json();

      setProducts((current) =>
        current.map((product) =>
          product.id === savedProduct.id ? savedProduct : product
        )
      );

      setEditingProduct(null);
      setMessage(`"${savedProduct.productName}" updated successfully.`);
    } catch (error) {
      console.error(error);
      setMessage(error.message || "Unable to update product.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="my-products-page">
      <div className="my-products-container">

        {/* HEADER */}
        <header className="my-products-header">
          <div className="my-products-heading">
            <div className="heading-icon">▣</div>
            <div>
              <span className="seller-eyebrow">SALEBUY SELLER CENTER</span>
              <h1>My Products</h1>
              <p>Manage your inventory and keep your shop updated.</p>
            </div>
          </div>

          <button
            className="back-button"
            onClick={() => {
              window.location.href = "/?page=seller";
            }}
          >
            ← Dashboard
          </button>
        </header>

        {/* MESSAGE */}
        {message && (
          <div className="products-alert" role="status" aria-live="polite">
            <span>{message}</span>
            <button onClick={() => setMessage("")} aria-label="Dismiss message">
              ×
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <section className="product-stats">
          <div className="stat-card stat-total">
            <div className="stat-icon">▣</div>
            <div>
              <span>Total Products</span>
              <strong>{stats.total}</strong>
            </div>
          </div>

          <div className="stat-card stat-available">
            <div className="stat-icon">✓</div>
            <div>
              <span>Available</span>
              <strong>{stats.available}</strong>
            </div>
          </div>

          <div className="stat-card stat-stock">
            <div className="stat-icon">!</div>
            <div>
              <span>Out of Stock</span>
              <strong>{stats.outOfStock}</strong>
            </div>
          </div>

          <div className="stat-card stat-deleted">
            <div className="stat-icon">♲</div>
            <div>
              <span>Unavailable</span>
              <strong>{stats.unavailable}</strong>
            </div>
          </div>
        </section>

        {/* SEARCH AND FILTERS */}
        <section className="product-toolbar">
          <div className="product-search">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search products by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Status</option>
            <option value="AVAILABLE">Available</option>
            <option value="OUT_OF_STOCK">Out of Stock</option>
            <option value="UNAVAILABLE">Unavailable</option>
          </select>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="NEWEST">Sort: Newest</option>
            <option value="NAME">Name: A to Z</option>
            <option value="PRICE_LOW">Price: Low to High</option>
            <option value="PRICE_HIGH">Price: High to Low</option>
            <option value="STOCK">Stock: Highest</option>
          </select>

          <div className="view-toggle">
            <button
              className={viewMode === "grid" ? "active" : ""}
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              title="Grid view"
            >
              ▦
            </button>
            <button
              className={viewMode === "list" ? "active" : ""}
              onClick={() => setViewMode("list")}
              aria-label="List view"
              title="List view"
            >
              ☷
            </button>
          </div>
        </section>

        {/* PRODUCT COUNT */}
        {!loading && (
          <div className="product-results-line">
            <strong>{filteredProducts.length} Products</strong>
            <span>Showing your shop inventory</span>
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="products-message">
            <div className="loading-spinner"></div>
            Loading your products...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="products-message empty-products">
            <div className="empty-products-icon">▣</div>
            <h2>{products.length === 0 ? "No products yet" : "No products found"}</h2>
            <p>
              {products.length === 0
                ? "Add your first product to start selling on SaleBuy."
                : "Try changing your search or filter settings."}
            </p>
            {products.length > 0 && (
              <button
                className="clear-filters-button"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("ALL");
                  setStatusFilter("ALL");
                  setSortBy("NEWEST");
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <section className={`products-grid ${viewMode === "list" ? "list-view" : ""}`}>
            {filteredProducts.map((product) => {
              const isOutOfStock = Number(product.stock) <= 0;
              const isAvailable = product.available && !isOutOfStock;

              return (
                <article className="product-card" key={product.id}>
                  {/* IMAGE */}
                  <div className="product-image-container">
                    {product.imageUrl ? (
                      <img
                        src={getImageUrl(product.imageUrl)}
                        alt={product.productName}
                        className="product-image"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : null}

                    {!product.imageUrl && (
                      <div className="no-product-image">▣</div>
                    )}

                    <span
                      className={`product-status ${
                        !product.available
                          ? "unavailable"
                          : isOutOfStock
                            ? "out-of-stock"
                            : "available"
                      }`}
                    >
                      {!product.available
                        ? "Unavailable"
                        : isOutOfStock
                          ? "Out of Stock"
                          : "Available"}
                    </span>

                    <span className="product-id">#{product.id}</span>
                  </div>

                  {/* CHANGE IMAGE */}
                  <div className="image-upload-row">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      id={`image-${product.id}`}
                      className="hidden-file-input"
                      disabled={uploadingId !== null}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) handleImageChange(product, file);
                        event.target.value = "";
                      }}
                    />

                    <button
                      type="button"
                      className="change-image-button"
                      disabled={uploadingId !== null}
                      onClick={() =>
                        document.getElementById(`image-${product.id}`)?.click()
                      }
                    >
                      {uploadingId === product.id
                        ? "Uploading..."
                        : "↥ Change Image"}
                    </button>
                  </div>

                  {/* DETAILS */}
                  <div className="product-content">
                    <div className="product-title-row">
                      <div>
                        <span className="product-category-label">
                          {product.category || "General"}
                        </span>
                        <h2>{product.productName}</h2>
                      </div>
                    </div>

                    <p className="product-description">
                      {product.description || "No description available."}
                    </p>

                    {/* PRODUCT INFORMATION */}
                    <div className="product-info">
                      <div className="product-info-item">
                        <span>Price</span>
                        <strong>₹{Number(product.price).toLocaleString("en-IN")}</strong>
                      </div>

                      <div className="product-info-item">
                        <span>Stock</span>
                        <strong className={isOutOfStock ? "stock-zero" : ""}>
                          {product.stock}
                        </strong>
                      </div>

                      <div className="product-info-item">
                        <span>Category</span>
                        <strong>{product.category || "General"}</strong>
                      </div>
                    </div>

                    {/* ACTIONS */}
                    <div className="product-actions">
                      <button
                        type="button"
                        className="product-action edit-action"
                        onClick={() => handleEdit(product)}
                        disabled={savingId !== null}
                      >
                        ✎ Edit
                      </button>

                      {product.available ? (
                        <button
                          type="button"
                          className="product-action delete-action"
                          onClick={() => handleDeleteProduct(product)}
                          disabled={savingId !== null}
                        >
                          ♲ Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="product-action restore-action"
                          onClick={() => handleRestoreProduct(product)}
                          disabled={savingId !== null}
                        >
                          ↻ Restore
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* EDIT PRODUCT MODAL */}
        {editingProduct && (
          <EditProduct
            product={editingProduct}
            onClose={() => setEditingProduct(null)}
            onSave={handleSaveProduct}
            saving={savingId === editingProduct.id}
          />
        )}
      </div>
    </div>
  );
}

export default MyProducts;
