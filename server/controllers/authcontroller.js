const bcrypt = require("bcryptjs");
const validator = require("validator");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const nodemailer = require("nodemailer");

const User = require("../models/User");

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

// Email helper for sending OTP
const sendEmailOTP = async (email, otp) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return false;
  }
  try {
    const emailUser = process.env.EMAIL_USER.trim();
    const emailPass = process.env.EMAIL_PASS.replace(/\s+/g, "");

    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || "gmail",
      auth: {
        user: emailUser,
        pass: emailPass
      }
    });

    await transporter.sendMail({
      from: `"Smart Kitchen" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Password Reset OTP - Smart Kitchen",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 24px; border: 1px solid #e0eae3; border-radius: 16px; background: #ffffff;">
          <h2 style="color: #17683f; text-align: center; margin-bottom: 20px;">🌿 Smart Kitchen</h2>
          <p style="color: #333; font-size: 15px;">Hello,</p>
          <p style="color: #555; font-size: 14px; line-height: 1.5;">We received a request to reset your password. Use the following One-Time Password (OTP) to continue. This OTP is valid for <strong>10 minutes</strong>.</p>
          <div style="text-align: center; margin: 30px 0;">
            <span style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #17683f; background: #eaf6ee; padding: 12px 28px; border-radius: 10px; display: inline-block; border: 1px solid #c2e5cf;">
              ${otp}
            </span>
          </div>
          <p style="color: #777; font-size: 13px;">If you did not request a password reset, please ignore this email or ensure your account is secure.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
          <p style="text-align: center; color: #9aa49e; font-size: 12px;">Smart Kitchen Assistant • Cook smarter, waste less.</p>
        </div>
      `
    });
    return true;
  } catch (err) {
    console.error("Nodemailer error:", err.message);
    return false;
  }
};


// ==============================
// REGISTER WITH EMAIL + PASSWORD
// ==============================

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required"
      });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters"
      });
    }

    const existingEmail = await User.findOne({ email });

    if (existingEmail) {
      return res.status(409).json({
        message: "Email is already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      isVerified: false
    });

    res.status(201).json({
      message: "Registration successful",
      userId: user._id
    });

  } catch (error) {
    console.error("Registration error:", error.message);

    res.status(500).json({
      message: "Server error"
    });
  }
};


// ==============================
// LOGIN WITH EMAIL + PASSWORD
// ==============================

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    if (!user.password) {
      return res.status(401).json({
        message: "This account uses Google Sign-In. Please continue with Google."
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      {
        userId: user._id
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d"
      }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      message: "Server error"
    });
  }
};


// ==============================
// LOGIN WITH GOOGLE
// ==============================

const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: "Google credential is required"
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    const googleId = payload.sub;
    const email = payload.email;
    const name = payload.name;

    if (!googleId || !email) {
      return res.status(400).json({
        message: "Invalid Google account information"
      });
    }

    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({
        name: name || "Google User",
        email,
        googleId,
        password: null,
        isVerified: true
      });
    } else {

      if (!user.googleId) {
        user.googleId = googleId;
        user.isVerified = true;

        await user.save();
      }
    }

    const token = jwt.sign(
      {
        userId: user._id
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d"
      }
    );

    res.status(200).json({
      message: "Google login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error("Google login error:", error.message);

    res.status(401).json({
      message: "Google authentication failed"
    });
  }
};


// ==============================
// FORGOT PASSWORD - REQUEST OTP
// ==============================

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email is required"
      });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.status(404).json({
        message: "No account found with this email address"
      });
    }

    if (!user.password && user.googleId) {
      return res.status(400).json({
        message: "This account uses Google Sign-In. Please log in using Google."
      });
    }

    // Generate 6 digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    user.otp = otp;
    user.otpExpiresAt = otpExpiresAt;
    await user.save();

    console.log(`\n========================================`);
    console.log(`[PASSWORD RESET OTP for ${email}]: ${otp}`);
    console.log(`Expires at: ${otpExpiresAt.toLocaleTimeString()}`);
    console.log(`========================================\n`);

    const emailSent = await sendEmailOTP(email, otp);
    const isProduction = process.env.NODE_ENV === "production";

    if (emailSent) {
      return res.status(200).json({
        success: true,
        message: "Verification code has been sent to your email.",
        emailSent: true
      });
    }

    // In production, if email sending failed or email credentials are not configured, never leak devOtp
    if (isProduction) {
      return res.status(500).json({
        message: "Failed to send verification email. Please try again later."
      });
    }

    // In local development fallback mode:
    return res.status(200).json({
      success: true,
      message: "OTP generated! (Dev mode: Check console or use code below)",
      emailSent: false,
      devOtp: otp
    });
  } catch (error) {
    console.error("Forgot password error:", error.message);
    return res.status(500).json({
      message: "Server error occurred while processing your request"
    });
  }
};


// ==============================
// VERIFY OTP
// ==============================

const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        message: "Email and OTP are required"
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    if (!user.otp || !user.otpExpiresAt) {
      return res.status(400).json({
        message: "No active OTP request found. Please request a new OTP."
      });
    }

    if (new Date() > new Date(user.otpExpiresAt)) {
      return res.status(400).json({
        message: "OTP has expired. Please request a new code."
      });
    }

    if (user.otp.trim() !== otp.toString().trim()) {
      return res.status(400).json({
        message: "Invalid OTP. Please check the code and try again."
      });
    }

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully"
    });
  } catch (error) {
    console.error("Verify OTP error:", error.message);
    return res.status(500).json({
      message: "Server error occurred while verifying OTP"
    });
  }
};


// ==============================
// RESET PASSWORD
// ==============================

const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        message: "Email, OTP, and new password are required"
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters"
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    if (!user.otp || !user.otpExpiresAt) {
      return res.status(400).json({
        message: "No active OTP found. Please request a new OTP."
      });
    }

    if (new Date() > new Date(user.otpExpiresAt)) {
      return res.status(400).json({
        message: "OTP has expired. Please request a new code."
      });
    }

    if (user.otp.trim() !== otp.toString().trim()) {
      return res.status(400).json({
        message: "Invalid OTP code. Please enter the correct code."
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    user.password = hashedPassword;
    user.otp = null;
    user.otpExpiresAt = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password has been reset successfully! You can now log in."
    });
  } catch (error) {
    console.error("Reset password error:", error.message);
    return res.status(500).json({
      message: "Server error occurred while resetting password"
    });
  }
};


module.exports = {
  registerUser,
  loginUser,
  googleLogin,
  forgotPassword,
  verifyOtp,
  resetPassword
};