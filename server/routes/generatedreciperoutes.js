const express = require("express");

const {
  getGeneratedRecipe,
} = require("../controllers/generatedrecipecontroller");

const protect = require("../middleware/authmiddleware");

const router = express.Router();

router.get("/", protect, getGeneratedRecipe);

module.exports = router;