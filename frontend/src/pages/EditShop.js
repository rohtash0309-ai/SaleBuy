import { useEffect, useState } from "react";

function EditShop({ shop, onClose, onUpdated }) {

  const [formData, setFormData] = useState({
    shopName: "",
    category: "",
    phone: "",
    city: "",
    address: "",
    active: true
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {

    if (shop) {
      setFormData({
        shopName: shop.shopName || "",
        category: shop.category || "",
        phone: shop.phone || "",
        city: shop.city || "",
        address: shop.address || "",
        active: shop.active ?? true
      });
    }

  }, [shop]);

  const handleChange = (event) => {

    const { name, value, type, checked } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value
    }));

  };

  const handleSubmit = async (event) => {

    event.preventDefault();

    if (!formData.shopName.trim()) {
      setMessage("Shop name is required.");
      return;
    }

    if (!formData.category.trim()) {
      setMessage("Category is required.");
      return;
    }

    if (!formData.phone.trim()) {
      setMessage("Phone is required.");
      return;
    }

    if (!formData.city.trim()) {
      setMessage("City is required.");
      return;
    }

    if (!formData.address.trim()) {
      setMessage("Address is required.");
      return;
    }

    try {

      setSaving(true);
      setMessage("");

      const response = await fetch(
        `https://salebuy-z53f.onrender.com/api/shops/${shop.shopId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            shopName: formData.shopName.trim(),
            category: formData.category.trim(),
            phone: formData.phone.trim(),
            city: formData.city.trim(),
            address: formData.address.trim(),
            active: formData.active
          })
        }
      );

      if (!response.ok) {

        const errorText = await response.text();

        throw new Error(
          errorText || "Shop could not be updated."
        );
      }

      const updatedShop = await response.json();

      onUpdated(updatedShop);

      onClose();

    } catch (error) {

      console.error("Update shop failed:", error);

      setMessage(
        error.message || "Unable to update shop."
      );

    } finally {

      setSaving(false);

    }

  };

  if (!shop) {
    return null;
  }

  return (

    <div style={styles.overlay}>

      <div style={styles.modal}>

        <div style={styles.header}>

          <h2>Edit Shop</h2>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            style={styles.closeButton}
          >
            ×
          </button>

        </div>

        {message && (
          <div style={styles.error}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <label>Shop Name</label>

          <input
            type="text"
            name="shopName"
            value={formData.shopName}
            onChange={handleChange}
            disabled={saving}
          />

          <label>Category</label>

          <input
            type="text"
            name="category"
            value={formData.category}
            onChange={handleChange}
            disabled={saving}
          />

          <label>Phone</label>

          <input
            type="text"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            disabled={saving}
          />

          <label>City</label>

          <input
            type="text"
            name="city"
            value={formData.city}
            onChange={handleChange}
            disabled={saving}
          />

          <label>Address</label>

          <textarea
            name="address"
            value={formData.address}
            onChange={handleChange}
            rows="3"
            disabled={saving}
          />

          <label style={styles.checkboxLabel}>

            <input
              type="checkbox"
              name="active"
              checked={formData.active}
              onChange={handleChange}
              disabled={saving}
            />

            Shop Active

          </label>

          <div style={styles.actions}>

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
            >
              {saving ? "Saving..." : "💾 Save Changes"}
            </button>

          </div>

        </form>

      </div>

    </div>

  );
}

const styles = {

  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
    padding: "20px"
  },

  modal: {
    backgroundColor: "#ffffff",
    width: "100%",
    maxWidth: "550px",
    maxHeight: "90vh",
    overflowY: "auto",
    borderRadius: "15px",
    padding: "25px",
    boxShadow: "0 10px 40px rgba(0,0,0,0.25)"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px"
  },

  closeButton: {
    border: "none",
    background: "transparent",
    fontSize: "28px",
    cursor: "pointer"
  },

  error: {
    backgroundColor: "#ffe5e5",
    color: "#c62828",
    padding: "10px",
    borderRadius: "8px",
    marginBottom: "15px"
  },

  checkboxLabel: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginTop: "15px"
  },

  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    marginTop: "20px"
  }

};

export default EditShop;