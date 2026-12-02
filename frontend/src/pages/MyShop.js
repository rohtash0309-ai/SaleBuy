
import { useEffect, useState } from "react";
import "./MyShop.css";

const API = "https://salebuy-z53f.onrender.com";

function MyShop() {
  const [shop, setShop] = useState(null);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");

  const [formData, setFormData] = useState({
    shopName: "",
    category: "",
    address: "",
    city: "",
    phone: "",
    description: ""
  });

  const user = JSON.parse(localStorage.getItem("salebuyUser") || "null");
  const sellerId = user ? user.id : null;
  const token = localStorage.getItem("salebuyToken");

  // Get image URL
  const getImageUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http") || url.startsWith("data:")) {
      return url;
    }
    return `${API}${url}`;
  };

  // Load seller shop
  useEffect(() => {
    if (!sellerId) {
      setMessage("Seller not logged in.");
      return;
    }

    fetch(`${API}/api/shops/seller/${sellerId}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Shop not found.");
        }
        return response.json();
      })
      .then((data) => {
        setShop(data);
        setFormData({
          shopName: data.shopName || "",
          category: data.category || "",
          address: data.address || "",
          city: data.city || "",
          phone: data.phone || "",
          description: data.description || ""
        });
      })
      .catch((error) => {
        console.error("Shop loading failed:", error);
        setMessage("Unable to load shop.");
      });
  }, [sellerId]);

  // Start editing
  const handleEdit = () => {
    setFormData({
      shopName: shop.shopName || "",
      category: shop.category || "",
      address: shop.address || "",
      city: shop.city || "",
      phone: shop.phone || "",
      description: shop.description || ""
    });

    setMessage("");
    setEditing(true);
  };

  // Handle form changes
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value
    }));
  };

  // Cancel editing
  const handleCancel = () => {
    setFormData({
      shopName: shop.shopName || "",
      category: shop.category || "",
      address: shop.address || "",
      city: shop.city || "",
      phone: shop.phone || "",
      description: shop.description || ""
    });

    setEditing(false);
    setMessage("");
  };

  // Save shop details
  const handleSave = async (event) => {
    event.preventDefault();

    if (
      !formData.shopName.trim() ||
      !formData.category.trim() ||
      !formData.address.trim() ||
      !formData.city.trim() ||
      !formData.phone.trim()
    ) {
      setMessage("Please fill all required shop details.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      const response = await fetch(
        `${API}/api/shops/${shop.shopId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            shopName: formData.shopName.trim(),
            category: formData.category.trim(),
            address: formData.address.trim(),
            city: formData.city.trim(),
            phone: formData.phone.trim(),
            description: formData.description.trim()
          })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Shop could not be updated.");
      }

      const updatedShop = await response.json();

      setShop(updatedShop);
      setEditing(false);
      setMessage("Shop details saved successfully.");
    } catch (error) {
      console.error("Shop update failed:", error);
      setMessage(error.message || "Unable to update shop.");
    } finally {
      setSaving(false);
    }
  };

  // Upload logo or banner
  const handleImageUpload = async (event, type) => {
    const file = event.target.files[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      setMessage("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image size must be 5 MB or less.");
      event.target.value = "";
      return;
    }

    try {
      setUploading(type);
      setMessage("");

      const uploadData = new FormData();
      uploadData.append("file", file);

      const response = await fetch(
        `${API}/api/shops/${shop.shopId}/upload-image?type=${type}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: uploadData
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Image upload failed.");
      }

      const result = await response.json();

      setShop((current) => ({
        ...current,
        [type === "logo" ? "logoUrl" : "bannerUrl"]: result.imageUrl
      }));

      setMessage(
        type === "logo"
          ? "Shop logo uploaded successfully."
          : "Shop banner uploaded successfully."
      );
    } catch (error) {
      console.error("Image upload failed:", error);
      setMessage(error.message || "Unable to upload image.");
    } finally {
      setUploading("");
      event.target.value = "";
    }
  };

  if (!shop) {
    return (
      <div className="my-shop-page">
        <div className="shop-message">
          {message || "Loading your shop..."}
        </div>
      </div>
    );
  }

  return (
    <div className="my-shop-page">
      <div className="my-shop-container">

        {/* PAGE HEADER */}
        <div className="my-shop-header">
          <div>
            <span className="shop-eyebrow">SELLER STUDIO</span>
            <h1>Customize Your Shop</h1>
            <p>Make your shop unique and attractive to customers.</p>
          </div>

          <button
            className="back-button"
            onClick={() => {
              window.location.href = "/?page=seller";
            }}
          >
            ← Dashboard
          </button>
        </div>

        {/* MESSAGE */}
        {message && (
          <div className={
            message.toLowerCase().includes("successfully")
              ? "shop-alert success"
              : "shop-alert error"
          }>
            {message}
          </div>
        )}

        {/* COVER IMAGE */}
        <section className="customization-card">
          <div className="section-heading">
            <div>
              <span className="section-number">01</span>
              <h2>Shop Cover Image</h2>
            </div>
            <span className="section-note">Recommended: 1600 × 500 px</span>
          </div>

          <div className="cover-upload-area">
            {shop.bannerUrl ? (
              <img
                src={getImageUrl(shop.bannerUrl)}
                alt="Shop cover"
                className="cover-preview-image"
              />
            ) : (
              <div className="cover-placeholder">
                <span>✦</span>
                <h3>Your shop cover goes here</h3>
                <p>Upload a beautiful banner to welcome customers.</p>
              </div>
            )}

            <label className="upload-button cover-upload-button">
              {uploading === "banner" ? "Uploading..." : "↑ Upload Cover"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                disabled={!!uploading}
                onChange={(event) => handleImageUpload(event, "banner")}
              />
            </label>
          </div>
        </section>

        {/* LOGO AND BRANDING */}
        <section className="customization-card">
          <div className="section-heading">
            <div>
              <span className="section-number">02</span>
              <h2>Shop Branding</h2>
            </div>
            <span className="section-note">Your shop identity</span>
          </div>

          <div className="branding-content">
            <div className="logo-upload-area">
              {shop.logoUrl ? (
                <img
                  src={getImageUrl(shop.logoUrl)}
                  alt="Shop logo"
                  className="shop-logo-preview"
                />
              ) : (
                <div className="logo-placeholder">🏪</div>
              )}

              <label className="upload-button">
                {uploading === "logo" ? "Uploading..." : "↑ Upload Logo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  disabled={!!uploading}
                  onChange={(event) => handleImageUpload(event, "logo")}
                />
              </label>

              <p>Square image recommended. Maximum 5 MB.</p>
            </div>

            <div className="branding-info">
              <h3>{shop.shopName}</h3>
              <p>{shop.category || "Shop Category"}</p>
              <p>
                {shop.city || "Your City"}, India
              </p>
              <span className={
                shop.active ? "shop-status active" : "shop-status inactive"
              }>
                {shop.active ? "● Active Shop" : "● Inactive Shop"}
              </span>
            </div>
          </div>
        </section>

        {/* SHOP INFORMATION */}
        <section className="customization-card">
          <div className="section-heading">
            <div>
              <span className="section-number">03</span>
              <h2>Shop Information</h2>
            </div>

            {!editing && (
              <button className="edit-button" onClick={handleEdit}>
                ✎ Edit Details
              </button>
            )}
          </div>

          {editing ? (
            <form onSubmit={handleSave}>
              <div className="shop-form-grid">

                <div className="form-group">
                  <label>Shop Name *</label>
                  <input
                    name="shopName"
                    value={formData.shopName}
                    onChange={handleChange}
                    disabled={saving}
                    required
                    placeholder="Enter shop name"
                  />
                </div>

                <div className="form-group">
                  <label>Category *</label>
                  <input
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    disabled={saving}
                    required
                    placeholder="e.g. Electronics"
                  />
                </div>

                <div className="form-group">
                  <label>Phone Number *</label>
                  <input
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    disabled={saving}
                    required
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="form-group">
                  <label>City *</label>
                  <input
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    disabled={saving}
                    required
                    placeholder="Enter city"
                  />
                </div>

                <div className="form-group full-width">
                  <label>Shop Address *</label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    disabled={saving}
                    required
                    rows="3"
                    placeholder="Enter complete shop address"
                  />
                </div>

                <div className="form-group full-width">
                  <label>About Your Shop</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    disabled={saving}
                    rows="4"
                    maxLength={1000}
                    placeholder="Tell customers about your shop, products and services..."
                  />
                  <span className="character-count">
                    {formData.description.length}/1000 characters
                  </span>
                </div>

              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-button"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "✓ Save Changes"}
                </button>
              </div>
            </form>
          ) : (
            <div className="shop-information-grid">
              <div className="information-item">
                <span>Shop Name</span>
                <strong>{shop.shopName}</strong>
              </div>

              <div className="information-item">
                <span>Category</span>
                <strong>{shop.category || "Not added"}</strong>
              </div>

              <div className="information-item">
                <span>Phone</span>
                <strong>{shop.phone || "Not added"}</strong>
              </div>

              <div className="information-item">
                <span>City</span>
                <strong>{shop.city || "Not added"}</strong>
              </div>

              <div className="information-item full-width">
                <span>Address</span>
                <strong>{shop.address || "Not added"}</strong>
              </div>

              <div className="information-item full-width">
                <span>About Your Shop</span>
                <strong className="description-text">
                  {shop.description || "No shop description added yet."}
                </strong>
              </div>

              <div className="information-item">
                <span>Seller</span>
                <strong>{shop.seller?.name || user?.name || "Seller"}</strong>
              </div>

              <div className="information-item">
                <span>Shop ID</span>
                <strong>{shop.shopId}</strong>
              </div>
            </div>
          )}
        </section>

        {/* LIVE CUSTOMER PREVIEW */}
        <section className="customization-card">
          <div className="section-heading">
            <div>
              <span className="section-number">04</span>
              <h2>Customer Preview</h2>
            </div>
            <span className="preview-label">LIVE PREVIEW</span>
          </div>

          <div className="customer-preview">
            <div className="customer-cover">
              {shop.bannerUrl ? (
                <img
                  src={getImageUrl(shop.bannerUrl)}
                  alt="Shop banner preview"
                />
              ) : (
                <div className="customer-cover-empty">
                  Your shop banner will appear here
                </div>
              )}
            </div>

            <div className="customer-preview-content">
              <div className="customer-logo">
                {shop.logoUrl ? (
                  <img
                    src={getImageUrl(shop.logoUrl)}
                    alt="Shop logo preview"
                  />
                ) : (
                  <span>🏪</span>
                )}
              </div>

              <div className="customer-preview-title">
                <h3>{editing ? formData.shopName : shop.shopName}</h3>
                <p>
                  {editing ? formData.category : shop.category}
                </p>
              </div>

              <span className="preview-active">● Active</span>

              <p className="customer-description">
                {editing
                  ? formData.description || "Your shop description will appear here."
                  : shop.description || "Your shop description will appear here."}
              </p>

              <div className="customer-preview-details">
                <span>📍 {editing ? formData.city : shop.city}</span>
                <span>☎ {editing ? formData.phone : shop.phone}</span>
              </div>
            </div>
          </div>

          <p className="preview-help">
            This preview shows your shop branding and information. Product
            listings are displayed separately on your customer-facing shop page.
          </p>
        </section>

        {/* BOTTOM ACTION */}
        <div className="shop-bottom-actions">
          <button
            className="back-button"
            onClick={() => {
              window.location.href = "/?page=seller";
            }}
          >
            ← Back to Dashboard
          </button>
        </div>

      </div>
    </div>
  );
}

export default MyShop;
