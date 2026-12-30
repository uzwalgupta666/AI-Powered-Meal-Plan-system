const express = require("express");

const {
  getPantryItems,
  addPantryItem,
  updatePantryItem,
  deletePantryItem
} = require("../controllers/kitchenInventoryController");

const protect = require("../middleware/authmiddleware");

const router = express.Router();

router.get("/", protect, getPantryItems);

router.post("/", protect, addPantryItem);

router.put("/:id", protect, updatePantryItem);

router.delete("/:id", protect, deletePantryItem);

module.exports = router;