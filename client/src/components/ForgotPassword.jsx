import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import "./auth.css";

function ForgotPassword() {
  const navigate = useNavigate();

  // Step 1: Request OTP, Step 2: Verify & Reset, Step 3: Success
  const [step, setStep] = useState(1);

  // Form states
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // UI states
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [devOtp, setDevOtp] = useState("");

  // Resend OTP countdown
  const [resendCountdown, setResendCountdown] = useState(0);

  useEffect(() => {
    let timer;
    if (resendCountdown > 0) {
      timer = setTimeout(() => setResendCountdown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  // Request OTP handler
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/forgot-password",
        { email: email.trim() }
      );

      setStatusMessage(response.data.message || "OTP sent successfully!");

      setDevOtp(response.data.devOtp || "");

      setStep(2);
      setResendCountdown(30);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Failed to send reset code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP handler
  const handleResendOtp = async () => {
    if (resendCountdown > 0 || loading) return;

    setErrorMessage("");
    setStatusMessage("");
    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/forgot-password",
        { email: email.trim() }
      );

      setStatusMessage(response.data.message || "A new OTP code has been sent!");

      setDevOtp(response.data.devOtp || "");

      setResendCountdown(30);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Failed to resend OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Reset Password handler
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    if (otp.trim().length < 6) {
      setErrorMessage("Please enter a valid 6-digit OTP code.");
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await axios.post(
        "http://localhost:5000/api/auth/reset-password",
        {
          email: email.trim(),
          otp: otp.trim(),
          newPassword
        }
      );

      setStep(3);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Failed to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Brand Header */}
      <div className="auth-brand" onClick={() => navigate("/login")} style={{ cursor: "pointer" }}>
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

      {/* Main Card */}
      <div className="auth-card">
        {/* Step Indicator */}
        {step < 3 && (
          <div className="forgot-step-bar">
            <div className={`step-dot ${step === 1 ? "active" : "completed"}`}>1</div>
            <div className={`step-line ${step >= 2 ? "active" : ""}`}></div>
            <div className={`step-dot ${step === 2 ? "active" : ""}`}>2</div>
          </div>
        )}

        {/* STEP 1: REQUEST OTP */}
        {step === 1 && (
          <>
            <div className="auth-heading">
              <h1>Forgot password?</h1>
              <p>
                No worries! Enter your registered email address and we'll send you a 6-digit code to reset your password.
              </p>
            </div>

            {errorMessage && (
              <div className="auth-alert error">
                <span className="alert-icon">⚠️</span>
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleRequestOtp}>
              <div className="input-group">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <button
                className="auth-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? "Sending Code..." : "Send Reset Code"}
                <span>→</span>
              </button>
            </form>

            <div className="auth-switch" style={{ marginTop: "24px" }}>
              Remember your password?
              <button type="button" onClick={() => navigate("/login")}>
                Back to Sign in
              </button>
            </div>
          </>
        )}

        {/* STEP 2: VERIFY OTP & RESET PASSWORD */}
        {step === 2 && (
          <>
            <div className="auth-heading">
              <h1>Reset your password</h1>
              <p>
                Enter the 6-digit code sent to your email and choose a new password.
              </p>
            </div>

            {/* Email identifier badge */}
            <div className="email-identifier-pill">
              <span className="email-pill-text">✉️ {email}</span>
              <button
                type="button"
                className="email-pill-change"
                onClick={() => {
                  setStep(1);
                  setErrorMessage("");
                  setStatusMessage("");
                }}
              >
                Change
              </button>
            </div>

            {/* Dev Mode OTP notification */}
            {devOtp && (
              <div className="auth-alert dev-hint">
                <span className="alert-icon">💡</span>
                <div style={{ flex: 1 }}>
                  <span>Test OTP (Dev Mode): <strong>{devOtp}</strong></span>
                </div>
                <button
                  type="button"
                  className="quick-fill-btn"
                  onClick={() => setOtp(devOtp)}
                >
                  Fill Code
                </button>
              </div>
            )}

            {statusMessage && (
              <div className="auth-alert success">
                <span className="alert-icon">✓</span>
                <span>{statusMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div className="auth-alert error">
                <span className="alert-icon">⚠️</span>
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleResetPassword}>
              {/* OTP Field */}
              <div className="input-group">
                <div className="password-label">
                  <label>6-Digit Reset Code</label>
                  <button
                    type="button"
                    className="forgot-btn"
                    onClick={handleResendOtp}
                    disabled={resendCountdown > 0 || loading}
                    style={{
                      opacity: resendCountdown > 0 ? 0.6 : 1,
                      cursor: resendCountdown > 0 ? "default" : "pointer"
                    }}
                  >
                    {resendCountdown > 0
                      ? `Resend in ${resendCountdown}s`
                      : "Resend Code"}
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="123456"
                  className="otp-input-field"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  required
                  autoFocus
                />
              </div>

              {/* New Password */}
              <div className="input-group">
                <label>New Password</label>
                <div className="password-field-wrapper">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Minimum 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="toggle-visibility-btn"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    tabIndex="-1"
                    title={showNewPassword ? "Hide password" : "Show password"}
                  >
                    {showNewPassword ? "🙈" : "👁️"}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div className="input-group">
                <label>Confirm New Password</label>
                <div className="password-field-wrapper">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="toggle-visibility-btn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    tabIndex="-1"
                    title={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? "🙈" : "👁️"}
                  </button>
                </div>
                {confirmPassword && newPassword !== confirmPassword && (
                  <p className="field-hint error">Passwords do not match</p>
                )}
              </div>

              <button
                className="auth-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? "Resetting Password..." : "Update Password"}
                <span>→</span>
              </button>
            </form>

            <div className="auth-switch" style={{ marginTop: "24px" }}>
              Want to try logging in?
              <button type="button" onClick={() => navigate("/login")}>
                Sign in
              </button>
            </div>
          </>
        )}

        {/* STEP 3: SUCCESS STATE */}
        {step === 3 && (
          <div className="forgot-success-view">
            <div className="success-badge-icon">
              <svg
                width="40"
                height="40"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M5 13L9 17L19 7"
                  stroke="#17683f"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <h1>Password reset complete!</h1>
            <p>
              Your account password has been updated successfully. You can now use your new password to sign in.
            </p>

            <button
              className="auth-submit"
              type="button"
              onClick={() => navigate("/login")}
            >
              Sign In Now
              <span>→</span>
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <p className="auth-footer">
        Smart Kitchen Assistant • Cook smarter, waste less.
      </p>
    </div>
  );
}

export default ForgotPassword;
