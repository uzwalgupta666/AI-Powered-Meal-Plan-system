const mongoose = require("mongoose");

const SavedRecipe = require("../models/SavedRecipe");
const Recipe = require("../models/recipe");
const GeneratedRecipe = require("../models/GeneratedRecipe");

// --------------------------------------------------
// Helper: Find recipe in either collection
// --------------------------------------------------

const findRecipeById = async (recipeId) => {
  if (!mongoose.Types.ObjectId.isValid(recipeId)) {
    return null;
  }

  // First check admin-created recipes
  const normalRecipe = await Recipe.findById(recipeId).lean();

  if (normalRecipe) {
    return {
      recipe: normalRecipe,
      recipeType: "Recipe",
    };
  }

  // Then check AI-generated recipes
  const generatedRecipe = await GeneratedRecipe.findById(recipeId).lean();

  if (generatedRecipe) {
    return {
      recipe: generatedRecipe,
      recipeType: "GeneratedRecipe",
    };
  }

  return null;
};

// --------------------------------------------------
// Save recipe
// --------------------------------------------------

const saveRecipe = async (req, res) => {
  try {
    const { recipeId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(recipeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recipe ID",
      });
    }

    const found = await findRecipeById(recipeId);

    if (!found) {
      return res.status(404).json({
        success: false,
        message: "Recipe not found",
      });
    }

    const existingSave = await SavedRecipe.findOne({
      userId: req.userId,
      recipeId,
    });

    if (existingSave) {
      return res.status(200).json({
        success: true,
        alreadySaved: true,
        saved: true,
        message: "Recipe already saved",
      });
    }

    await SavedRecipe.create({
      userId: req.userId,
      recipeId,
      recipeType: found.recipeType,
    });

    return res.status(201).json({
      success: true,
      saved: true,
      recipeType: found.recipeType,
      message: "Recipe saved successfully",
    });
  } catch (error) {
    console.error("Save recipe error:", error);

    // Duplicate-key protection
    if (error.code === 11000) {
      return res.status(200).json({
        success: true,
        alreadySaved: true,
        saved: true,
        message: "Recipe already saved",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to save recipe",
    });
  }
};

// --------------------------------------------------
// Unsave recipe
// --------------------------------------------------

const unsaveRecipe = async (req, res) => {
  try {
    const { recipeId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(recipeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recipe ID",
      });
    }

    const deleted = await SavedRecipe.findOneAndDelete({
      userId: req.userId,
      recipeId,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Recipe is not saved",
      });
    }

    return res.status(200).json({
      success: true,
      saved: false,
      message: "Recipe removed from saved recipes",
    });
  } catch (error) {
    console.error("Unsave recipe error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to remove saved recipe",
    });
  }
};

// --------------------------------------------------
// Get all saved recipes
// --------------------------------------------------

const getSavedRecipes = async (req, res) => {
  try {
    const savedRecipes = await SavedRecipe.find({
      userId: req.userId,
    })
      .sort({ createdAt: -1 })
      .lean();

    const recipes = [];

    for (const savedItem of savedRecipes) {
      let recipe = null;

      /*
       * New records have recipeType.
       *
       * Old records created before the SavedRecipe model
       * update do not have recipeType, so we treat them
       * as normal Recipe records first.
       */

      if (savedItem.recipeType === "GeneratedRecipe") {
        recipe = await GeneratedRecipe.findById(
          savedItem.recipeId
        ).lean();
      } else {
        recipe = await Recipe.findById(
          savedItem.recipeId
        ).lean();

        /*
         * Backward compatibility:
         * If the old saved record doesn't exist in Recipe,
         * check GeneratedRecipe too.
         */

        if (!recipe) {
          recipe = await GeneratedRecipe.findById(
            savedItem.recipeId
          ).lean();
        }
      }

      if (!recipe) {
        continue;
      }

      recipes.push({
        ...recipe,
        savedAt: savedItem.createdAt,
        savedRecipeType:
          savedItem.recipeType || "Recipe",
      });
    }

    return res.status(200).json({
      success: true,
      count: recipes.length,
      recipes,
    });
  } catch (error) {
    console.error("Get saved recipes error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch saved recipes",
    });
  }
};

// --------------------------------------------------
// Check save status
// --------------------------------------------------

const getSaveStatus = async (req, res) => {
  try {
    const { recipeId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(recipeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recipe ID",
      });
    }

    const savedRecipe = await SavedRecipe.findOne({
      userId: req.userId,
      recipeId,
    }).lean();

    return res.status(200).json({
      success: true,
      saved: !!savedRecipe,
      recipeType: savedRecipe?.recipeType || null,
    });
  } catch (error) {
    console.error("Get save status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to check save status",
    });
  }
};

module.exports = {
  saveRecipe,
  unsaveRecipe,
  getSavedRecipes,
  getSaveStatus,
};