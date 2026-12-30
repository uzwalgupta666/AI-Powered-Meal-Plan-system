import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Search,
  PackageOpen,
  X,
  CalendarDays
} from "lucide-react";

import "./Pantry.css";

const API_URL = "http://localhost:5000";

const categories = [
  "Vegetables",
  "Fruits",
  "Dairy",
  "Grains",
  "Spices",
  "Protein",
  "Beverages",
  "Other"
];

const emptyForm = {
  ingredient: "",
  quantity: "",
  expiryDate: "",
  category: "Other"
};

function Pantry() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);

  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    fetchPantry();
  }, []);

  const fetchPantry = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/api/pantry`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setItems(response.data.items || []);
    } catch (err) {
      console.error(err);

      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }

      setError(
        err.response?.data?.message ||
        "Failed to load pantry"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError("");
  };

  const openEditForm = (item) => {
    setEditingId(item._id);

    setForm({
      ingredient: item.ingredient || "",
      quantity: item.quantity || "",
      expiryDate: item.expiryDate
        ? new Date(item.expiryDate)
            .toISOString()
            .split("T")[0]
        : "",
      category: item.category || "Other"
    });

    setShowForm(true);
    setError("");
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.ingredient.trim()) {
      setError("Please enter an ingredient name.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      if (editingId) {
        const response = await axios.put(
          `${API_URL}/api/pantry/${editingId}`,
          form,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        setItems((previous) =>
          previous.map((item) =>
            item._id === editingId
              ? response.data.item
              : item
          )
        );
      } else {
        const response = await axios.post(
          `${API_URL}/api/pantry`,
          form,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        setItems((previous) => [
          response.data.item,
          ...previous
        ]);
      }

      closeForm();
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        "Failed to save pantry item"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Remove this ingredient from your pantry?"
    );

    if (!confirmed) return;

    try {
      await axios.delete(
        `${API_URL}/api/pantry/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setItems((previous) =>
        previous.filter((item) => item._id !== id)
      );
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        "Failed to remove ingredient"
      );
    }
  };

  const filteredItems = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return items;

    return items.filter((item) =>
      `${item.ingredient} ${item.category} ${item.quantity}`
        .toLowerCase()
        .includes(value)
    );
  }, [items, search]);

  const getExpiryStatus = (expiryDate) => {
    if (!expiryDate) {
      return {
        label: "No expiry date",
        className: "expiry-none"
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = new Date(expiryDate);
    expiry.setHours(0, 0, 0, 0);

    const difference =
      Math.ceil(
        (expiry - today) /
          (1000 * 60 * 60 * 24)
      );

    if (difference < 0) {
      return {
        label: "Expired",
        className: "expiry-danger"
      };
    }

    if (difference <= 3) {
      return {
        label: `Expires in ${difference} day${
          difference === 1 ? "" : "s"
        }`,
        className: "expiry-warning"
      };
    }

    return {
      label: `Expires ${expiry.toLocaleDateString(
        "en-IN",
        {
          day: "numeric",
          month: "short"
        }
      )}`,
      className: "expiry-safe"
    };
  };

  return (
    <div className="pantry-page">
      <header className="pantry-header">
        <div className="pantry-header-left">
          <button
            className="pantry-back-button"
            onClick={() => navigate("/home")}
            aria-label="Back to home"
          >
            <ArrowLeft size={20} />
          </button>

          <div>
            <h1>My Pantry</h1>
            <p>
              Keep track of the ingredients you have
              at home.
            </p>
          </div>
        </div>

        <button
          className="pantry-add-button"
          onClick={openAddForm}
        >
          <Plus size={18} />
          Add Ingredient
        </button>
      </header>

      <main className="pantry-content">
        <section className="pantry-summary">
          <div>
            <span className="summary-label">
              Pantry Items
            </span>

            <strong>{items.length}</strong>
          </div>

          <div>
            <span className="summary-label">
              Categories
            </span>

            <strong>
              {
                new Set(
                  items.map(
                    (item) => item.category
                  )
                ).size
              }
            </strong>
          </div>
        </section>

        <section className="pantry-toolbar">
          <div className="pantry-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search pantry..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />
          </div>
        </section>

        {error && !showForm && (
          <div className="pantry-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="pantry-state">
            <div className="pantry-loader"></div>
            <p>Loading your pantry...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="pantry-empty">
            <div className="pantry-empty-icon">
              <PackageOpen size={34} />
            </div>

            <h2>
              {search
                ? "No matching ingredients"
                : "Your pantry is empty"}
            </h2>

            <p>
              {search
                ? "Try another search."
                : "Add the ingredients you currently have at home."}
            </p>

            {!search && (
              <button
                className="pantry-add-button"
                onClick={openAddForm}
              >
                <Plus size={18} />
                Add Your First Ingredient
              </button>
            )}
          </div>
        ) : (
          <section className="pantry-grid">
            {filteredItems.map((item) => {
              const expiry = getExpiryStatus(
                item.expiryDate
              );

              return (
                <article
                  className="pantry-card"
                  key={item._id}
                >
                  <div className="pantry-card-top">
                    <div className="pantry-category">
                      {item.category || "Other"}
                    </div>

                    <div className="pantry-card-actions">
                      <button
                        onClick={() =>
                          openEditForm(item)
                        }
                        aria-label="Edit ingredient"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="delete"
                        onClick={() =>
                          handleDelete(item._id)
                        }
                        aria-label="Remove ingredient"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <h3>{item.ingredient}</h3>

                  <div className="pantry-quantity">
                    {item.quantity || "Quantity not specified"}
                  </div>

                  <div
                    className={`pantry-expiry ${expiry.className}`}
                  >
                    <CalendarDays size={15} />
                    {expiry.label}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {showForm && (
        <div className="pantry-modal-overlay">
          <div className="pantry-modal">
            <div className="pantry-modal-header">
              <div>
                <h2>
                  {editingId
                    ? "Edit Ingredient"
                    : "Add Ingredient"}
                </h2>

                <p>
                  {editingId
                    ? "Update your pantry item."
                    : "Add something you currently have."}
                </p>
              </div>

              <button
                className="modal-close"
                onClick={closeForm}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            {error && (
              <div className="pantry-error">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <label>
                Ingredient
                <input
                  type="text"
                  name="ingredient"
                  value={form.ingredient}
                  onChange={handleChange}
                  placeholder="e.g. Paneer"
                  maxLength={80}
                  required
                />
              </label>

              <label>
                Quantity
                <input
                  type="text"
                  name="quantity"
                  value={form.quantity}
                  onChange={handleChange}
                  placeholder="e.g. 500 g"
                  maxLength={50}
                />
              </label>

              <label>
                Category
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                >
                  {categories.map((category) => (
                    <option
                      key={category}
                      value={category}
                    >
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Expiry Date
                <input
  type="date"
  name="expiryDate"
  value={form.expiryDate}
  onChange={handleChange}
  onClick={(e) => {
    if (typeof e.currentTarget.showPicker === "function") {
      e.currentTarget.showPicker();
    }
  }}
/>
              </label>

              <div className="pantry-form-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-pantry-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Ingredient"
                    : "Add Ingredient"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Pantry;