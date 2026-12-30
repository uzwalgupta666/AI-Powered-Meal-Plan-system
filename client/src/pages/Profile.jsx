import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  ChefHat,
  User,
  Mail,
  ShieldCheck,
  Calendar,
  Edit3,
  Save,
  X,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Utensils,
  Bookmark,
  Sparkles,
  Refrigerator,
  Lock,
  ArrowRight
} from "lucide-react";

import "./Profile.css";
import kitchenBannerImg from "../assets/kitchen_banner.jpg";

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [mealPlan, setMealPlan] = useState(null);
  const [loading, setLoading] = useState(true);

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: ""
  });

  // Feedback messages
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchProfile = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      // 1. Fetch user profile from existing backend API
      const userRes = await axios.get(
        "http://localhost:5000/api/user/profile",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const userData = userRes.data.user;
      setUser(userData);
      setFormData({
        name: userData.name || "",
        email: userData.email || ""
      });

      // 2. Fetch active meal plan preferences if supported by project
      try {
        const mealRes = await axios.get(
          "http://localhost:5000/api/meal-plan",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (mealRes.data?.success && mealRes.data?.mealPlan) {
          setMealPlan(mealRes.data.mealPlan);
        }
      } catch (mealErr) {
        // Non-blocking: user might not have a meal plan yet
        console.warn("Meal plan preference notice:", mealErr.message);
      }

    } catch (err) {
      console.error("Profile load error:", err);
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login");
      } else {
        setError(
          err.response?.data?.message || "Failed to load user profile. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const startEditing = () => {
    setError("");
    setSuccess("");
    setFormData({
      name: user?.name || "",
      email: user?.email || ""
    });
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setError("");
    setFormData({
      name: user?.name || "",
      email: user?.email || ""
    });
    setIsEditing(false);
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const trimmedName = formData.name.trim();

    // Client-side validation using existing schema rules
    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 50) {
      setError("Name must be between 2 and 50 characters.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: trimmedName
      };

      // Only send email if user is not Google authenticated and email changed
      if (!user?.googleId && formData.email) {
        const trimmedEmail = formData.email.trim();
        if (trimmedEmail !== user.email) {
          payload.email = trimmedEmail;
        }
      }

      const response = await axios.put(
        "http://localhost:5000/api/user/profile",
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const updatedUser = response.data.user;
      setUser(updatedUser);
      setFormData({
        name: updatedUser.name || "",
        email: updatedUser.email || ""
      });
      setIsEditing(false);
      setSuccess("Profile updated successfully!");

      // Auto-clear success message after 4 seconds
      setTimeout(() => {
        setSuccess("");
      }, 4000);

    } catch (err) {
      console.error("Save profile error:", err);
      setError(
        err.response?.data?.message || "Failed to update profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
      });
    } catch {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-loading-screen">
          <div className="profile-spinner" />
          <p>Loading your profile...</p>
        </div>
      </div>
    );
  }

  const isGoogleAccount = Boolean(user?.googleId);
  const initials = user?.name ? user.name.charAt(0).toUpperCase() : "U";
  const preferences = mealPlan?.preferences;

  return (
    <div className="profile-page">

      {/* HEADER / NAVBAR */}
      <header className="profile-header">
        <div className="profile-header-left">
          <button
            type="button"
            className="profile-back-button"
            onClick={() => navigate("/home")}
            aria-label="Back to home"
          >
            <ArrowLeft size={20} />
          </button>

          <div className="profile-header-brand">
            <div className="profile-header-icon">
              <ChefHat size={22} />
            </div>
            <div>
              <h1>User Profile</h1>
              <p>Manage your account & kitchen preferences</p>
            </div>
          </div>
        </div>

        <div className="profile-header-right">
          <button
            type="button"
            className="profile-logout-button"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="profile-container">

        {/* FEEDBACK NOTIFICATIONS */}
        {error && (
          <div className="profile-alert profile-alert-error" role="alert">
            <div className="profile-alert-content">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
            <button
              type="button"
              className="profile-alert-close"
              onClick={() => setError("")}
              aria-label="Close error message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="profile-alert profile-alert-success" role="alert">
            <div className="profile-alert-content">
              <CheckCircle2 size={18} />
              <span>{success}</span>
            </div>
            <button
              type="button"
              className="profile-alert-close"
              onClick={() => setSuccess("")}
              aria-label="Close success message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* IDENTITY HERO CARD */}
        <section className="profile-hero-card">
          <div className="profile-cover-banner">
            <img
              src={kitchenBannerImg}
              alt="Kitchen interior banner"
              className="profile-cover-img"
            />
            <div className="profile-cover-overlay"></div>
          </div>

          <div className="profile-hero-body">
            <div className="profile-hero-identity">
              <div className="profile-avatar-circle" aria-label="User Avatar">
                {initials}
              </div>

              <div className="profile-hero-details">
                <h2>{user?.name || "Kitchen Chef"}</h2>
                <div className="profile-hero-email">
                  <Mail size={15} />
                  <span>{user?.email || "No email provided"}</span>
                </div>

                <div className="profile-badges">
                  <span className="badge badge-role">
                    <User size={13} />
                    {user?.role || "user"}
                  </span>

                  <span
                    className={`badge ${
                      user?.isVerified ? "badge-verified" : "badge-unverified"
                    }`}
                  >
                    <ShieldCheck size={13} />
                    {user?.isVerified ? "Verified Account" : "Standard Account"}
                  </span>

                  <span className="badge badge-auth">
                    {isGoogleAccount ? "Google Sign-In" : "Email & Password"}
                  </span>
                </div>
              </div>
            </div>

            {!isEditing && (
              <div className="profile-hero-actions">
                <button
                  type="button"
                  className="btn-edit-profile"
                  onClick={startEditing}
                >
                  <Edit3 size={16} />
                  <span>Edit Profile</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* EDIT PROFILE FORM */}
        {isEditing && (
          <section className="profile-edit-card">
            <div className="profile-edit-header">
              <h3>
                <Edit3 size={18} />
                Edit Profile Details
              </h3>
              <button
                type="button"
                className="profile-alert-close"
                onClick={cancelEditing}
                aria-label="Cancel editing"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div className="profile-form-grid">
                <div className="profile-form-group">
                  <label htmlFor="profile-name">
                    <User size={14} />
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    name="name"
                    type="text"
                    className="profile-form-input"
                    value={formData.name}
                    onChange={handleInputChange}
                    minLength={2}
                    maxLength={50}
                    required
                    placeholder="Enter your name"
                  />
                  <p className="profile-input-hint">
                    Name must be between 2 and 50 characters.
                  </p>
                </div>

                <div className="profile-form-group">
                  <label htmlFor="profile-email">
                    <Mail size={14} />
                    Email Address
                    {isGoogleAccount && <Lock size={12} title="Managed by Google" />}
                  </label>
                  <input
                    id="profile-email"
                    name="email"
                    type="email"
                    className="profile-form-input"
                    value={formData.email}
                    onChange={handleInputChange}
                    disabled={isGoogleAccount}
                    required
                    placeholder="Enter your email"
                  />
                  <p className="profile-input-hint">
                    {isGoogleAccount
                      ? "This account is linked with Google Sign-In and its email cannot be modified."
                      : "Used for logging into your account."}
                  </p>
                </div>
              </div>

              <div className="profile-edit-actions">
                <button
                  type="submit"
                  className="btn-save"
                  disabled={saving}
                >
                  <Save size={16} />
                  <span>{saving ? "Saving Changes..." : "Save Changes"}</span>
                </button>

                <button
                  type="button"
                  className="btn-cancel"
                  onClick={cancelEditing}
                  disabled={saving}
                >
                  <X size={16} />
                  <span>Cancel</span>
                </button>
              </div>
            </form>
          </section>
        )}

        {/* ACCOUNT INFORMATION CARD */}
        <section className="profile-section-card">
          <div className="section-title-row">
            <div className="section-title-left">
              <div className="section-icon-box">
                <ShieldCheck size={18} />
              </div>
              <h3>Account Details</h3>
            </div>
          </div>

          <div className="details-grid">
            <div className="detail-item">
              <span className="detail-label">Account Name</span>
              <span className="detail-value">{user?.name || "—"}</span>
            </div>

            <div className="detail-item">
              <span className="detail-label">Email Address</span>
              <span className="detail-value">{user?.email || "—"}</span>
            </div>

            <div className="detail-item">
              <span className="detail-label">Account Role</span>
              <span className="detail-value" style={{ textTransform: "capitalize" }}>
                {user?.role || "user"}
              </span>
            </div>

            <div className="detail-item">
              <span className="detail-label">Verification Status</span>
              <span className="detail-value">
                {user?.isVerified ? "Verified" : "Standard"}
              </span>
            </div>

            <div className="detail-item">
              <span className="detail-label">Authentication Method</span>
              <span className="detail-value">
                {isGoogleAccount ? "Google OAuth" : "Email & Password"}
              </span>
            </div>

            <div className="detail-item">
              <span className="detail-label">Member Since</span>
              <span className="detail-value">{formatDate(user?.createdAt)}</span>
            </div>

            <div className="detail-item">
              <span className="detail-label">Last Updated</span>
              <span className="detail-value">{formatDate(user?.updatedAt)}</span>
            </div>

            <div className="detail-item">
              <span className="detail-label">Account ID</span>
              <span className="detail-value" style={{ fontSize: "12px", fontFamily: "monospace" }}>
                {user?._id || "—"}
              </span>
            </div>
          </div>
        </section>

        {/* DIETARY & MEAL PREFERENCES CARD */}
        <section className="profile-section-card">
          <div className="section-title-row">
            <div className="section-title-left">
              <div className="section-icon-box">
                <Utensils size={18} />
              </div>
              <h3>Dietary & Meal Preferences</h3>
            </div>

            <button
              type="button"
              className="section-link-btn"
              onClick={() => navigate("/meal-plan")}
            >
              <span>{preferences ? "Manage in Meal Plan" : "Set in Meal Plan"}</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {preferences ? (
            <div className="dietary-grid">
              <div className="dietary-item">
                <span className="dietary-item-label">Food Preference</span>
                <div>
                  <span className="dietary-tag">
                    {preferences.foodPreference || "Not specified"}
                  </span>
                </div>
              </div>

              <div className="dietary-item">
                <span className="dietary-item-label">Dietary & Health Goal</span>
                <div>
                  <span className="dietary-tag">
                    {preferences.goal || "Maintain Weight"}
                  </span>
                </div>
              </div>

              <div className="dietary-item">
                <span className="dietary-item-label">Preferred Cuisine</span>
                <div>
                  <span className="dietary-tag">
                    {preferences.cuisine || "Any Cuisine"}
                  </span>
                </div>
              </div>

              <div className="dietary-item">
                <span className="dietary-item-label">Daily Meal Schedule</span>
                <div>
                  <span className="dietary-tag">
                    {preferences.mealsPerDay ? `${preferences.mealsPerDay} meals / day` : "3 meals / day"}
                  </span>
                </div>
              </div>

              <div className="dietary-item">
                <span className="dietary-item-label">Allergies</span>
                <div className="dietary-tags-list">
                  {Array.isArray(preferences.allergies) && preferences.allergies.length > 0 ? (
                    preferences.allergies.map((allergy, i) => (
                      <span key={i} className="dietary-tag">
                        {allergy}
                      </span>
                    ))
                  ) : (
                    <span className="dietary-none">No allergies recorded</span>
                  )}
                </div>
              </div>

              <div className="dietary-item">
                <span className="dietary-item-label">Foods to Avoid</span>
                <div className="dietary-tags-list">
                  {Array.isArray(preferences.avoidFoods) && preferences.avoidFoods.length > 0 ? (
                    preferences.avoidFoods.map((avoid, i) => (
                      <span key={i} className="dietary-tag">
                        {avoid}
                      </span>
                    ))
                  ) : (
                    <span className="dietary-none">None recorded</span>
                  )}
                </div>
              </div>

              <div className="dietary-item">
                <span className="dietary-item-label">Health Conditions</span>
                <div className="dietary-tags-list">
                  {Array.isArray(preferences.healthConditions) && preferences.healthConditions.length > 0 ? (
                    preferences.healthConditions.map((cond, i) => (
                      <span key={i} className="dietary-tag">
                        {cond}
                      </span>
                    ))
                  ) : (
                    <span className="dietary-none">None recorded</span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="dietary-empty-box">
              <Utensils size={32} color="#176b3f" />
              <p>
                No dietary preferences configured yet. You can personalize your food choices,
                allergies, and health goals anytime in the AI Meal Planner.
              </p>
              <button
                type="button"
                className="section-link-btn"
                onClick={() => navigate("/meal-plan")}
              >
                <span>Configure in Meal Planner</span>
                <ArrowRight size={13} />
              </button>
            </div>
          )}
        </section>

        {/* KITCHEN SHORTCUTS */}
        <section className="profile-section-card">
          <div className="section-title-row">
            <div className="section-title-left">
              <div className="section-icon-box">
                <Sparkles size={18} />
              </div>
              <h3>Kitchen Shortcuts</h3>
            </div>
          </div>

          <div className="quick-links-grid">
            <div
              className="quick-link-card"
              onClick={() => navigate("/pantry")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && navigate("/pantry")}
            >
              <div className="quick-link-left">
                <div className="quick-link-icon">
                  <Refrigerator size={20} />
                </div>
                <div className="quick-link-text">
                  <h4>My Pantry</h4>
                  <p>Manage kitchen ingredients</p>
                </div>
              </div>
              <ArrowRight size={16} className="quick-link-arrow" />
            </div>

            <div
              className="quick-link-card"
              onClick={() => navigate("/saved-recipes")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && navigate("/saved-recipes")}
            >
              <div className="quick-link-left">
                <div className="quick-link-icon">
                  <Bookmark size={20} />
                </div>
                <div className="quick-link-text">
                  <h4>Saved Recipes</h4>
                  <p>View bookmarked meals</p>
                </div>
              </div>
              <ArrowRight size={16} className="quick-link-arrow" />
            </div>

            <div
              className="quick-link-card"
              onClick={() => navigate("/meal-plan")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && navigate("/meal-plan")}
            >
              <div className="quick-link-left">
                <div className="quick-link-icon">
                  <Calendar size={20} />
                </div>
                <div className="quick-link-text">
                  <h4>Meal Planner</h4>
                  <p>Weekly cooking schedule</p>
                </div>
              </div>
              <ArrowRight size={16} className="quick-link-arrow" />
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}

export default Profile;