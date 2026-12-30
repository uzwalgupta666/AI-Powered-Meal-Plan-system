const mongoose = require("mongoose");

const kitchenInventorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    ingredient: {
      type: String,
      required: true,
      trim: true
    },

    quantity: {
      type: String,
      trim: true,
      default: ""
    },

    expiryDate: {
      type: Date,
      default: null
    },

    category: {
      type: String,
      trim: true,
      default: "Other"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "KitchenInventory",
  kitchenInventorySchema
);