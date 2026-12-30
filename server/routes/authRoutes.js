const express = require("express");

const {
  registerUser,
  loginUser,
  googleLogin,
  forgotPassword,
  verifyOtp,
  resetPassword
} = require("../controllers/authcontroller");

const router = express.Router();

router.post("/register", registerUser);

router.post("/login", loginUser);

router.post("/google", googleLogin);

router.post("/forgot-password", forgotPassword);

router.post("/verify-otp", verifyOtp);

router.post("/reset-password", resetPassword);

module.exports = router;