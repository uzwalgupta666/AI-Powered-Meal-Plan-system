const mongoose = require("mongoose");

const recipeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500
    },

    image: {
      type: String,
      default: ""
    },

    cuisine: {
      type: String,
      trim: true
    },

    mealType: {
      type: String,
      trim: true
    },

    servings: {
      type: Number,
      required: true,
      min: 1
    },

    cookingTime: {
      type: Number,
      min: 1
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

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

module.exports =
  mongoose.models.Recipe ||
  mongoose.model("Recipe", recipeSchema);