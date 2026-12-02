
import { useEffect, useState } from "react";
import "./AddProduct.css";

function AddProduct() {
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [category, setCategory] = useState("Grocery");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState(null);

  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );

  const sellerId = user ? user.id : null;
  const token = localStorage.getItem("salebuyToken");

  // Load seller shop
  useEffect(() => {
    if (!sellerId) {
      setMessage("Please login as a seller first.");
      setLoading(false);
      return;
    }

    fetch(`https://salebuy-z53f.onrender.com/api/shops/seller/${sellerId}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Seller shop not found.");
        }
        return response.json();
      })
      .then((data) => setShop(data))
      .catch((error) => {
        console.error("Shop loading error:", error);
        setMessage(error.message);
      })
      .finally(() => setLoading(false));
  }, [sellerId]);

  // Add product
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!shop || !shop.shopId) {
      setMessage("Your shop could not be found.");
      return;
    }

    if (
      !productName.trim() ||
      !description.trim() ||
      price === "" ||
      stock === ""
    ) {
      setMessage("Please fill in all required fields.");
      return;
    }

    if (
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      setMessage("Enter a valid price and whole-number stock.");
      return;
    }

    if (
      imageUrl.trim() &&
      !/^https?:\/\/\S+$/i.test(imageUrl.trim())
    ) {
      setMessage("Please enter a valid image URL.");
      return;
    }

    if (imageFile) {
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
      ];

      if (!allowedTypes.includes(imageFile.type)) {
        setMessage("Only JPG, PNG, and WEBP images are allowed.");
        return;
      }

      if (imageFile.size > 5 * 1024 * 1024) {
        setMessage("Image size must be 5 MB or less.");
        return;
      }
    }

    setSaving(true);

    try {
      const product = {
        productName: productName.trim(),
        description: description.trim(),
        price: Number(price),
        stock: Number(stock),
        category,
        imageUrl: imageUrl.trim(),
        available: true
      };

      const response = await fetch(
        `https://salebuy-z53f.onrender.com/api/products/shop/${encodeURIComponent(shop.shopId)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(product)
        }
      );

      if (!response.ok) {
        throw new Error("Product could not be added.");
      }

      const savedProduct = await response.json();

      // Upload image after product creation
      if (imageFile) {
        const formData = new FormData();
        formData.append("file", imageFile);

        const uploadResponse = await fetch(
          `https://salebuy-z53f.onrender.com/api/products/${savedProduct.id}/upload-image`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`
            },
            body: formData
          }
        );

        if (!uploadResponse.ok) {
          throw new Error("Product added, but image upload failed.");
        }

        const uploadData = await uploadResponse.json();
        console.log("Uploaded image:", uploadData.imageUrl);
      }

      setMessage("Product added successfully!");

      setProductName("");
      setDescription("");
      setPrice("");
      setStock("");
      setCategory("Grocery");
      setImageUrl("");
      setImageFile(null);

      const fileInput = document.getElementById("imageFile");
      if (fileInput) fileInput.value = "";

    } catch (error) {
      console.error("Product creation error:", error);
      setMessage(error.message || "Server connection failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="add-product-loading">
        <div className="loading-spinner"></div>
        <p>Loading your shop...</p>
      </div>
    );
  }

  return (
    <div className="add-product-page">
      <div className="add-product-container">

        <div className="add-product-header">
          <div>
            <span className="form-tag">SELLER PANEL</span>
            <h1>Add New Product</h1>
            <p>Create a new product and add it to your shop.</p>
          </div>

          <button
            type="button"
            className="back-dashboard-btn"
            onClick={() => {
              window.location.href = "/?page=seller";
            }}
          >
            ← Dashboard
          </button>
        </div>

        <div className="shop-info-banner">
          <div className="shop-info-icon">🏪</div>
          <div>
            <span>Your Shop</span>
            <strong>{shop ? shop.shopName : "Not available"}</strong>
          </div>
        </div>

        {message && (
          <div
            className={`product-message ${
              message.toLowerCase().includes("success")
                ? "success"
                : "error"
            }`}
            role="status"
          >
            {message}
          </div>
        )}

        <form className="add-product-form" onSubmit={handleSubmit}>

          <div className="form-section">
            <h2>📦 Product Information</h2>
            <p>Enter the basic details of your product.</p>

            <div className="form-group">
              <label htmlFor="productName">
                Product Name <span>*</span>
              </label>
              <input
                id="productName"
                type="text"
                placeholder="Enter product name"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">
                Product Description <span>*</span>
              </label>
              <textarea
                id="description"
                placeholder="Describe your product..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows="4"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="price">
                  Price (₹) <span>*</span>
                </label>
                <input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Enter price"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="stock">
                  Stock Quantity <span>*</span>
                </label>
                <input
                  id="stock"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Available quantity"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="category">
                Product Category <span>*</span>
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Grocery">Grocery</option>
                <option value="Electronics">Electronics</option>
                <option value="Petrol Pump">Petrol Pump</option>
                <option value="Construction">Construction</option>
                <option value="Paint">Paint</option>
                <option value="Printer">Printer</option>
                <option value="Plumbing">Plumbing</option>
              </select>
            </div>
          </div>

          <div className="form-section image-section">
            <h2>🖼️ Product Image</h2>
            <p>Upload a clear product image or provide an image URL.</p>

            <div className="form-group">
              <label htmlFor="imageFile">
                Upload Image (JPG, PNG, WEBP)
              </label>

              <input
                id="imageFile"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;

                  if (!file) {
                    setImageFile(null);
                    return;
                  }

                  if (file.size > 5 * 1024 * 1024) {
                    alert("Image size must be 5 MB or less.");
                    e.target.value = "";
                    setImageFile(null);
                    return;
                  }

                  if (
                    ![
                      "image/jpeg",
                      "image/png",
                      "image/webp"
                    ].includes(file.type)
                  ) {
                    alert("Please select a JPG, PNG, or WEBP image.");
                    e.target.value = "";
                    setImageFile(null);
                    return;
                  }

                  setImageFile(file);
                  setImageUrl("");
                }}
              />

              {imageFile && (
                <div className="image-preview">
                  <p>Selected: {imageFile.name}</p>
                  <img
                    src={URL.createObjectURL(imageFile)}
                    alt="Product preview"
                  />
                </div>
              )}
            </div>

            <div className="image-divider">
              <span>OR</span>
            </div>

            <div className="form-group">
              <label htmlFor="imageUrl">
                Product Image URL (Optional)
              </label>
              <input
                id="imageUrl"
                type="url"
                value={imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);

                  if (e.target.value) {
                    setImageFile(null);
                    const fileInput = document.getElementById("imageFile");
                    if (fileInput) fileInput.value = "";
                  }
                }}
                placeholder="https://example.com/product.jpg"
              />
            </div>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="submit-product-btn"
              disabled={saving || !shop}
            >
              {saving ? "Adding Product..." : "＋ Add Product"}
            </button>

            <button
              type="button"
              className="cancel-product-btn"
              onClick={() => {
                window.location.href = "/?page=seller";
              }}
            >
              Cancel
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

export default AddProduct;
