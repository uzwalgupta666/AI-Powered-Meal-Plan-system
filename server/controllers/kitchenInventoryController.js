const KitchenInventory = require("../models/KitchenInventory");

// GET all pantry items of logged-in user
const getPantryItems = async (req, res) => {
  try {
    const items = await KitchenInventory.find({
      userId: req.userId
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: items.length,
      items
    });
  } catch (error) {
    console.error("Get pantry items error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch pantry items"
    });
  }
};

// ADD pantry item
const addPantryItem = async (req, res) => {
  try {
    const {
      ingredient,
      quantity,
      expiryDate,
      category
    } = req.body;

    if (!ingredient || !ingredient.trim()) {
      return res.status(400).json({
        success: false,
        message: "Ingredient name is required"
      });
    }

    const item = await KitchenInventory.create({
      userId: req.userId,
      ingredient: ingredient.trim(),
      quantity: quantity?.trim() || "",
      expiryDate: expiryDate || null,
      category: category?.trim() || "Other"
    });

    res.status(201).json({
      success: true,
      message: "Ingredient added successfully",
      item
    });
  } catch (error) {
    console.error("Add pantry item error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to add ingredient"
    });
  }
};

// UPDATE pantry item
const updatePantryItem = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      ingredient,
      quantity,
      expiryDate,
      category
    } = req.body;

    const item = await KitchenInventory.findOne({
      _id: id,
      userId: req.userId
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Pantry item not found"
      });
    }

    item.ingredient = ingredient?.trim() || item.ingredient;
    item.quantity = quantity?.trim() || "";
    item.expiryDate = expiryDate || null;
    item.category = category?.trim() || "Other";

    await item.save();

    res.status(200).json({
      success: true,
      message: "Pantry item updated successfully",
      item
    });
  } catch (error) {
    console.error("Update pantry item error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update pantry item"
    });
  }
};

// DELETE pantry item
const deletePantryItem = async (req, res) => {
  try {
    const { id } = req.params;

    const item = await KitchenInventory.findOneAndDelete({
      _id: id,
      userId: req.userId
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Pantry item not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Ingredient removed successfully"
    });
  } catch (error) {
    console.error("Delete pantry item error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to remove ingredient"
    });
  }
};

module.exports = {
  getPantryItems,
  addPantryItem,
  updatePantryItem,
  deletePantryItem
};