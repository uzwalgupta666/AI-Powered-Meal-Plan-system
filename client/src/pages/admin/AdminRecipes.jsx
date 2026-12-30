import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Search,
  UtensilsCrossed,
  Trash2,
  Pencil,
  Clock,
  Users
} from "lucide-react";
import axios from "axios";

import "./AdminRecipes.css";

function AdminRecipes() {
  const navigate = useNavigate();

  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const fetchRecipes = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        "http://localhost:5000/api/recipes"
      );

      setRecipes(response.data.recipes || []);
    } catch (error) {
      console.error("Fetch recipes error:", error);

      setError(
        error.response?.data?.message ||
        "Failed to load recipes."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecipes();
  }, []);

  const filteredRecipes = recipes.filter((recipe) =>
    recipe.title
      ?.toLowerCase()
      .includes(search.toLowerCase())
  );

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this recipe?"
    );

    if (!confirmed) return;

    try {
      const token = localStorage.getItem("adminToken");

      await axios.delete(
        `http://localhost:5000/api/recipes/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setRecipes((current) =>
        current.filter((recipe) => recipe._id !== id)
      );
    } catch (error) {
      console.error("Delete recipe error:", error);

      alert(
        error.response?.data?.message ||
        "Failed to delete recipe."
      );
    }
  };

  return (
    <div className="admin-recipes-page">

      <header className="admin-recipes-header">

        <div className="admin-recipes-header-left">

          <button
            className="admin-back-button"
            onClick={() => navigate("/admin/dashboard")}
          >
            <ArrowLeft size={18} />
          </button>

          <div>
            <p className="admin-page-eyebrow">
              Content management
            </p>

            <h1>Recipes</h1>

            <p>
              Manage recipes available in Smart Kitchen.
            </p>
          </div>

        </div>

        <button
          className="admin-add-recipe-button"
          onClick={() => navigate("/admin/recipes/new")}
        >
          <Plus size={18} />
          Add Recipe
        </button>

      </header>

      <main className="admin-recipes-content">

        <div className="admin-recipes-toolbar">

          <div className="admin-recipe-search">

            <Search size={18} />

            <input
              type="text"
              placeholder="Search recipes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

          </div>

          <span className="admin-recipe-count">
            {recipes.length} recipe
            {recipes.length !== 1 ? "s" : ""}
          </span>

        </div>

        {loading && (
          <div className="admin-recipes-state">
            Loading recipes...
          </div>
        )}

        {!loading && error && (
          <div className="admin-recipes-state error">
            {error}
          </div>
        )}

        {!loading &&
          !error &&
          filteredRecipes.length === 0 && (
            <div className="admin-empty-recipes">

              <div className="admin-empty-icon">
                <UtensilsCrossed size={28} />
              </div>

              <h2>No recipes found</h2>

              <p>
                {search
                  ? "Try a different search."
                  : "Start by adding your first recipe."}
              </p>

              {!search && (
                <button
                  onClick={() =>
                    navigate("/admin/recipes/new")
                  }
                >
                  <Plus size={17} />
                  Add Recipe
                </button>
              )}

            </div>
          )}

        {!loading &&
          !error &&
          filteredRecipes.length > 0 && (
            <div className="admin-recipe-grid">

              {filteredRecipes.map((recipe) => (

                <article
                  className="admin-recipe-card"
                  key={recipe._id}
                >

                  <div className="admin-recipe-image">

                    {recipe.image ? (
                      <img
                        src={recipe.image}
                        alt={recipe.title}
                      />
                    ) : (
                      <div className="admin-recipe-placeholder">
                        <UtensilsCrossed size={30} />
                      </div>
                    )}

                    <span>
                      {recipe.difficulty}
                    </span>

                  </div>

                  <div className="admin-recipe-card-body">

                    <h2>{recipe.title}</h2>

                    <p>
                      {recipe.description ||
                        "No description available."}
                    </p>

                    <div className="admin-recipe-meta">

                      <span>
                        <Clock size={15} />
                        {recipe.cookingTime || "--"} min
                      </span>

                      <span>
                        <Users size={15} />
                        {recipe.servings || "--"} servings
                      </span>

                    </div>

                    <div className="admin-recipe-actions">

                      <button
                        className="admin-edit-button"
                        onClick={() =>
                          navigate(
                            `/admin/recipes/edit/${recipe._id}`
                          )
                        }
                      >
                        <Pencil size={16} />
                        Edit
                      </button>

                      <button
                        className="admin-delete-button"
                        onClick={() =>
                          handleDelete(recipe._id)
                        }
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>

                    </div>

                  </div>

                </article>

              ))}

            </div>
          )}

      </main>

    </div>
  );
}

export default AdminRecipes;