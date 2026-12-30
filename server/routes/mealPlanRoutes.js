const express = require("express");

const {
  getMealPlan,
  generateMealPlan,
  addMeal,
  removeMeal,
} = require("../controllers/mealPlanController");

const protect = require("../middleware/authmiddleware");

const router = express.Router();

// Get current week's meal plan
router.get("/", protect, getMealPlan);

// Generate 7-day AI meal plan
router.post(
  "/generate",
  (req, res, next) => {
    console.log("🔥 MEAL PLAN ROUTE HIT");
    console.log("Request body:", req.body);
    next();
  },
  protect,
  (req, res, next) => {
    console.log("🔥 MEAL PLAN AUTH PASSED");
    console.log("User ID:", req.userId);
    next();
  },
  generateMealPlan
);

// Add a recipe manually to a meal slot
router.post("/meal", protect, addMeal);

// Remove a meal from a meal slot
router.delete("/meal", protect, removeMeal);

module.exports = router;