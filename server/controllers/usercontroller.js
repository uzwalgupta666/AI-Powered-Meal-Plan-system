const User = require("../models/User");
const validator = require("validator");

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password -otp -otpExpiresAt");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json({
      message: "Profile fetched successfully",
      user
    });

  } catch (error) {
    console.error("Profile error:", error.message);

    res.status(500).json({
      message: "Server error"
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    // Validate and update name
    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 50) {
        return res.status(400).json({
          message: "Name must be between 2 and 50 characters"
        });
      }
      user.name = trimmedName;
    }

    // Validate and update email
    if (email !== undefined) {
      const trimmedEmail = String(email).toLowerCase().trim();

      if (trimmedEmail !== user.email) {
        if (user.googleId) {
          return res.status(400).json({
            message: "Email cannot be modified for accounts linked with Google"
          });
        }

        if (!validator.isEmail(trimmedEmail)) {
          return res.status(400).json({
            message: "Please enter a valid email address"
          });
        }

        const emailInUse = await User.findOne({
          email: trimmedEmail,
          _id: { $ne: user._id }
        });

        if (emailInUse) {
          return res.status(409).json({
            message: "This email address is already in use by another account"
          });
        }

        user.email = trimmedEmail;
      }
    }

    await user.save();

    const updatedUser = await User.findById(user._id).select("-password -otp -otpExpiresAt");

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: updatedUser
    });

  } catch (error) {
    console.error("Update profile error:", error.message);

    res.status(500).json({
      message: "Server error updating profile"
    });
  }
};

module.exports = {
  getProfile,
  updateProfile
};