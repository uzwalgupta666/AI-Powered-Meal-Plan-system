import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  ChefHat
} from "lucide-react";

import "./AdminEditRecipe.css";

function AdminEditRecipe() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    image: "",
    cuisine: "",
    mealType: "",
    servings: 2,
    cookingTime: 30,
    difficulty: "Easy",
    dietaryTags: "",
    ingredients: [
      { name: "", quantity: "" }
    ],
    steps: [""],
    nutrition: {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0
    }
  });

  useEffect(() => {
    const fetchRecipe = async () => {
      try {
        const response = await axios.get(
          `http://localhost:5000/api/recipes/${id}`
        );

        const recipe = response.data.recipe;

        setFormData({
          title: recipe.title || "",
          description: recipe.description || "",
          image: recipe.image || "",
          cuisine: recipe.cuisine || "",
          mealType: recipe.mealType || "",
          servings: recipe.servings || 2,
          cookingTime: recipe.cookingTime || 30,
          difficulty: recipe.difficulty || "Easy",
          dietaryTags: (recipe.dietaryTags || []).join(", "),
          ingredients:
            recipe.ingredients?.length
              ? recipe.ingredients
              : [{ name: "", quantity: "" }],
          steps:
            recipe.steps?.length
              ? recipe.steps
              : [""],
          nutrition: {
            calories: recipe.nutrition?.calories || 0,
            protein: recipe.nutrition?.protein || 0,
            carbs: recipe.nutrition?.carbs || 0,
            fat: recipe.nutrition?.fat || 0
          }
        });

      } catch (err) {
        console.error("Fetch recipe error:", err);

        setError(
          err.response?.data?.message ||
          "Failed to load recipe"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRecipe();
  }, [id]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleNutritionChange = (event) => {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      nutrition: {
        ...prev.nutrition,
        [name]: value
      }
    }));
  };

  const handleIngredientChange = (index, field, value) => {
    setFormData((prev) => {
      const ingredients = [...prev.ingredients];

      ingredients[index] = {
        ...ingredients[index],
        [field]: value
      };

      return {
        ...prev,
        ingredients
      };
    });
  };

  const addIngredient = () => {
    setFormData((prev) => ({
      ...prev,
      ingredients: [
        ...prev.ingredients,
        { name: "", quantity: "" }
      ]
    }));
  };

  const removeIngredient = (index) => {
    setFormData((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter(
        (_, itemIndex) => itemIndex !== index
      )
    }));
  };

  const handleStepChange = (index, value) => {
    setFormData((prev) => {
      const steps = [...prev.steps];

      steps[index] = value;

      return {
        ...prev,
        steps
      };
    });
  };

  const addStep = () => {
    setFormData((prev) => ({
      ...prev,
      steps: [...prev.steps, ""]
    }));
  };

  const removeStep = (index) => {
    setFormData((prev) => ({
      ...prev,
      steps: prev.steps.filter(
        (_, itemIndex) => itemIndex !== index
      )
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    if (!formData.title.trim()) {
      setError("Recipe title is required.");
      return;
    }

    const validIngredients = formData.ingredients.filter(
      (item) =>
        item.name.trim() &&
        item.quantity.trim()
    );

    const validSteps = formData.steps.filter(
      (step) => step.trim()
    );

    if (validIngredients.length === 0) {
      setError("Add at least one ingredient.");
      return;
    }

    if (validSteps.length === 0) {
      setError("Add at least one cooking step.");
      return;
    }

    try {
      setSaving(true);

      const token = localStorage.getItem("adminToken");

      const payload = {
        ...formData,

        servings: Number(formData.servings),
        cookingTime: Number(formData.cookingTime),

        dietaryTags: formData.dietaryTags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),

        ingredients: validIngredients,

        steps: validSteps,

        nutrition: {
          calories: Number(formData.nutrition.calories),
          protein: Number(formData.nutrition.protein),
          carbs: Number(formData.nutrition.carbs),
          fat: Number(formData.nutrition.fat)
        }
      };

      await axios.put(
        `http://localhost:5000/api/recipes/${id}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      navigate("/admin/recipes");

    } catch (err) {
      console.error("Update recipe error:", err);

      setError(
        err.response?.data?.message ||
        "Failed to update recipe."
      );

    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-edit-loading">
        Loading recipe...
      </div>
    );
  }

  return (
    <div className="admin-edit-page">

      <header className="admin-edit-header">

        <button
          className="admin-edit-back"
          onClick={() => navigate("/admin/recipes")}
        >
          <ArrowLeft size={18} />
          Back to Recipes
        </button>

        <div className="admin-edit-heading">
          <div className="admin-edit-heading-icon">
            <ChefHat size={22} />
          </div>

          <div>
            <span>Administration</span>
            <h1>Edit Recipe</h1>
          </div>
        </div>

      </header>

      <main className="admin-edit-content">

        <form
          className="admin-edit-form"
          onSubmit={handleSubmit}
        >

          {error && (
            <div className="admin-edit-error">
              {error}
            </div>
          )}

          {/* BASIC INFORMATION */}

          <section className="admin-edit-card">

            <div className="admin-edit-card-heading">
              <h2>Basic information</h2>
              <p>
                Update the main details of this recipe.
              </p>
            </div>

            <div className="admin-edit-grid">

              <label className="admin-edit-field full">
                <span>Recipe title *</span>

                <input
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. Paneer Butter Masala"
                />
              </label>

              <label className="admin-edit-field full">
                <span>Description</span>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="3"
                  placeholder="Describe the recipe..."
                />
              </label>

              <label className="admin-edit-field full">
                <span>Image URL</span>

                <input
                  name="image"
                  value={formData.image}
                  onChange={handleChange}
                  placeholder="https://example.com/recipe.jpg"
                />
              </label>

              <label className="admin-edit-field">
                <span>Cuisine</span>

                <input
                  name="cuisine"
                  value={formData.cuisine}
                  onChange={handleChange}
                  placeholder="Indian"
                />
              </label>

              <label className="admin-edit-field">
                <span>Meal type</span>

                <input
                  name="mealType"
                  value={formData.mealType}
                  onChange={handleChange}
                  placeholder="Dinner"
                />
              </label>

              <label className="admin-edit-field">
                <span>Servings</span>

                <input
                  type="number"
                  min="1"
                  name="servings"
                  value={formData.servings}
                  onChange={handleChange}
                />
              </label>

              <label className="admin-edit-field">
                <span>Cooking time (minutes)</span>

                <input
                  type="number"
                  min="1"
                  name="cookingTime"
                  value={formData.cookingTime}
                  onChange={handleChange}
                />
              </label>

              <label className="admin-edit-field">
                <span>Difficulty</span>

                <select
                  name="difficulty"
                  value={formData.difficulty}
                  onChange={handleChange}
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </label>

              <label className="admin-edit-field">
                <span>Dietary tags</span>

                <input
                  name="dietaryTags"
                  value={formData.dietaryTags}
                  onChange={handleChange}
                  placeholder="Vegetarian, High Protein"
                />
              </label>

            </div>

          </section>


          {/* INGREDIENTS */}

          <section className="admin-edit-card">

            <div className="admin-edit-card-heading row">

              <div>
                <h2>Ingredients</h2>
                <p>
                  Add or update the ingredients.
                </p>
              </div>

              <button
                type="button"
                className="admin-edit-add-btn"
                onClick={addIngredient}
              >
                <Plus size={17} />
                Add ingredient
              </button>

            </div>

            <div className="admin-edit-list">

              {formData.ingredients.map(
                (ingredient, index) => (

                  <div
                    className="admin-edit-list-row"
                    key={index}
                  >

                    <input
                      value={ingredient.name}
                      onChange={(event) =>
                        handleIngredientChange(
                          index,
                          "name",
                          event.target.value
                        )
                      }
                      placeholder="Ingredient name"
                    />

                    <input
                      value={ingredient.quantity}
                      onChange={(event) =>
                        handleIngredientChange(
                          index,
                          "quantity",
                          event.target.value
                        )
                      }
                      placeholder="Quantity"
                    />

                    <button
                      type="button"
                      className="admin-edit-remove-btn"
                      onClick={() =>
                        removeIngredient(index)
                      }
                      disabled={
                        formData.ingredients.length === 1
                      }
                      aria-label="Remove ingredient"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>

                )
              )}

            </div>

          </section>


          {/* STEPS */}

          <section className="admin-edit-card">

            <div className="admin-edit-card-heading row">

              <div>
                <h2>Cooking steps</h2>
                <p>
                  Arrange the recipe instructions step by step.
                </p>
              </div>

              <button
                type="button"
                className="admin-edit-add-btn"
                onClick={addStep}
              >
                <Plus size={17} />
                Add step
              </button>

            </div>

            <div className="admin-edit-steps">

              {formData.steps.map((step, index) => (

                <div
                  className="admin-edit-step-row"
                  key={index}
                >

                  <div className="admin-edit-step-number">
                    {index + 1}
                  </div>

                  <textarea
                    value={step}
                    onChange={(event) =>
                      handleStepChange(
                        index,
                        event.target.value
                      )
                    }
                    placeholder={`Step ${index + 1}`}
                    rows="2"
                  />

                  <button
                    type="button"
                    className="admin-edit-remove-btn"
                    onClick={() =>
                      removeStep(index)
                    }
                    disabled={
                      formData.steps.length === 1
                    }
                    aria-label="Remove step"
                  >
                    <Trash2 size={17} />
                  </button>

                </div>

              ))}

            </div>

          </section>


          {/* NUTRITION */}

          <section className="admin-edit-card">

            <div className="admin-edit-card-heading">
              <h2>Nutrition</h2>
              <p>
                Update approximate nutritional information.
              </p>
            </div>

            <div className="admin-edit-grid nutrition-grid">

              <label className="admin-edit-field">
                <span>Calories</span>

                <input
                  type="number"
                  min="0"
                  name="calories"
                  value={formData.nutrition.calories}
                  onChange={handleNutritionChange}
                />
              </label>

              <label className="admin-edit-field">
                <span>Protein (g)</span>

                <input
                  type="number"
                  min="0"
                  name="protein"
                  value={formData.nutrition.protein}
                  onChange={handleNutritionChange}
                />
              </label>

              <label className="admin-edit-field">
                <span>Carbs (g)</span>

                <input
                  type="number"
                  min="0"
                  name="carbs"
                  value={formData.nutrition.carbs}
                  onChange={handleNutritionChange}
                />
              </label>

              <label className="admin-edit-field">
                <span>Fat (g)</span>

                <input
                  type="number"
                  min="0"
                  name="fat"
                  value={formData.nutrition.fat}
                  onChange={handleNutritionChange}
                />
              </label>

            </div>

          </section>


          {/* ACTIONS */}

          <div className="admin-edit-actions">

            <button
              type="button"
              className="admin-edit-cancel"
              onClick={() => navigate("/admin/recipes")}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="admin-edit-save"
              disabled={saving}
            >
              <Save size={18} />

              {saving
                ? "Saving changes..."
                : "Save changes"}
            </button>

          </div>

        </form>

      </main>

    </div>
  );
}

export default AdminEditRecipe;