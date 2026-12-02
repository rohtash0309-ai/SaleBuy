import { useEffect, useState } from "react";

function EditProduct({ product, onClose, onSave }) {
  const [formData, setFormData] = useState({
    productName: "",
    description: "",
    price: "",
    stock: "",
    category: ""
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (product) {
      setFormData({
        productName: product.productName || "",
        description: product.description || "",
        price: product.price ?? "",
        stock: product.stock ?? "",
        category: product.category || ""
      });
    }
  }, [product]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.productName.trim()) {
      setMessage("Product name is required.");
      return;
    }

    if (!formData.description.trim()) {
      setMessage("Product description is required.");
      return;
    }

    if (Number(formData.price) < 0) {
      setMessage("Price cannot be negative.");
      return;
    }

    if (Number(formData.stock) < 0) {
      setMessage("Stock cannot be negative.");
      return;
    }

    try {
      setSaving(true);
      const token = localStorage.getItem("salebuyToken");
      setMessage("");

      const response = await fetch(
        `https://salebuy-z53f.onrender.com/api/products/${product.id}`,
        {
          method: "PUT",
        headers: {
  "Content-Type": "application/json",
  "Authorization": `Bearer ${token}`
},
          body: JSON.stringify({
  productName: formData.productName.trim(),
  description: formData.description.trim(),
  price: Number(formData.price),
  stock: Number(formData.stock),
  category: formData.category,
  available: product.available
})
        }
      );

      if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
          errorText || "Product could not be updated."
        );
      }

      const updatedProduct = await response.json();

      onSave(updatedProduct);

      onClose();

    } catch (error) {
      console.error("Update product failed:", error);

      setMessage(
        error.message || "Unable to update product."
      );

    } finally {
      setSaving(false);
    }
  };

  if (!product) {
    return null;
  }

  return (
    <div style={styles.overlay}>

      <div style={styles.modal}>

        <div style={styles.header}>
          <h2>Edit Product</h2>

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

          <label>Product Name</label>

          <input
            type="text"
            name="productName"
            value={formData.productName}
            onChange={handleChange}
            disabled={saving}
          />

          <label>Description</label>

          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows="4"
            disabled={saving}
          />

          <label>Price (₹)</label>

          <input
            type="number"
            name="price"
            value={formData.price}
            onChange={handleChange}
            min="0"
            disabled={saving}
          />

          <label>Stock</label>

          <input
            type="number"
            name="stock"
            value={formData.stock}
            onChange={handleChange}
            min="0"
            disabled={saving}
          />

          <label>Category</label>

          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            disabled={saving}
          >
            <option value="">Select Category</option>
            <option value="Grocery">Grocery</option>
            <option value="Electronics">Electronics</option>
            <option value="Clothing">Clothing</option>
            <option value="Beauty">Beauty</option>
            <option value="Home">Home</option>
            <option value="Sports">Sports</option>
            <option value="Books">Books</option>
            <option value="Other">Other</option>
          </select>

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

  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    marginTop: "20px"
  }
};

export default EditProduct;