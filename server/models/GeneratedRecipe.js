const mongoose = require("mongoose");

const generatedRecipeSchema = new mongoose.Schema(
  {
    // Original search/query text
    query: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },

    // Unique internal key.
    // For Meal Plan recipes this will be generated uniquely
    // so multiple users/weeks can have recipes with same title.
    normalizedQuery: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },

    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500
    },

    image: {
      type: String,
      default: ""
    },

    cuisine: {
      type: String,
      default: "",
      trim: true
    },

    mealType: {
      type: String,
      default: "Recipe",
      trim: true
    },

    servings: {
      type: Number,
      default: 1,
      min: 1
    },

    cookingTime: {
      type: Number,
      default: null
    },

    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Easy"
    },

    ingredients: [
      {
        name: {
          type: String,
          required: true,
          trim: true
        },

        quantity: {
          type: String,
          required: true,
          trim: true
        }
      }
    ],

    steps: [
      {
        type: String,
        required: true,
        trim: true
      }
    ],

    nutrition: {
      calories: {
        type: Number,
        default: 0
      },

      protein: {
        type: Number,
        default: 0
      },

      carbs: {
        type: Number,
        default: 0
      },

      fat: {
        type: Number,
        default: 0
      }
    },

    dietaryTags: [
      {
        type: String,
        trim: true
      }
    ],

    source: {
      type: String,
      default: "ai"
    },

    // User who owns the generated recipe
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    // If this recipe was generated as part of a MealPlan,
    // this stores the MealPlan ID.
    mealPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MealPlan",
      default: null
    },

    // search = generated from Meal Search
    // meal-plan = generated as part of weekly meal plan
    generationType: {
      type: String,
      enum: ["search", "meal-plan"],
      default: "search"
    }
  },
  {
    timestamps: true
  }
);

module.exports =
  mongoose.models.GeneratedRecipe ||
  mongoose.model("GeneratedRecipe", generatedRecipeSchema);