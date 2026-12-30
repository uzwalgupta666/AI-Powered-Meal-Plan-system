const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
  try {
    console.log(" AUTH MIDDLEWARE HIT");

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log("❌ No Bearer token");

      return res.status(401).json({
        message: "Not authorized. Please login first.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.userId = decoded.userId;

    console.log("✅ AUTH SUCCESS");
    console.log("User ID:", req.userId);

    next();
  } catch (error) {
    console.error("❌ AUTH ERROR:", error);

    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

module.exports = protect;