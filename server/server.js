const express = require("express");
const path = require("path");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const recipeRoutes = require("./routes/reciperoutes");
const adminRoutes = require("./routes/adminroutes");
const chatRoutes = require("./routes/chatRoutes");
const savedRecipeRoutes = require("./routes/savedRecipeRoutes");
const kitchenInventoryRoutes = require("./routes/kitchenInventoryRoutes");
const mealPlanRoutes = require("./routes/mealPlanRoutes");
const generatedRecipeRoutes = require("./routes/generatedreciperoutes");
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/recipes", recipeRoutes);
app.use(
  "/uploads",
  express.static(
    path.join(__dirname, "uploads")
  )
);

// MongoDB connection
connectDB();



// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/saved-recipes", savedRecipeRoutes);
app.use("/api/pantry",kitchenInventoryRoutes);
app.use("/api/meal-plan", mealPlanRoutes);
app.use("/api/generated-recipes", generatedRecipeRoutes);
app.get("/test", (req, res) => {
  res.json({
    message: "Test route is working"
  });
});
app.get("/api/pantry-test", (req, res) => {
  res.json({
    success: true,
    message: "Pantry route is registered"
  });
});

// Test route
app.get("/", (req, res) => {
  res.send("Smart Kitchen Assistant Backend is running!");
});

// Start server
app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});