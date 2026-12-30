import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ChefHat, Lock, Mail, ArrowRight } from "lucide-react";

import "./AdminLogin.css";

function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/admin/login",
        {
          email,
          password
        }
      );

      localStorage.setItem(
        "adminToken",
        response.data.token
      );

      localStorage.setItem(
        "adminUser",
        JSON.stringify(response.data.admin)
      );

      navigate("/admin/dashboard");

    } catch (error) {
      console.error("Admin login error:", error);

      setError(
        error.response?.data?.message ||
        "Admin login failed. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">

      <div className="admin-login-card">

        <div className="admin-brand">
          <div className="admin-brand-icon">
            <ChefHat size={26} />
          </div>

          <div>
            <h1>Smart Kitchen</h1>
            <span>Administration</span>
          </div>
        </div>

        <div className="admin-login-heading">
          <h2>Welcome back</h2>

          <p>
            Sign in to manage your Smart Kitchen content.
          </p>
        </div>

        <form onSubmit={handleSubmit}>

          <div className="admin-field">

            <label>Email address</label>

            <div className="admin-input-wrapper">

              <Mail size={18} />

              <input
                type="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

            </div>

          </div>

          <div className="admin-field">

            <label>Password</label>

            <div className="admin-input-wrapper">

              <Lock size={18} />

              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

            </div>

          </div>

          {error && (
            <div className="admin-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="admin-login-button"
            disabled={loading}
          >
            {loading ? (
              "Signing in..."
            ) : (
              <>
                Sign in to Admin
                <ArrowRight size={18} />
              </>
            )}
          </button>

        </form>

        <p className="admin-security-note">
          Authorized administration access only.
        </p>

      </div>

    </div>
  );
}

export default AdminLogin;