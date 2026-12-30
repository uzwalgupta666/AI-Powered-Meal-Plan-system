import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Bookmark,
  Clock3,
  ChefHat,
  Heart,
} from "lucide-react";

import "./SavedRecipes.css";

const API_URL = "http://localhost:5000/api";

function SavedRecipes() {
  const navigate = useNavigate();

  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // --------------------------------------------------
  // Fetch saved recipes
  // --------------------------------------------------

  const fetchSavedRecipes = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/saved-recipes`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load saved recipes"
        );
      }

      setRecipes(data.recipes || []);
    } catch (error) {
      console.error("Saved recipes error:", error);

      setError(
        error.message ||
          "Unable to load saved recipes."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedRecipes();
  }, []);

  // --------------------------------------------------
  // Remove saved recipe
  // --------------------------------------------------

  const removeSavedRecipe = async (recipeId) => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/saved-recipes/${recipeId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to remove recipe"
        );
      }

      setRecipes((current) =>
        current.filter(
          (recipe) => recipe._id !== recipeId
        )
      );
    } catch (error) {
      console.error(
        "Remove saved recipe error:",
        error
      );

      alert(
        error.message ||
          "Failed to remove saved recipe"
      );
    }
  };

  // --------------------------------------------------
  // Loading
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="saved-recipes-loading">
        <Bookmark size={32} />

        <p>
          Loading your saved recipes...
        </p>
      </div>
    );
  }

  // --------------------------------------------------
  // Error
  // --------------------------------------------------

  if (error) {
    return (
      <div className="saved-recipes-error">
        <ChefHat size={40} />

        <h2>
          Something went wrong
        </h2>

        <p>{error}</p>

        <button
          onClick={fetchSavedRecipes}
          className="saved-retry-button"
        >
          Try Again
        </button>
      </div>
    );
  }

  // --------------------------------------------------
  // Page
  // --------------------------------------------------

  return (
    <div className="saved-recipes-page">

      {/* HEADER */}

      <header className="saved-recipes-header">

        <div className="saved-header-left">

          <button
            className="saved-back-button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <ArrowLeft size={21} />
          </button>

          <div className="saved-header-icon">
            <Bookmark size={20} />
          </div>

          <div>
            <h1>Saved Recipes</h1>

            <p>
              Your favorite recipes in one place
            </p>
          </div>

        </div>

        <div className="saved-count">
          {recipes.length}{" "}
          {recipes.length === 1
            ? "recipe"
            : "recipes"}
        </div>

      </header>

      {/* CONTENT */}

      <main className="saved-recipes-content">

        {recipes.length === 0 ? (

          // --------------------------------------------------
          // Empty state
          // --------------------------------------------------

          <div className="saved-empty-state">

            <div className="saved-empty-icon">
              <Bookmark size={34} />
            </div>

            <h2>
              No saved recipes yet
            </h2>

            <p>
              Recipes you save will appear
              here so you can easily find
              them later.
            </p>

            <button
              onClick={() =>
                navigate("/meal-search")
              }
              className="saved-explore-button"
            >
              Explore Recipes
            </button>

          </div>

        ) : (

          // --------------------------------------------------
          // Saved recipe grid
          // --------------------------------------------------

          <div className="saved-recipes-grid">

            {recipes.map((recipe) => (

              <article
                className="saved-recipe-card"
                key={recipe._id}
              >

                {/* IMAGE */}

                <button
                  className="saved-recipe-image-button"
                  onClick={() =>
                    navigate(
                      `/recipe/${recipe._id}`
                    )
                  }
                  aria-label={`View ${recipe.title}`}
                >

                  <div className="saved-recipe-image">

                    {recipe.image ? (

                      <img
                        src={recipe.image}
                        alt={recipe.title}
                      />

                    ) : (

                      <div className="saved-recipe-placeholder">

                        <ChefHat
                          size={44}
                          strokeWidth={1.5}
                        />

                      </div>

                    )}

                  </div>

                </button>

                {/* CARD BODY */}

                <div className="saved-recipe-body">

                  <div className="saved-recipe-top">

                    <div>

                      <span className="saved-recipe-badge">
                        {recipe.mealType ||
                          "Recipe"}
                      </span>

                      <h2>
                        {recipe.title}
                      </h2>

                    </div>

                    <button
                      className="saved-remove-button"
                      onClick={() =>
                        removeSavedRecipe(
                          recipe._id
                        )
                      }
                      title="Remove from saved recipes"
                      aria-label="Remove saved recipe"
                    >
                      <Heart
                        size={19}
                        fill="currentColor"
                      />
                    </button>

                  </div>

                  <p className="saved-recipe-description">

                    {recipe.description ||
                      "A delicious recipe from your Smart Kitchen collection."}

                  </p>

                  <div className="saved-recipe-meta">

                    <span>
                      <Clock3 size={15} />

                      {recipe.cookingTime ||
                        "--"}{" "}
                      min
                    </span>

                    <span>
                      <ChefHat size={15} />

                      {recipe.difficulty ||
                        "Easy"}
                    </span>

                  </div>

                  <button
                    className="view-saved-recipe-button"
                    onClick={() =>
                      navigate(
                        `/recipe/${recipe._id}`
                      )
                    }
                  >
                    View Recipe
                  </button>

                </div>

              </article>

            ))}

          </div>

        )}

      </main>
    </div>
  );
}

export default SavedRecipes;