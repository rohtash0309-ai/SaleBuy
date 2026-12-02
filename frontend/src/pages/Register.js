
import { useState } from "react";
import "./Register.css";

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("CUSTOMER");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      // Select registration API according to role
      const registerUrl =
        role === "DELIVERY_PARTNER"
          ? "https://salebuy-z53f.onrender.com/api/users/delivery-register"
          : "https://salebuy-z53f.onrender.com/api/users";

      const response = await fetch(registerUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          role
        })
      });

      const responseData = await response.json().catch(() => ({}));

      if (response.ok) {
        if (role === "DELIVERY_PARTNER") {
          setMessage(
            "Delivery Partner registration successful! Admin verification is pending."
          );
        } else {
          setMessage("Registration successful! You can now log in.");
        }

        // Clear form after successful registration
        setName("");
        setEmail("");
        setPassword("");
        setPhone("");
        setRole("CUSTOMER");

      } else {
        setMessage(
          responseData.message ||
          `Registration failed. Status: ${response.status}`
        );
      }

    } catch (error) {
      console.error("Registration error:", error);
      setMessage("Server connection failed. Please try again.");

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">

        <h2>Create SaleBuy Account</h2>

        <form onSubmit={handleRegister}>

          <input
            type="text"
            placeholder="Enter name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <input
            type="email"
            placeholder="Enter email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Enter password (minimum 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />

          <input
            type="tel"
            placeholder="Enter phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            required
          >
            <option value="CUSTOMER">Customer</option>
            <option value="SELLER">Seller</option>
            <option value="DELIVERY_PARTNER">Delivery Partner</option>
          </select>

          <button type="submit" disabled={loading}>
            {loading ? "Registering..." : "Register"}
          </button>

        </form>

        <p className="register-message">
          {message}
        </p>

      </div>
    </div>
  );
}

export default Register;
