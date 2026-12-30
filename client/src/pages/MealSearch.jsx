import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Search,
  ArrowLeft,
  Clock3,
  Users,
  ChefHat,
  AlertCircle,
  Utensils,
  X,
} from "lucide-react";
import "./MealSearch.css";

const API_URL = "http://localhost:5000/api";

const exampleSearches = [
  "Pani Puri",
  "Paneer Butter Masala",
  "Masala Dosa",
  "Vegetable Biryani",
  "Poha",
  "Aloo Paratha",
];

const MealSearch = () => {
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (searchValue = query) => {
    const trimmedQuery = searchValue.trim();

    if (!trimmedQuery) {
      setError("Please enter a food or recipe name.");
      setRecipes([]);
      setHasSearched(false);
      return;
    }

    setQuery(trimmedQuery);
    setLoading(true);
    setError("");
    setHasSearched(true);

    try {
      const response = await axios.get(`${API_URL}/recipes/search`, {
        params: {
          query: trimmedQuery,
        },
      });

      if (response.data?.success) {
        setRecipes(response.data.recipes || []);

        if (!response.data.recipes?.length) {
          setError(
            `No recipe was found for "${trimmedQuery}". Try another food or ingredient.`
          );
        }
      } else {
        setRecipes([]);
        setError("Unable to find recipes right now.");
      }
    } catch (err) {
      console.error("Meal search error:", err);

      setRecipes([]);

      const backendMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Something went wrong while searching for the recipe.";

      setError(backendMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    handleSearch();
  };

  const handleExampleClick = (example) => {
    setQuery(example);
    handleSearch(example);
  };

  const clearSearch = () => {
    setQuery("");
    setRecipes([]);
    setError("");
    setHasSearched(false);
  };

  const openRecipe = (recipe) => {
    if (!recipe?._id) return;

    navigate(`/recipe/${recipe._id}`);
  };

  return (
    <div className="meal-search-page">
      <header className="meal-search-header">
        <div className="meal-search-header-inner">
          <button
            className="meal-search-back"
            onClick={() => navigate("/")}
            type="button"
            aria-label="Go back"
          >
            <ArrowLeft size={20} />
          </button>

          <div className="meal-search-heading">
            <div className="meal-search-title-row">
              <div className="meal-search-title-icon">
                <Utensils size={20} />
              </div>

              <div>
                <h1>Meal Search</h1>
                <p>Find recipes using food names or ingredients</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="meal-search-content">
        <section className="meal-search-search-section">
          <div className="meal-search-intro">
            <span className="meal-search-eyebrow">SMART RECIPE SEARCH</span>

            <h2>
              What would you like
              <br />
              to cook today?
            </h2>

            <p>
              Search for a dish, ingredient, or meal and get a matching recipe
              with ingredients, cooking steps, servings, and more.
            </p>
          </div>

          <form className="meal-search-form" onSubmit={handleSubmit}>
            <div className="meal-search-input-wrapper">
              <Search
                className="meal-search-input-icon"
                size={21}
                aria-hidden="true"
              />

              <input
                type="text"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);

                  if (error) {
                    setError("");
                  }
                }}
                placeholder="Search for pani puri, paneer, dosa..."
                aria-label="Search for a recipe"
              />

              {query && (
                <button
                  type="button"
                  className="meal-search-clear"
                  onClick={clearSearch}
                  aria-label="Clear search"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="meal-search-submit"
              disabled={loading}
            >
              <Search size={18} />

              {loading ? "Searching..." : "Search"}
            </button>
          </form>

          <div className="meal-search-examples">
            <span>Try:</span>

            <div className="meal-search-example-list">
              {exampleSearches.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => handleExampleClick(example)}
                  disabled={loading}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </section>

        {loading && (
          <section className="meal-search-loading">
            <div className="meal-search-loading-icon">
              <ChefHat size={26} />
            </div>

            <div>
              <h3>Finding your recipe...</h3>

              <p>
                Searching our recipe collection and creating a matching
                recipe when needed.
              </p>
            </div>
          </section>
        )}

        {!loading && error && (
          <section className="meal-search-error">
            <div className="meal-search-error-icon">
              <AlertCircle size={22} />
            </div>

            <div>
              <h3>Recipe not found</h3>
              <p>{error}</p>
            </div>
          </section>
        )}

        {!loading && !error && hasSearched && recipes.length > 0 && (
          <section className="meal-search-results">
            <div className="meal-search-results-header">
              <div>
                <span className="meal-search-results-label">
                  SEARCH RESULTS
                </span>

                <h2>
                  Recipes for{" "}
                  <span>&quot;{query}&quot;</span>
                </h2>
              </div>

              <div className="meal-search-result-count">
                {recipes.length}{" "}
                {recipes.length === 1 ? "recipe" : "recipes"}
              </div>
            </div>

            <div className="meal-search-grid">
              {recipes.map((recipe) => (
                <article
                  key={recipe._id}
                  className="meal-search-card"
                  onClick={() => openRecipe(recipe)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      openRecipe(recipe);
                    }
                  }}
                >
                  <div className="meal-search-card-image-wrapper">
                    {recipe.image ? (
                      <img
                        src={recipe.image}
                        alt={recipe.title || "Recipe"}
                        className="meal-search-card-image"
                        loading="lazy"
                      />
                    ) : (
                      <div className="meal-search-card-image-placeholder">
                        <Utensils size={34} />
                      </div>
                    )}

                    {recipe.difficulty && (
                      <span className="meal-search-difficulty">
                        {recipe.difficulty}
                      </span>
                    )}
                  </div>

                  <div className="meal-search-card-body">
                    <h3>{recipe.title}</h3>

                    {recipe.description && (
                      <p className="meal-search-card-description">
                        {recipe.description}
                      </p>
                    )}

                    <div className="meal-search-card-meta">
                      {recipe.cookingTime && (
                        <span>
                          <Clock3 size={15} />
                          {recipe.cookingTime} min
                        </span>
                      )}

                      {recipe.servings && (
                        <span>
                          <Users size={15} />
                          {recipe.servings}{" "}
                          {recipe.servings === 1 ? "serving" : "servings"}
                        </span>
                      )}
                    </div>

                    {recipe.cuisine && (
                      <div className="meal-search-card-cuisine">
                        {recipe.cuisine}
                      </div>
                    )}

                    <button
                      type="button"
                      className="meal-search-view-button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openRecipe(recipe);
                      }}
                    >
                      View Recipe
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {!loading && !hasSearched && (
          <section className="meal-search-empty">
            <div className="meal-search-empty-icon">
              <ChefHat size={30} />
            </div>

            <h2>Search for your next meal</h2>

            <p>
              Enter a dish or ingredient above to discover a recipe tailored
              to your search.
            </p>
          </section>
        )}
      </main>

      <nav className="meal-search-mobile-nav">
        <button type="button" onClick={() => navigate("/")}>
          <Utensils size={19} />
          <span>Home</span>
        </button>

        <button type="button" className="active">
          <Search size={19} />
          <span>Search</span>
        </button>

        <button type="button" onClick={() => navigate("/meal-plan")}>
          <Clock3 size={19} />
          <span>Plan</span>
        </button>

        <button type="button" onClick={() => navigate("/ai-chef")}>
          <ChefHat size={19} />
          <span>AI Chef</span>
        </button>
      </nav>
    </div>
  );
};

export default MealSearch;