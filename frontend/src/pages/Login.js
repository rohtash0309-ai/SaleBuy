
import { useState } from "react";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        "https://salebuy-z53f.onrender.com/api/users/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email: email.trim(),
            password: password
          })
        }
      );

      const user = await response.json();

      if (!response.ok) {
        setMessage(user.message || "Invalid email or password.");
        return;
      }

      // Save user details
      localStorage.setItem(
        "salebuyUser",
        JSON.stringify(user)
      );

      // Save JWT token
      localStorage.setItem(
        "salebuyToken",
        user.token
      );

      setMessage("Login successful! Welcome " + user.name);

      const role = (user.role || "").toUpperCase();

      setTimeout(() => {
        if (role === "ADMIN") {
          window.location.href = "/?page=admin";

        } else if (role === "SELLER") {
          window.location.href = "/?page=seller";

        } else if (role === "CUSTOMER") {
          window.location.href = "/";

        } else if (role === "DELIVERY_PARTNER") {
          window.location.href = "/?page=delivery-partner";

        } else {
          localStorage.removeItem("salebuyUser");
          localStorage.removeItem("salebuyToken");
          setMessage("Invalid user role: " + role);
        }
      }, 800);

    } catch (error) {
      console.error("Login error:", error);
      setMessage("Server connection failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">

        <h2>SaleBuy Login</h2>

        <form onSubmit={handleLogin}>

          <input
            type="email"
            placeholder="Enter email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

        <p className="login-message">{message}</p>

        <p className="register-link">
          <a href="/?page=forgot-password">
            Forgot Password?
          </a>
        </p>

        <p className="register-link">
          Don't have an account?{" "}
          <a href="/?page=register">
            Create Account
          </a>
        </p>

      </div>
    </div>
  );
}

export default Login;
