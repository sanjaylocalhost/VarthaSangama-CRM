const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const {
  generateTotpSecret,
  verifyTotpCode,
  buildOtpAuthUri,
} = require("../utils/security");

const router = express.Router();

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

function signToken(userId) {
  return jwt.sign({ id: userId, type: "session" }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
}

function signPreAuthToken(userId) {
  return jwt.sign({ id: userId, type: "preauth" }, process.env.JWT_SECRET, {
    expiresIn: "5m",
  });
}

function verifyPreAuthToken(req) {
  const token = String(req.body?.preAuthToken || "").trim();
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type !== "preauth" || !decoded.id) return null;
    return decoded;
  } catch {
    return null;
  }
}

async function recordFailedAttempt(user) {
  const nextCount = (user.failedLoginAttempts || 0) + 1;
  user.failedLoginAttempts = nextCount;
  if (nextCount >= MAX_FAILED_ATTEMPTS) {
    user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
    user.failedLoginAttempts = 0;
  }
  await user.save({ validateBeforeSave: false });
}

async function clearFailedAttempts(user) {
  if (user.failedLoginAttempts || user.lockUntil) {
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save({ validateBeforeSave: false });
  }
}

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
  };
}

// POST /api/auth/login — Step 1: verify password, enforce lockout, require 2FA
router.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await User.findOne({ email }).select(
      "+password +failedLoginAttempts +lockUntil +twoFactorSecret"
    );
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    if (user.isLocked()) {
      const minutesLeft = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
      return res.status(423).json({
        message: `Account temporarily locked due to too many failed attempts. Try again in ${minutesLeft} minute(s).`,
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      await recordFailedAttempt(user);
      return res.status(401).json({ message: "Invalid email or password." });
    }

    // Step 2 required: either verify existing TOTP or enroll on first login
    const preAuthToken = signPreAuthToken(user._id);
    if (user.twoFactorEnabled && user.twoFactorSecret) {
      return res.json({
        requiresTwoFactor: true,
        preAuthToken,
        message: "Enter the 6-digit code from your authenticator app.",
      });
    }

    // Prompt first-time 2FA enrollment
    let secret = user.twoFactorSecret;
    if (!secret) {
      secret = generateTotpSecret();
      user.twoFactorSecret = secret;
      await user.save({ validateBeforeSave: false });
    }

    return res.json({
      requiresTwoFactorSetup: true,
      preAuthToken,
      secret,
      otpauthUri: buildOtpAuthUri({ secret, email: user.email }),
      message: "Set up two-step verification in your authenticator app to continue.",
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/2fa/verify — Step 2: verify 6-digit TOTP code and issue session JWT
router.post("/2fa/verify", async (req, res, next) => {
  try {
    const decoded = verifyPreAuthToken(req);
    if (!decoded) {
      return res.status(401).json({ message: "Verification session expired. Please sign in again." });
    }

    const code = String(req.body?.code || "").trim();
    const user = await User.findById(decoded.id).select(
      "+failedLoginAttempts +lockUntil +twoFactorSecret"
    );
    if (!user) {
      return res.status(401).json({ message: "Account not found." });
    }

    if (user.isLocked()) {
      return res.status(423).json({
        message: "Account temporarily locked due to too many failed attempts. Try again later.",
      });
    }

    if (!verifyTotpCode(user.twoFactorSecret, code)) {
      await recordFailedAttempt(user);
      return res.status(401).json({ message: "Invalid 6-digit verification code." });
    }

    await clearFailedAttempts(user);

    if (!user.twoFactorEnabled) {
      user.twoFactorEnabled = true;
      await user.save({ validateBeforeSave: false });
    }

    const token = signToken(user._id);
    return res.json({
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me — protected session check
router.get("/me", protect, (req, res) => {
  return res.json({ user: formatUser(req.user) });
});

module.exports = router;
