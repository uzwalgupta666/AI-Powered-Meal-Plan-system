const express = require("express");

const {
  sendMessage,
  getChatHistory,
  getChatById,
  deleteChat
} = require("../controllers/chatcontroller");

const protect = require("../middleware/authmiddleware");

const router = express.Router();

// Send AI Chef message
router.post(
  "/message",
  protect,
  sendMessage
);

// Get logged-in user's chat history
router.get(
  "/history",
  protect,
  getChatHistory
);

// Get one particular chat
router.get(
  "/:id",
  protect,
  getChatById
);

// Delete one chat
router.delete(
  "/:id",
  protect,
  deleteChat
);

module.exports = router;