const express = require("express");

const {
  getAllRecipes,
  getRecipeById,
  searchRecipes,
  createRecipe,
  updateRecipe,
  deleteRecipe,
} = require("../controllers/recipecontroller");

const protect = require("../middleware/authmiddleware");
const adminOnly = require("../middleware/adminmiddleware");

const router = express.Router();

// IMPORTANT:
// Search must come before /:id
router.get("/search", searchRecipes);

router.get("/", getAllRecipes);

router.get("/:id", getRecipeById);

// Admin CRUD
router.post("/", protect, adminOnly, createRecipe);

router.put(
  "/:id",
  protect,
  adminOnly,
  updateRecipe
);

router.delete(
  "/:id",
  protect,
  adminOnly,
  deleteRecipe
);

module.exports = router;