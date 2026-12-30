const mongoose = require("mongoose");

const savedRecipeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recipeId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    recipeType: {
      type: String,
      enum: ["Recipe", "GeneratedRecipe"],
      required: true,
      default: "Recipe",
    },
  },
  {
    timestamps: true,
  }
);

savedRecipeSchema.index(
  { userId: 1, recipeId: 1, recipeType: 1 },
  { unique: true }
);

module.exports =
  mongoose.models.SavedRecipe ||
  mongoose.model("SavedRecipe", savedRecipeSchema);