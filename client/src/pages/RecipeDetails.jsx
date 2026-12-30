import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChefHat,
  Clock3,
  Users,
  Flame,
  Beef,
  Wheat,
  Droplets,
  PlayCircle,
  Utensils,
  Minus,
  Plus,
  CircleCheck,
  Soup,
} from "lucide-react";

import "./RecipeDetails.css";

const API_URL = "http://localhost:5000/api";

function RecipeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const [activeTab, setActiveTab] = useState("ingredients");

  const [servings, setServings] = useState(1);

  // --------------------------------------------------
  // FETCH RECIPE
  // --------------------------------------------------

  useEffect(() => {
    if (!id) {
      setError("Recipe ID is missing.");
      setLoading(false);
      return;
    }

    fetchRecipe();
    checkSavedStatus();
  }, [id]);

  const fetchRecipe = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/recipes/${id}`
      );

      if (response.data?.recipe) {
        const fetchedRecipe = response.data.recipe;

        setRecipe(fetchedRecipe);

        setServings(
          Number(fetchedRecipe.servings) > 0
            ? Number(fetchedRecipe.servings)
            : 1
        );
      } else {
        setError("Recipe not found.");
      }
    } catch (err) {
      console.error("Recipe details error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load recipe."
      );
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // CHECK SAVED STATUS
  // --------------------------------------------------

  const checkSavedStatus = async () => {
    const token = localStorage.getItem("token");

    if (!token || !id) {
      return;
    }

    try {
      const response = await axios.get(
        `${API_URL}/saved-recipes/${id}/status`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setSaved(Boolean(response.data?.saved));
    } catch (err) {
      console.log("Save status unavailable.");
    }
  };

  // --------------------------------------------------
  // SAVE / REMOVE RECIPE
  // --------------------------------------------------

  const toggleSave = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!id) {
      return;
    }

    try {
      setSaving(true);

      if (saved) {
        await axios.delete(
          `${API_URL}/saved-recipes/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setSaved(false);
      } else {
        await axios.post(
          `${API_URL}/saved-recipes/${id}`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setSaved(true);
      }
    } catch (err) {
      console.error("Save recipe error:", err);

      alert(
        err.response?.data?.message ||
          "Unable to update saved recipe."
      );
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // NORMALIZE DATA
  // --------------------------------------------------

  const nutrition = recipe?.nutrition || {};

  const ingredients = Array.isArray(recipe?.ingredients)
    ? recipe.ingredients
    : [];

  const steps = Array.isArray(recipe?.steps)
    ? recipe.steps
    : [];

  const dietaryTags = Array.isArray(recipe?.dietaryTags)
    ? recipe.dietaryTags
    : [];

  // --------------------------------------------------
  // SERVING CALCULATIONS
  // --------------------------------------------------

  const originalServings =
    Number(recipe?.servings) > 0
      ? Number(recipe.servings)
      : 1;

  const servingMultiplier =
    servings / originalServings;

  const scaledIngredients = useMemo(() => {
    return ingredients.map((ingredient) => {
      const quantity = ingredient.quantity || "";

      return {
        ...ingredient,
        quantity: scaleQuantity(
          quantity,
          servingMultiplier
        ),
      };
    });
  }, [ingredients, servingMultiplier]);

  // --------------------------------------------------
  // SERVING CONTROLS
  // --------------------------------------------------

  const decreaseServing = () => {
    setServings((current) =>
      Math.max(1, current - 1)
    );
  };

  const increaseServing = () => {
    setServings((current) => current + 1);
  };

  // --------------------------------------------------
  // LOADING
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="recipe-details-page">
        <div className="recipe-details-loading">
          <div className="loading-spinner"></div>

          <h3>Preparing your recipe...</h3>

          <p>
            Please wait while we prepare the
            recipe details.
          </p>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // ERROR
  // --------------------------------------------------

  if (error || !recipe) {
    return (
      <div className="recipe-details-page">
        <div className="recipe-details-error">
          <div className="recipe-error-icon">
            <ChefHat size={34} />
          </div>

          <h2>Recipe unavailable</h2>

          <p>
            {error ||
              "We couldn't find this recipe."}
          </p>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="back-to-search-button"
          >
            <ArrowLeft size={18} />
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="recipe-details-page">

      {/* --------------------------------------------------
          HEADER
      -------------------------------------------------- */}

      <header className="recipe-details-header">
        <div className="recipe-details-header-inner">

          <button
            type="button"
            className="recipe-back-button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <ArrowLeft size={21} />
          </button>

          <div className="recipe-header-brand">
            <ChefHat size={21} />
            <span>Smart Kitchen</span>
          </div>

          <button
            type="button"
            className={`save-recipe-button ${
              saved ? "saved" : ""
            }`}
            onClick={toggleSave}
            disabled={saving}
            aria-label={
              saved
                ? "Remove saved recipe"
                : "Save recipe"
            }
          >
            {saved ? (
              <BookmarkCheck size={21} />
            ) : (
              <Bookmark size={21} />
            )}
          </button>

        </div>
      </header>

      <main className="recipe-details-main">

        {/* --------------------------------------------------
            HERO
        -------------------------------------------------- */}

        <section className="recipe-details-hero">

          <div className="recipe-details-image-container">

            {recipe.image ? (
              <img
                src={recipe.image}
                alt={recipe.title || "Recipe"}
                className="recipe-details-image"
              />
            ) : (
              <div className="recipe-details-image-placeholder">
                <ChefHat size={70} />
              </div>
            )}

            <div className="hero-image-label">
              <Soup size={15} />
              Smart Kitchen Recipe
            </div>

          </div>

          <div className="recipe-details-intro">

            <div className="recipe-details-tags">

              {recipe.cuisine && (
                <span>{recipe.cuisine}</span>
              )}

              {recipe.mealType && (
                <span>{recipe.mealType}</span>
              )}

              {recipe.difficulty && (
                <span>{recipe.difficulty}</span>
              )}

            </div>

            <h1>{recipe.title}</h1>

            <p className="recipe-details-description">
              {recipe.description ||
                "A delicious recipe prepared by Smart Kitchen."}
            </p>

            {/* QUICK INFO */}

            <div className="recipe-quick-info">

              {recipe.cookingTime && (
                <div className="quick-info-item">
                  <Clock3 size={19} />

                  <div>
                    <strong>
                      {recipe.cookingTime} min
                    </strong>

                    <span>
                      Cooking time
                    </span>
                  </div>
                </div>
              )}

              {recipe.servings && (
                <div className="quick-info-item">
                  <Users size={19} />

                  <div>
                    <strong>
                      {recipe.servings}
                    </strong>

                    <span>
                      Servings
                    </span>
                  </div>
                </div>
              )}

              {recipe.difficulty && (
                <div className="quick-info-item">
                  <ChefHat size={19} />

                  <div>
                    <strong>
                      {recipe.difficulty}
                    </strong>

                    <span>
                      Difficulty
                    </span>
                  </div>
                </div>
              )}

            </div>

            {recipe.youtube && (
              <a
                href={recipe.youtube}
                target="_blank"
                rel="noreferrer"
                className="youtube-recipe-button"
              >
                <PlayCircle size={18} />
                Watch Recipe Video
              </a>
            )}

          </div>

        </section>

        {/* --------------------------------------------------
            DIETARY TAGS
        -------------------------------------------------- */}

        {dietaryTags.length > 0 && (
          <section className="recipe-tags-section">
            {dietaryTags.map((tag, index) => (
              <span
                className="dietary-tag"
                key={`${tag}-${index}`}
              >
                <CircleCheck size={13} />
                {tag}
              </span>
            ))}
          </section>
        )}

        {/* --------------------------------------------------
            SERVING CONTROL
        -------------------------------------------------- */}

        <section className="serving-adjust-section">

          <div className="serving-adjust-content">

            <div className="serving-adjust-icon">
              <Users size={20} />
            </div>

            <div>
              <strong>
                Adjust servings
              </strong>

              <span>
                Ingredient quantities update automatically
              </span>
            </div>

          </div>

          <div className="serving-controls">

            <button
              type="button"
              onClick={decreaseServing}
              disabled={servings <= 1}
              aria-label="Decrease servings"
            >
              <Minus size={18} />
            </button>

            <strong>{servings}</strong>

            <button
              type="button"
              onClick={increaseServing}
              aria-label="Increase servings"
            >
              <Plus size={18} />
            </button>

          </div>

        </section>

        {/* --------------------------------------------------
            RECIPE CONTENT
        -------------------------------------------------- */}

        <section className="recipe-content-shell">

          {/* TABS */}

          <div className="recipe-tabs">

            <button
              type="button"
              className={
                activeTab === "ingredients"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setActiveTab("ingredients")
              }
            >
              <Utensils size={17} />
              Ingredients
            </button>

            <button
              type="button"
              className={
                activeTab === "steps"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setActiveTab("steps")
              }
            >
              <ChefHat size={17} />
              Steps
            </button>

            <button
              type="button"
              className={
                activeTab === "nutrition"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setActiveTab("nutrition")
              }
            >
              <Flame size={17} />
              Nutrition
            </button>

          </div>

          {/* --------------------------------------------------
              INGREDIENTS TAB
          -------------------------------------------------- */}

          {activeTab === "ingredients" && (
            <div className="tab-panel">

              <div className="tab-panel-heading">
                <span>
                  Preparation
                </span>

                <h2>
                  Ingredients
                </h2>

                <p>
                  Ingredients required for{" "}
                  <strong>
                    {servings}{" "}
                    {servings === 1
                      ? "serving"
                      : "servings"}
                  </strong>
                  .
                </p>
              </div>

              {scaledIngredients.length > 0 ? (
                <div className="ingredients-list">

                  {scaledIngredients.map(
                    (ingredient, index) => (
                      <div
                        className="ingredient-row"
                        key={`${ingredient.name}-${index}`}
                      >

                        <span className="ingredient-number">
                          {index + 1}
                        </span>

                        <span className="ingredient-name">
                          {ingredient.name}
                        </span>

                        <span className="ingredient-quantity">
                          {ingredient.quantity ||
                            "As required"}
                        </span>

                      </div>
                    )
                  )}

                </div>
              ) : (
                <p className="empty-recipe-message">
                  Ingredient information is not
                  available.
                </p>
              )}

            </div>
          )}

          {/* --------------------------------------------------
              STEPS TAB
          -------------------------------------------------- */}

          {activeTab === "steps" && (
            <div className="tab-panel">

              <div className="tab-panel-heading">
                <span>
                  Cooking Method
                </span>

                <h2>
                  Cooking Steps
                </h2>

                <p>
                  Follow these steps to prepare
                  your meal.
                </p>
              </div>

              {steps.length > 0 ? (
                <div className="recipe-steps">

                  {steps.map((step, index) => (
                    <div
                      className="recipe-step"
                      key={index}
                    >

                      <div className="step-number">
                        {index + 1}
                      </div>

                      <div className="step-content">

                        <span>
                          Step {index + 1}
                        </span>

                        <p>{step}</p>

                      </div>

                    </div>
                  ))}

                </div>
              ) : (
                <p className="empty-recipe-message">
                  Cooking instructions are not
                  available.
                </p>
              )}

            </div>
          )}

          {/* --------------------------------------------------
              NUTRITION TAB
          -------------------------------------------------- */}

          {activeTab === "nutrition" && (
            <div className="tab-panel nutrition-tab-panel">

              <div className="tab-panel-heading">
                <span>
                  Nutrition
                </span>

                <h2>
                  Nutrition Information
                </h2>

                <p>
                  Nutritional information per serving.
                </p>
              </div>

              <div className="nutrition-grid">

                <div className="nutrition-card">
                  <div className="nutrition-icon calories">
                    <Flame size={18} />
                  </div>

                  <div>
                    <strong>
                      {nutrition.calories || 0}
                    </strong>

                    <span>
                      Calories
                    </span>
                  </div>

                  <small>kcal</small>
                </div>

                <div className="nutrition-card">
                  <div className="nutrition-icon protein">
                    <Beef size={18} />
                  </div>

                  <div>
                    <strong>
                      {nutrition.protein || 0}
                    </strong>

                    <span>
                      Protein
                    </span>
                  </div>

                  <small>g</small>
                </div>

                <div className="nutrition-card">
                  <div className="nutrition-icon carbs">
                    <Wheat size={18} />
                  </div>

                  <div>
                    <strong>
                      {nutrition.carbs || 0}
                    </strong>

                    <span>
                      Carbs
                    </span>
                  </div>

                  <small>g</small>
                </div>

                <div className="nutrition-card">
                  <div className="nutrition-icon fat">
                    <Droplets size={18} />
                  </div>

                  <div>
                    <strong>
                      {nutrition.fat || 0}
                    </strong>

                    <span>
                      Fat
                    </span>
                  </div>

                  <small>g</small>
                </div>

              </div>

            </div>
          )}

        </section>

        {/* --------------------------------------------------
            SAVE CTA
        -------------------------------------------------- */}

        <section className="recipe-save-section">

          <div className="save-cta-icon">
            <BookmarkCheck size={21} />
          </div>

          <div className="save-cta-content">

            <h3>
              {saved
                ? "Recipe saved to your collection"
                : "Save this recipe for later"}
            </h3>

            <p>
              Keep your favourite recipes available
              in your Smart Kitchen account.
            </p>

          </div>

          <button
            type="button"
            onClick={toggleSave}
            disabled={saving}
            className={`bottom-save-button ${
              saved ? "saved" : ""
            }`}
          >
            {saved ? (
              <BookmarkCheck size={18} />
            ) : (
              <Bookmark size={18} />
            )}

            {saving
              ? "Saving..."
              : saved
              ? "Saved"
              : "Save Recipe"}
          </button>

        </section>

      </main>
    </div>
  );
}

// --------------------------------------------------
// Quantity scaling helper
// --------------------------------------------------

function scaleQuantity(quantity, multiplier) {
  if (!quantity || multiplier === 1) {
    return quantity;
  }

  const text = String(quantity).trim();

  const match = text.match(
    /^(\d+(?:\.\d+)?)(.*)$/
  );

  if (!match) {
    return text;
  }

  const number = Number(match[1]);
  const suffix = match[2];

  const scaled = number * multiplier;

  const rounded =
    Math.round(scaled * 100) / 100;

  return `${rounded}${suffix}`;
}

export default RecipeDetails;