import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save
} from "lucide-react";
import axios from "axios";

import "./AdminAddRecipe.css";

function AdminAddRecipe() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    image: "",
    cuisine: "",
    mealType: "Dinner",
    servings: 2,
    cookingTime: 30,
    difficulty: "Easy",
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    dietaryTags: ""
  });

  const [ingredients, setIngredients] = useState([
    { name: "", quantity: "" }
  ]);

  const [steps, setSteps] = useState([""]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((current) => ({
      ...current,
      [name]: value
    }));
  };

  const addIngredient = () => {
    setIngredients((current) => [
      ...current,
      { name: "", quantity: "" }
    ]);
  };

  const removeIngredient = (index) => {
    setIngredients((current) =>
      current.filter((_, i) => i !== index)
    );
  };

  const updateIngredient = (index, field, value) => {
    setIngredients((current) =>
      current.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  const addStep = () => {
    setSteps((current) => [...current, ""]);
  };

  const removeStep = (index) => {
    setSteps((current) =>
      current.filter((_, i) => i !== index)
    );
  };

  const updateStep = (index, value) => {
    setSteps((current) =>
      current.map((step, i) =>
        i === index ? value : step
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!form.title.trim()) {
      setError("Recipe title is required.");
      return;
    }

    const validIngredients = ingredients.filter(
      (item) =>
        item.name.trim() &&
        item.quantity.trim()
    );

    if (validIngredients.length === 0) {
      setError("Add at least one ingredient.");
      return;
    }

    const validSteps = steps.filter(
      (step) => step.trim()
    );

    if (validSteps.length === 0) {
      setError("Add at least one cooking step.");
      return;
    }

    try {
      setLoading(true);

      const token = localStorage.getItem("adminToken");

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        image: form.image.trim(),
        cuisine: form.cuisine.trim(),
        mealType: form.mealType,
        servings: Number(form.servings),
        cookingTime: Number(form.cookingTime),
        difficulty: form.difficulty,

        ingredients: validIngredients,

        steps: validSteps,

        nutrition: {
          calories: Number(form.calories) || 0,
          protein: Number(form.protein) || 0,
          carbs: Number(form.carbs) || 0,
          fat: Number(form.fat) || 0
        },

        dietaryTags: form.dietaryTags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)
      };

      await axios.post(
        "http://localhost:5000/api/recipes",
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      navigate("/admin/recipes");

    } catch (error) {
      console.error("Add recipe error:", error);

      setError(
        error.response?.data?.message ||
        "Failed to create recipe."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-add-recipe-page">

      <header className="admin-add-recipe-header">

        <div className="admin-add-header-left">

          <button
            type="button"
            className="admin-back-button"
            onClick={() => navigate("/admin/recipes")}
          >
            <ArrowLeft size={18} />
          </button>

          <div>
            <p>Add content</p>
            <h1>Create Recipe</h1>
          </div>

        </div>

      </header>

      <main className="admin-add-recipe-content">

        <form onSubmit={handleSubmit}>

          {/* Basic Information */}

          <section className="admin-form-card">

            <div className="admin-form-heading">
              <h2>Basic information</h2>
              <p>
                Add the main details users will see.
              </p>
            </div>

            <div className="admin-form-grid">

              <div className="admin-field full">
                <label>Recipe name *</label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Paneer Butter Masala"
                  required
                />
              </div>

              <div className="admin-field full">
                <label>Description</label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Short description of the recipe..."
                  rows="3"
                />
              </div>

              <div className="admin-field full">
                <label>Image URL</label>

                <input
                  name="image"
                  value={form.image}
                  onChange={handleChange}
                  placeholder="https://example.com/recipe-image.jpg"
                />
              </div>

              <div className="admin-field">
                <label>Cuisine</label>

                <input
                  name="cuisine"
                  value={form.cuisine}
                  onChange={handleChange}
                  placeholder="Indian"
                />
              </div>

              <div className="admin-field">
                <label>Meal type</label>

                <select
                  name="mealType"
                  value={form.mealType}
                  onChange={handleChange}
                >
                  <option>Breakfast</option>
                  <option>Lunch</option>
                  <option>Dinner</option>
                  <option>Snack</option>
                </select>
              </div>

              <div className="admin-field">
                <label>Servings</label>

                <input
                  type="number"
                  min="1"
                  name="servings"
                  value={form.servings}
                  onChange={handleChange}
                />
              </div>

              <div className="admin-field">
                <label>Cooking time (minutes)</label>

                <input
                  type="number"
                  min="1"
                  name="cookingTime"
                  value={form.cookingTime}
                  onChange={handleChange}
                />
              </div>

              <div className="admin-field">
                <label>Difficulty</label>

                <select
                  name="difficulty"
                  value={form.difficulty}
                  onChange={handleChange}
                >
                  <option>Easy</option>
                  <option>Medium</option>
                  <option>Hard</option>
                </select>
              </div>

              <div className="admin-field">
                <label>Dietary tags</label>

                <input
                  name="dietaryTags"
                  value={form.dietaryTags}
                  onChange={handleChange}
                  placeholder="Vegetarian, High Protein"
                />

                <small>
                  Separate multiple tags with commas.
                </small>
              </div>

            </div>

          </section>

          {/* Ingredients */}

          <section className="admin-form-card">

            <div className="admin-form-heading-row">

              <div className="admin-form-heading">
                <h2>Ingredients</h2>
                <p>
                  Add every ingredient and its quantity.
                </p>
              </div>

              <button
                type="button"
                className="admin-small-add"
                onClick={addIngredient}
              >
                <Plus size={16} />
                Add
              </button>

            </div>

            <div className="admin-dynamic-list">

              {ingredients.map((ingredient, index) => (

                <div
                  className="admin-dynamic-row"
                  key={index}
                >

                  <span className="admin-row-number">
                    {index + 1}
                  </span>

                  <input
                    value={ingredient.name}
                    onChange={(e) =>
                      updateIngredient(
                        index,
                        "name",
                        e.target.value
                      )
                    }
                    placeholder="Ingredient name"
                  />

                  <input
                    value={ingredient.quantity}
                    onChange={(e) =>
                      updateIngredient(
                        index,
                        "quantity",
                        e.target.value
                      )
                    }
                    placeholder="Quantity e.g. 200 g"
                  />

                  {ingredients.length > 1 && (
                    <button
                      type="button"
                      className="admin-remove-button"
                      onClick={() =>
                        removeIngredient(index)
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  )}

                </div>

              ))}

            </div>

          </section>

          {/* Steps */}

          <section className="admin-form-card">

            <div className="admin-form-heading-row">

              <div className="admin-form-heading">
                <h2>Cooking steps</h2>
                <p>
                  Add the instructions in the correct order.
                </p>
              </div>

              <button
                type="button"
                className="admin-small-add"
                onClick={addStep}
              >
                <Plus size={16} />
                Add step
              </button>

            </div>

            <div className="admin-steps-list">

              {steps.map((step, index) => (

                <div
                  className="admin-step-row"
                  key={index}
                >

                  <span className="admin-step-number">
                    {index + 1}
                  </span>

                  <textarea
                    value={step}
                    onChange={(e) =>
                      updateStep(
                        index,
                        e.target.value
                      )
                    }
                    placeholder={`Describe step ${index + 1}...`}
                    rows="2"
                  />

                  {steps.length > 1 && (
                    <button
                      type="button"
                      className="admin-remove-button"
                      onClick={() =>
                        removeStep(index)
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  )}

                </div>

              ))}

            </div>

          </section>

          {/* Nutrition */}

          <section className="admin-form-card">

            <div className="admin-form-heading">
              <h2>Nutrition</h2>
              <p>
                Nutrition values per serving.
              </p>
            </div>

            <div className="admin-form-grid nutrition-form">

              <div className="admin-field">
                <label>Calories</label>
                <input
                  type="number"
                  min="0"
                  name="calories"
                  value={form.calories}
                  onChange={handleChange}
                />
              </div>

              <div className="admin-field">
                <label>Protein (g)</label>
                <input
                  type="number"
                  min="0"
                  name="protein"
                  value={form.protein}
                  onChange={handleChange}
                />
              </div>

              <div className="admin-field">
                <label>Carbs (g)</label>
                <input
                  type="number"
                  min="0"
                  name="carbs"
                  value={form.carbs}
                  onChange={handleChange}
                />
              </div>

              <div className="admin-field">
                <label>Fat (g)</label>
                <input
                  type="number"
                  min="0"
                  name="fat"
                  value={form.fat}
                  onChange={handleChange}
                />
              </div>

            </div>

          </section>

          {error && (
            <div className="admin-form-error">
              {error}
            </div>
          )}

          <div className="admin-form-footer">

            <button
              type="button"
              className="admin-cancel-button"
              onClick={() => navigate("/admin/recipes")}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="admin-save-button"
              disabled={loading}
            >
              <Save size={17} />

              {loading
                ? "Saving..."
                : "Save Recipe"}
            </button>

          </div>

        </form>

      </main>

    </div>
  );
}

export default AdminAddRecipe;