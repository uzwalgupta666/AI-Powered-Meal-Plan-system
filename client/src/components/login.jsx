import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { GoogleLogin } from "@react-oauth/google";
import "./auth.css";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });

  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");

    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/login",
        {
          email: formData.email,
          password: formData.password
        }
      );

      localStorage.setItem("token", response.data.token);

      navigate("/home");

    } catch (error) {
      setMessage(
        error.response?.data?.message || "Login failed"
      );
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/google",
        {
          credential: credentialResponse.credential
        }
      );

      localStorage.setItem("token", response.data.token);

      navigate("/home");

    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Google login failed"
      );
    }
  };

  const handleGoogleError = () => {
    setMessage("Google login failed");
  };

  return (
    <div className="auth-page">

      {/* Brand */}
      <div className="auth-brand">
        <div className="auth-logo">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6 3V11"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M9 3V11"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M12 3V11"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M9 11V21"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M17 3C15.9 4.8 15.5 6.6 15.5 9C15.5 11.8 17 13.2 18 13.2V21"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <span>Smart Kitchen</span>
      </div>


      {/* Login Card */}
      <div className="auth-card">

        <div className="auth-heading">
          <h1>Welcome back</h1>

          <p>
            Sign in to continue your smarter cooking journey.
          </p>
        </div>


        <form onSubmit={handleSubmit}>

          <div className="input-group">
            <label>Email</label>

            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>


          <div className="input-group">
            <div className="password-label">
              <label>Password</label>

              <button
                type="button"
                className="forgot-btn"
                onClick={() => navigate("/forgot-password")}
              >
                Forgot password?
              </button>
            </div>

            <input
              type="password"
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>


          <button
            className="auth-submit"
            type="submit"
          >
            Sign in
            <span>→</span>
          </button>

        </form>


        {/* Divider */}
        <div className="auth-divider">
          <span>OR</span>
        </div>


        {/* Google */}
        <div className="google-wrapper">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            width="100%"
          />
        </div>


        {/* Message */}
        {message && (
          <p className="auth-message">
            {message}
          </p>
        )}


        {/* Signup navigation */}
        <p className="auth-switch">
          Don't have an account?
          <button
            type="button"
            onClick={() => navigate("/signup")}
          >
            Create account
          </button>
        </p>

      </div>


      {/* Footer */}
      <p className="auth-footer">
        Smart Kitchen Assistant • Cook smarter, waste less.
      </p>

    </div>
  );
}

export default Login;