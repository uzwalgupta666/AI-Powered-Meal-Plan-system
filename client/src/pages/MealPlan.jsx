import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import axios from "axios";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Sparkles,
  Trash2,
  Utensils,
  RefreshCw,
  ChefHat,
  AlertCircle,
  Eye,
  Flame,
  Beef,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import "./MealPlan.css";

const API_URL = "http://localhost:5000/api";

const MEAL_ORDER = [
  "Breakfast",
  "Morning Snack",
  "Lunch",
  "Evening Snack",
  "Dinner",
];

const emptyForm = {
  foodPreference: "Vegetarian",
  age: "",
  weight: "",
  height: "",
  goal: "Maintain Weight",
  allergies: "",
  avoidFoods: "",
  healthConditions: "",
  mealsPerDay: 3,
  cuisine: "",
  otherPreferences: "",
};

function splitList(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatDate(date) {
  if (!date) return "";

  return new Date(date).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}

function getToken() {
  return (
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    ""
  );
}

function MealPlan() {
  const navigate = useNavigate();

  const [form, setForm] =
    useState(emptyForm);

  const [mealPlan, setMealPlan] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [generating, setGenerating] =
    useState(false);

  const [removing, setRemoving] =
    useState("");

  const [openingRecipe, setOpeningRecipe] =
    useState("");

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [selectedDay, setSelectedDay] =
    useState(0);

  const token = getToken();

  const authConfig = useMemo(
    () => ({
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),
    [token]
  );

  // =====================================================
  // LOAD
  // =====================================================

  const loadMealPlan = async () => {
    try {
      setLoading(true);
      setError("");

      if (!token) {
        setError(
          "Please login again before using Meal Plan."
        );
        return;
      }

      const response = await axios.get(
        `${API_URL}/meal-plan`,
        authConfig
      );

      if (response.data?.success) {
        const plan =
          response.data.mealPlan;

        setMealPlan(plan);

        if (plan?.preferences) {
          setForm({
            ...emptyForm,
            ...plan.preferences,

            allergies:
              Array.isArray(
                plan.preferences.allergies
              )
                ? plan.preferences.allergies.join(
                    ", "
                  )
                : plan.preferences.allergies ||
                  "",

            avoidFoods:
              Array.isArray(
                plan.preferences.avoidFoods
              )
                ? plan.preferences.avoidFoods.join(
                    ", "
                  )
                : plan.preferences.avoidFoods ||
                  "",

            healthConditions:
              Array.isArray(
                plan.preferences
                  .healthConditions
              )
                ? plan.preferences.healthConditions.join(
                    ", "
                  )
                : plan.preferences
                    .healthConditions || "",
          });
        }
      }
    } catch (err) {
      console.error(
        "Meal plan load error:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Failed to load meal plan."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMealPlan();
  }, []);

  // =====================================================
  // INPUT
  // =====================================================

  const handleChange = (event) => {
    const {
      name,
      value,
    } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // =====================================================
  // GENERATE
  // =====================================================

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      setError("");
      setSuccess("");

      if (!token) {
        setError(
          "Your login session has expired. Please login again."
        );
        return;
      }

      if (
        !form.age ||
        !form.weight ||
        !form.height
      ) {
        setError(
          "Please enter age, weight and height."
        );
        return;
      }

      const meals =
        Number(form.mealsPerDay);

      if (
        meals < 3 ||
        meals > 5
      ) {
        setError(
          "Meals per day must be between 3 and 5."
        );
        return;
      }

      const payload = {
        foodPreference:
          form.foodPreference,

        age: Number(form.age),
        weight: Number(form.weight),
        height: Number(form.height),

        goal: form.goal,

        allergies:
          splitList(form.allergies),

        avoidFoods:
          splitList(form.avoidFoods),

        healthConditions:
          splitList(
            form.healthConditions
          ),

        mealsPerDay: meals,

        cuisine:
          form.cuisine.trim(),

        otherPreferences:
          form.otherPreferences.trim(),
      };

      const response =
        await axios.post(
          `${API_URL}/meal-plan/generate`,
          payload,
          authConfig
        );

      if (response.data?.success) {
        setMealPlan(
          response.data.mealPlan
        );

        setSelectedDay(0);

        setSuccess(
          `Your 7-day ${meals}-meal-per-day plan has been generated successfully.`
        );
      } else {
        throw new Error(
          response.data?.message ||
            "Meal plan generation failed."
        );
      }
    } catch (err) {
      console.error(
        "Generate meal plan error:",
        err
      );

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to generate meal plan."
      );
    } finally {
      setGenerating(false);
    }
  };

  // =====================================================
  // VIEW RECIPE
  // =====================================================

  // =====================================================
// VIEW RECIPE
// =====================================================

const handleViewRecipe = async (meal) => {
  if (!meal?.title) return;

  const recipeKey = meal.recipeId || meal.title;

  try {
    setOpeningRecipe(recipeKey);
    setError("");
    setSuccess("");

    // -------------------------------------------------
    // 1. EXISTING RECIPE
    // -------------------------------------------------

    if (meal.recipeId) {
      navigate(`/recipe/${meal.recipeId}`);
      return;
    }

    // -------------------------------------------------
    // 2. GENERATE / FETCH RECIPE USING AI CHEF
    // -------------------------------------------------

    const query = `${meal.title} recipe`;

    const response = await axios.get(
      `${API_URL}/generated-recipes`,
      {
        params: {
          query,
        },
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = response.data;

    /*
      Different backend response shapes ko support karne
      ke liye multiple possibilities check kar rahe hain.
    */

    const generatedRecipe =
      data?.recipe ||
      data?.generatedRecipe ||
      data?.data?.recipe ||
      data?.data;

    const recipeId =
      generatedRecipe?._id ||
      generatedRecipe?.id;

    if (data?.success && recipeId) {
      navigate(`/recipe/${recipeId}`);
      return;
    }

    throw new Error(
      data?.message ||
      "Recipe could not be generated right now."
    );

  } catch (err) {
    console.error("View recipe error:", err);

    setError(
      err.response?.data?.message ||
      err.message ||
      "Unable to open this recipe right now. Please try again."
    );
  } finally {
    setOpeningRecipe("");
  }
};

  // =====================================================
  // REMOVE
  // =====================================================

  const handleRemoveMeal = async (
    date,
    mealType
  ) => {
    const removeKey =
      `${date}-${mealType}`;

    try {
      setRemoving(removeKey);
      setError("");
      setSuccess("");

      const response =
        await axios.delete(
          `${API_URL}/meal-plan/meal`,
          {
            headers: {
              Authorization:
                `Bearer ${token}`,
            },

            data: {
              date,
              mealType,
            },
          }
        );

      if (response.data?.success) {
        setMealPlan(
          response.data.mealPlan
        );

        setSuccess(
          `${mealType} removed from your meal plan.`
        );
      }
    } catch (err) {
      console.error(
        "Remove meal error:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Failed to remove meal."
      );
    } finally {
      setRemoving("");
    }
  };

  // =====================================================
  // CURRENT DAY
  // =====================================================

  const currentDay =
    mealPlan?.days?.[selectedDay];

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="meal-plan-page">
        <div className="meal-plan-loading">
          <Loader2
            size={34}
            className="spin"
          />

          <p>
            Loading your meal plan...
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <div className="meal-plan-page">

      <div className="meal-plan-overlay" />

      <div className="meal-plan-content">

        {/* HEADER */}

        <header className="meal-plan-header">

          <div className="meal-plan-brand">

            <div className="meal-plan-icon">
              <ChefHat size={28} />
            </div>

            <div>
              <div className="eyebrow">
                SMART KITCHEN
              </div>

              <h1>
                AI Meal Planner
              </h1>

              <p>
                Your personalized weekly
                kitchen companion.
              </p>
            </div>

          </div>

          <button
            className="meal-plan-refresh-btn"
            onClick={loadMealPlan}
            disabled={
              loading ||
              generating
            }
          >
            <RefreshCw size={17} />
            Refresh
          </button>

        </header>

        {/* ALERTS */}

        {error && (
          <div className="meal-plan-alert error">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="meal-plan-alert success">
            <Sparkles size={19} />
            <span>{success}</span>
          </div>
        )}

        {/* PROFILE */}

        <section className="meal-plan-card">

          <div className="section-heading">

            <div>
              <span className="section-kicker">
                PERSONALIZATION
              </span>

              <h2>
                Your Profile
              </h2>

              <p>
                Tell the AI about your
                lifestyle and goals.
              </p>
            </div>

            <Sparkles size={22} />

          </div>

          <div className="meal-plan-grid">

            <div className="field">
              <label>
                Food Preference
              </label>

              <select
                name="foodPreference"
                value={
                  form.foodPreference
                }
                onChange={
                  handleChange
                }
              >
                <option>
                  Vegetarian
                </option>

                <option>
                  Eggetarian
                </option>

                <option>
                  Non-Vegetarian
                </option>
              </select>
            </div>

            <div className="field">
              <label>Age</label>

              <input
                type="number"
                name="age"
                min="1"
                max="120"
                value={form.age}
                onChange={
                  handleChange
                }
                placeholder="e.g. 21"
              />
            </div>

            <div className="field">
              <label>
                Weight (kg)
              </label>

              <input
                type="number"
                name="weight"
                min="1"
                max="500"
                value={form.weight}
                onChange={
                  handleChange
                }
                placeholder="e.g. 60"
              />
            </div>

            <div className="field">
              <label>
                Height (cm)
              </label>

              <input
                type="number"
                name="height"
                min="30"
                max="300"
                value={form.height}
                onChange={
                  handleChange
                }
                placeholder="e.g. 170"
              />
            </div>

            <div className="field">
              <label>Goal</label>

              <select
                name="goal"
                value={form.goal}
                onChange={
                  handleChange
                }
              >
                <option>
                  Weight Loss
                </option>

                <option>
                  Maintain Weight
                </option>

                <option>
                  Weight Gain
                </option>
              </select>
            </div>

            <div className="field">
              <label>
                Meals Per Day
              </label>

              <select
                name="mealsPerDay"
                value={
                  form.mealsPerDay
                }
                onChange={
                  handleChange
                }
              >
                <option value={3}>
                  3 Meals
                </option>

                <option value={4}>
                  4 Meals
                </option>

                <option value={5}>
                  5 Meals
                </option>
              </select>
            </div>

          </div>

        </section>

        {/* DIETARY */}

        <section className="meal-plan-card">

          <div className="section-heading">

            <div>
              <span className="section-kicker">
                DIETARY PREFERENCES
              </span>

              <h2>
                Make it fit you
              </h2>

              <p>
                Add allergies, foods to
                avoid and cuisine preferences.
              </p>
            </div>

            <Utensils size={22} />

          </div>

          <div className="meal-plan-grid">

            <div className="field">
              <label>
                Allergies
              </label>

              <input
                type="text"
                name="allergies"
                value={
                  form.allergies
                }
                onChange={
                  handleChange
                }
                placeholder="e.g. peanuts, dairy"
              />
            </div>

            <div className="field">
              <label>
                Foods to Avoid
              </label>

              <input
                type="text"
                name="avoidFoods"
                value={
                  form.avoidFoods
                }
                onChange={
                  handleChange
                }
                placeholder="e.g. mushrooms, sugar"
              />
            </div>

            <div className="field">
              <label>
                Health / Dietary Conditions
              </label>

              <input
                type="text"
                name="healthConditions"
                value={
                  form.healthConditions
                }
                onChange={
                  handleChange
                }
                placeholder="e.g. diabetes"
              />
            </div>

            <div className="field">
              <label>
                Cuisine Preference
              </label>

              <input
                type="text"
                name="cuisine"
                value={
                  form.cuisine
                }
                onChange={
                  handleChange
                }
                placeholder="e.g. Indian, Maharashtrian"
              />
            </div>

          </div>

          <div className="field full-width">
            <label>
              Other Preferences
            </label>

            <textarea
              name="otherPreferences"
              value={
                form.otherPreferences
              }
              onChange={
                handleChange
              }
              rows={4}
              placeholder="Example: high protein, low oil, budget friendly..."
            />
          </div>

          <button
            className="generate-meal-plan-btn"
            onClick={
              handleGenerate
            }
            disabled={
              generating
            }
          >
            {generating ? (
              <>
                <Loader2
                  size={19}
                  className="spin"
                />

                Generating your plan...
              </>
            ) : (
              <>
                <Sparkles size={19} />

                Generate 7-Day Meal Plan
              </>
            )}
          </button>

        </section>

        {/* WEEKLY PLAN */}

        {mealPlan && (
          <section className="meal-plan-card generated-plan">

            <div className="section-heading">

              <div>
                <span className="section-kicker">
                  YOUR WEEK
                </span>

                <h2>
                  Weekly Meal Plan
                </h2>

                <p>
                  {mealPlan.weekStartDate
                    ? `Week starting ${formatDate(
                        mealPlan.weekStartDate
                      )}`
                    : "Personalized weekly plan"}
                </p>
              </div>

              <CalendarDays size={22} />

            </div>

            {/* DAYS */}

            <div className="day-navigation">

              <button
                className="day-arrow"
                onClick={() =>
                  setSelectedDay(
                    Math.max(
                      selectedDay - 1,
                      0
                    )
                  )
                }
                disabled={
                  selectedDay === 0
                }
              >
                <ChevronLeft
                  size={19}
                />
              </button>

              <div className="day-tabs">

                {mealPlan.days.map(
                  (day, index) => (
                    <button
                      key={index}
                      className={
                        selectedDay ===
                        index
                          ? "active"
                          : ""
                      }
                      onClick={() =>
                        setSelectedDay(
                          index
                        )
                      }
                    >
                      <span>
                        Day {index + 1}
                      </span>

                      <small>
                        {formatDate(
                          day.date
                        )}
                      </small>
                    </button>
                  )
                )}

              </div>

              <button
                className="day-arrow"
                onClick={() =>
                  setSelectedDay(
                    Math.min(
                      selectedDay + 1,
                      mealPlan.days
                        .length - 1
                    )
                  )
                }
                disabled={
                  selectedDay ===
                  mealPlan.days.length - 1
                }
              >
                <ChevronRight
                  size={19}
                />
              </button>

            </div>

            {/* CURRENT DAY */}

            {currentDay && (
              <div className="current-day">

                <div className="current-day-heading">

                  <div>
                    <span>
                      DAY {selectedDay + 1}
                    </span>

                    <h3>
                      {formatDate(
                        currentDay.date
                      )}
                    </h3>
                  </div>

                  <div className="meal-count">
                    <strong>
                      {currentDay.meals?.length || 0}
                    </strong>

                    <span>
                      meals planned
                    </span>
                  </div>

                </div>

                <div className="meal-list">

                  {MEAL_ORDER.map(
                    (mealType, index) => {

                      const meal =
                        currentDay.meals?.find(
                          (item) =>
                            item.mealType ===
                            mealType
                        );

                      if (!meal) {
                        return (
                          <div
                            className="meal-card empty"
                            key={mealType}
                          >
                            <div className="meal-card-number">
                              {index + 1}
                            </div>

                            <div>
                              <span className="meal-type">
                                {mealType}
                              </span>

                              <h4>
                                No meal planned
                              </h4>
                            </div>
                          </div>
                        );
                      }

                      const recipe =
                        meal.recipe;

                      const title =
                        meal.title ||
                        recipe?.title ||
                        recipe?.name ||
                        "Meal";

                      const reason =
                        meal.reason ||
                        recipe?.description ||
                        "Personalized meal suggestion.";

                      const removeKey =
                        `${currentDay.date}-${mealType}`;

                      const recipeKey =
                        meal.recipeId ||
                        meal.title;

                      const isOpening =
                        openingRecipe ===
                        recipeKey;

                      return (
                        <article
                          className="meal-card"
                          key={mealType}
                        >

                          <div className="meal-card-number">
                            {index + 1}
                          </div>

                          <div className="meal-card-icon">
                            <Utensils
                              size={21}
                            />
                          </div>

                          <div className="meal-card-content">

                            <div className="meal-card-top">

                              <span className="meal-type">
                                {mealType}
                              </span>

                              {recipe && (
                                <span className="recipe-found">
                                  Recipe available
                                </span>
                              )}

                            </div>

                            <h4>
                              {title}
                            </h4>

                            <p>
                              {reason}
                            </p>

                            {recipe && (
                              <div className="recipe-meta">

                                {recipe.calories != null && (
                                  <span>
                                    <Flame size={14} />
                                    {recipe.calories}
                                    {" "}kcal
                                  </span>
                                )}

                                {recipe.protein != null && (
                                  <span>
                                    <Beef size={14} />
                                    {recipe.protein}g
                                    {" "}protein
                                  </span>
                                )}

                              </div>
                            )}

                            <div className="meal-card-actions">

                              <button
                                className="view-recipe-btn"
                                onClick={() =>
                                  handleViewRecipe(
                                    meal
                                  )
                                }
                                disabled={
                                  isOpening
                                }
                              >
                                {isOpening ? (
                                  <>
                                    <Loader2
                                      size={16}
                                      className="spin"
                                    />

                                    Preparing...
                                  </>
                                ) : (
                                  <>
                                    <Eye size={16} />

                                    View Recipe
                                  </>
                                )}
                              </button>

                              <button
                                className="remove-meal-btn"
                                onClick={() =>
                                  handleRemoveMeal(
                                    currentDay.date,
                                    mealType
                                  )
                                }
                                disabled={
                                  removing ===
                                  removeKey
                                }
                                title="Remove meal"
                              >
                                {removing ===
                                removeKey ? (
                                  <Loader2
                                    size={18}
                                    className="spin"
                                  />
                                ) : (
                                  <Trash2
                                    size={18}
                                  />
                                )}
                              </button>

                            </div>

                          </div>

                        </article>
                      );
                    }
                  )}

                </div>

              </div>
            )}

          </section>
        )}

        {/* EMPTY */}

        {!mealPlan &&
          !generating && (
            <section className="meal-plan-empty">

              <div className="meal-plan-empty-icon">
                <ChefHat size={34} />
              </div>

              <h2>
                Your kitchen is ready
              </h2>

              <p>
                Fill in your profile above
                and create your personalized
                weekly meal plan.
              </p>

            </section>
          )}

      </div>
    </div>
  );
}

export default MealPlan;