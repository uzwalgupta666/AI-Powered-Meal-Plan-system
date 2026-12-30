const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");

const User = require("../models/user");

require("dotenv").config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const ask = (question) => {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
};

const setAdminPassword = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected.");

    const email = await ask("Admin email: ");
    const password = await ask("New admin password: ");

    if (!email || !password) {
      console.log("Email and password are required.");
      rl.close();
      process.exit(1);
    }

    if (password.length < 8) {
      console.log("Password must be at least 8 characters.");
      rl.close();
      process.exit(1);
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {
      console.log("User not found.");
      rl.close();
      process.exit(1);
    }

    if (user.role !== "admin") {
      console.log("This account is not an admin.");
      rl.close();
      process.exit(1);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    user.password = hashedPassword;
    user.isVerified = true;

    await user.save();

    console.log("Admin password set successfully.");

    rl.close();
    process.exit(0);

  } catch (error) {
    console.error("Password setup error:", error.message);
    rl.close();
    process.exit(1);
  }
};

setAdminPassword();