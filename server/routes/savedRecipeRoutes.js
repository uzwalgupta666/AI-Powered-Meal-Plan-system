const express = require("express");

const {
  saveRecipe,
  unsaveRecipe,
  getSavedRecipes,
  getSaveStatus,
} = require("../controllers/savedRecipeController");

const protect = require("../middleware/authmiddleware");

const router = express.Router();

// Get all saved recipes of logged-in user
router.get("/", protect, getSavedRecipes);

// Save a recipe
router.post("/:recipeId", protect, saveRecipe);

// Remove a saved recipe
router.delete("/:recipeId", protect, unsaveRecipe);

// Check whether a recipe is saved
router.get("/:recipeId/status", protect, getSaveStatus);

module.exports = router;