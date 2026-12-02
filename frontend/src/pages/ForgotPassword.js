
import { useState } from "react";
import "./Login.css";

function ForgotPassword() {

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        "https://salebuy-z53f.onrender.com/api/users/forgot-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ email })
        }
      );

      const data = await response.json();

      if (response.ok) {
        setOtpSent(true);
        setMessage(data.message);
      } else {
        setMessage(data.message || "Unable to send OTP.");
      }

    } catch (error) {
      setMessage("Server connection failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        "https://salebuy-z53f.onrender.com/api/users/reset-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            otp,
            newPassword
          })
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessage("Password reset successfully! You can now login.");
        setOtpSent(false);
        setOtp("");
        setNewPassword("");
      } else {
        setMessage(data.message || "Invalid or expired OTP.");
      }

    } catch (error) {
      setMessage("Server connection failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">

        <h2>Forgot Password?</h2>

        {!otpSent ? (

          <form onSubmit={handleSendOtp}>

            <input
              type="email"
              placeholder="Enter registered Gmail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Sending..." : "Send OTP"}
            </button>

          </form>

        ) : (

          <form onSubmit={handleResetPassword}>

            <input
              type="email"
              value={email}
              readOnly
            />

            <input
              type="text"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
              pattern="[0-9]{6}"
              required
            />

            <input
              type="password"
              placeholder="Enter new password (minimum 8 characters)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Resetting..." : "Reset Password"}
            </button>

          </form>

        )}

        <p className="login-message">{message}</p>

        <p className="register-link">
          Remember your password?{" "}
          <a href="/">Back to Login</a>
        </p>

      </div>
    </div>
  );
}

export default ForgotPassword;
