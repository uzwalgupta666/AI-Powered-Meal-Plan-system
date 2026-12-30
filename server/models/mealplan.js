const mongoose = require("mongoose");

const mealPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Monday of the current week
    weekStartDate: {
      type: Date,
      required: true,
    },

    // Preferences used to generate this plan
    preferences: {
      foodPreference: {
        type: String,
        enum: ["Vegetarian", "Eggetarian", "Non-Vegetarian"],
        required: true,
      },

      age: {
        type: Number,
        min: 1,
        max: 120,
        required: true,
      },

      weight: {
        type: Number,
        min: 1,
        max: 500,
        required: true,
      },

      height: {
        type: Number,
        min: 30,
        max: 300,
        required: true,
      },

      goal: {
        type: String,
        enum: ["Weight Loss", "Maintain Weight", "Weight Gain"],
        required: true,
      },

      allergies: {
        type: [String],
        default: [],
      },

      avoidFoods: {
        type: [String],
        default: [],
      },

      healthConditions: {
        type: [String],
        default: [],
      },

      mealsPerDay: {
        type: Number,
        min: 3,
        max: 5,
        default: 3,
        required: true,
      },

      cuisine: {
        type: String,
        trim: true,
        maxlength: 100,
        default: "",
      },

      otherPreferences: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
      },
    },

    days: [
      {
        date: {
          type: Date,
          required: true,
        },

        meals: [
          {
            mealType: {
              type: String,
              enum: [
                "Breakfast",
                "Morning Snack",
                "Lunch",
                "Evening Snack",
                "Dinner",
              ],
              required: true,
            },

            title: {
              type: String,
              required: true,
              trim: true,
            },

            reason: {
              type: String,
              default: "",
              trim: true,
            },

            // Can point to Recipe or GeneratedRecipe
            recipeId: {
              type: mongoose.Schema.Types.ObjectId,
              default: null,
            },

            recipeType: {
              type: String,
              enum: ["Recipe", "GeneratedRecipe", null],
              default: null,
            },
          },
        ],
      },
    ],

    generatedBy: {
      type: String,
      enum: ["gemini", "openrouter", "manual"],
      default: "openrouter",
    },

    generatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// One meal plan per user per week
mealPlanSchema.index(
  {
    userId: 1,
    weekStartDate: 1,
  },
  {
    unique: true,
  }
);

module.exports =
  mongoose.models.MealPlan ||
  mongoose.model("MealPlan", mealPlanSchema);