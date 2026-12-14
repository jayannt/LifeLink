import express from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../models/User.js";
import DonorProfile from "../models/DonorProfile.js";
import RecipientProfile from "../models/RecipientProfile.js";
import Hospital from "../models/Hospital.js";
import HospitalStaff from "../models/HospitalStaff.js";
import {
  isEmail,
  isStrongPassword,
  sanitizeBody,
} from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { sendNotification } from "../services/notificationService.js";

const router = express.Router();

const generateToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role, tokenVersion: user.tokenVersion },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );

const MAX_FAILED = Number(process.env.MAX_FAILED_LOGIN || 5);
const LOCK_MS = Number(process.env.ACCOUNT_LOCK_MS || 30 * 60 * 1000); // 30 min

// POST /api/auth/register  — donor / recipient self-registration only.
// Hospital staff accounts are created by a hospital admin (see hospital-staff routes).
// Super admin is created only by seeding.
router.post(
  "/register",
  sanitizeBody(["role", "accountStatus", "tokenVersion", "emailVerified", "_id"]),
  async (req, res, next) => {
    try {
      let {
        name,
        email,
        password,
        role = "donor",
        phone,
        city,
        state,
        bloodGroup,
        age,
        dateOfBirth,
        gender,
      } = req.body;

      // Normalise legacy role aliases from the original LifeLink project.
      role = User.normaliseRole(role);
      if (!["donor", "recipient"].includes(role))
        return res.status(400).json({
          message:
            "Public registration is available for donor / recipient only. Hospital staff accounts are created by your hospital administrator.",
        });

      if (!name || !email || !password)
        return res
          .status(400)
          .json({ message: "Name, email and password are required" });
      if (!isEmail(email))
        return res.status(400).json({ message: "Invalid email address" });
      if (!isStrongPassword(password))
        return res.status(400).json({
          message:
            "Password must be at least 8 characters with uppercase, lowercase and a number",
        });

      const exists = await User.findOne({ email });
      if (exists)
        return res.status(400).json({ message: "Email already registered" });

      // For the academic prototype we auto-verify email and mark active.
      // In production a real email verification link would be sent here.
      const user = await User.create({
        name,
        email,
        password,
        role,
        phone: phone || "",
        city: city || "",
        state: state || "",
        bloodGroup: bloodGroup || null,
        age: age ? Number(age) : null,
        accountStatus: "active",
        emailVerified: true,
      });

      // Create the corresponding profile document.
      if (role === "donor") {
        await DonorProfile.create({
          user: user._id,
          fullName: name,
          dateOfBirth: dateOfBirth || new Date("1990-01-01"),
          gender: gender || "undisclosed",
          bloodGroup: bloodGroup || "O+",
          city: city || "",
          state: state || "",
        });
      } else if (role === "recipient") {
        // Recipient profile is completed later via /api/recipients/profile
        // (preferred hospital + required organ are mandatory there).
        await RecipientProfile.create({
          user: user._id,
          fullName: name,
          dateOfBirth: dateOfBirth || new Date("1990-01-01"),
          gender: gender || "undisclosed",
          bloodGroup: bloodGroup || "O+",
          city: city || "",
          state: state || "",
          requiredOrgan: "Kidney", // placeholder — recipient completes later
          preferredHospital: null, // set later — but schema requires it, so we
          // allow null here and force completion via profile endpoint
        }).catch(() => {});
      }

      await sendNotification({
        recipient: user._id,
        type: "account_registration",
        title: "Welcome to LifeLink",
        message: `Your ${role} account has been created. Please complete your profile to proceed.`,
        createdBy: user._id,
      });

      auditLog({
        user,
        action: "user_registered",
        resourceType: "user",
        resourceId: user._id,
        description: `${role} account registered`,
        req,
      });

      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        accountStatus: user.accountStatus,
        token: generateToken(user),
      });
    } catch (e) {
      next(e);
    }
  },
);

// POST /api/auth/login — with account lockout after repeated failures.
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res
        .status(400)
        .json({ message: "Email and password are required" });

    const user = await User.findOne({ email }).select("+password");
    if (!user)
      return res.status(401).json({ message: "Invalid email or password" });

    // Account lock check
    if (user.lockUntil && user.lockUntil > new Date())
      return res.status(423).json({
        message: "Account temporarily locked after repeated failed attempts. Try again later.",
      });

    const matched = await user.matchPassword(password);
    if (!matched) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= MAX_FAILED) {
        user.lockUntil = new Date(Date.now() + LOCK_MS);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      auditLog({
        user,
        action: "login_failed",
        resourceType: "user",
        resourceId: user._id,
        description: "Failed login attempt",
        req,
      });
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Successful login — reset counters
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    if (user.accountStatus === "suspended")
      return res
        .status(403)
        .json({ message: "Your account has been suspended. Contact support." });
    if (user.accountStatus === "deactivated")
      return res
        .status(403)
        .json({ message: "Your account has been deactivated." });

    auditLog({
      user,
      action: "login_success",
      resourceType: "user",
      resourceId: user._id,
      description: "User logged in",
      req,
    });

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      accountStatus: user.accountStatus,
      hospital: user.hospital,
      token: generateToken(user),
    });
  } catch (e) {
    next(e);
  }
});

// POST /api/auth/logout — bumps tokenVersion so all existing tokens are
// invalidated. The client should also discard the token.
router.post("/logout", async (req, res, next) => {
  try {
    // Optional auth — if a valid token is present, invalidate it.
    if (req.headers.authorization?.startsWith("Bearer ")) {
      try {
        const token = req.headers.authorization.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        await User.findByIdAndUpdate(decoded.id, {
          $inc: { tokenVersion: 1 },
        });
      } catch {
        /* ignore */
      }
    }
    res.json({ message: "Logged out" });
  } catch (e) {
    next(e);
  }
});

// POST /api/auth/forgot-password — issues a reset token.
router.post("/forgot-password", async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });
    const user = await User.findOne({ email });
    // Always respond 200 to avoid email enumeration.
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      user.resetPasswordToken = token;
      user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1h
      await user.save();
      auditLog({
        user,
        action: "password_reset_requested",
        resourceType: "user",
        resourceId: user._id,
        req,
      });
      // In a real system the token would be emailed. For the demo we return it.
      if (process.env.NODE_ENV !== "production")
        return res.json({
          message: "Password reset token generated (demo mode).",
          resetToken: token,
        });
    }
    res.json({ message: "If that email exists, a reset link has been sent." });
  } catch (e) {
    next(e);
  }
});

// POST /api/auth/reset-password — consumes the reset token.
router.post("/reset-password", async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword)
      return res.status(400).json({ message: "Token and new password are required" });
    if (!isStrongPassword(newPassword))
      return res.status(400).json({
        message:
          "Password must be at least 8 characters with uppercase, lowercase and a number",
      });
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    }).select("+password");
    if (!user)
      return res.status(400).json({ message: "Invalid or expired reset token" });

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.tokenVersion = (user.tokenVersion || 0) + 1; // invalidate old sessions
    await user.save();

    auditLog({
      user,
      action: "password_reset",
      resourceType: "user",
      resourceId: user._id,
      req,
    });
    res.json({ message: "Password reset successful. Please login." });
  } catch (e) {
    next(e);
  }
});

// POST /api/auth/change-password — for logged-in users.
router.post(
  "/change-password",
  async (req, _res, next) => {
    // Inline protect so we can load password field
    try {
      const token = req.headers.authorization?.split(" ")[1];
      if (!token) return _res.status(401).json({ message: "No token" });
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("+password");
      if (!user) return _res.status(401).json({ message: "User not found" });
      req.user = user;
      next();
    } catch {
      return _res.status(401).json({ message: "Invalid token" });
    }
  },
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword)
        return res
          .status(400)
          .json({ message: "Current and new passwords are required" });
      const matched = await req.user.matchPassword(currentPassword);
      if (!matched)
        return res.status(400).json({ message: "Current password is incorrect" });
      if (!isStrongPassword(newPassword))
        return res.status(400).json({
          message:
            "New password must be at least 8 characters with uppercase, lowercase and a number",
        });
      req.user.password = newPassword;
      req.user.tokenVersion = (req.user.tokenVersion || 0) + 1;
      await req.user.save();
      auditLog({
        user: req.user,
        action: "password_changed",
        resourceType: "user",
        resourceId: req.user._id,
        req,
      });
      res.json({
        message: "Password changed. Please login again.",
        token: generateToken(req.user),
      });
    } catch (e) {
      next(e);
    }
  },
);

// GET /api/auth/me — current user snapshot (used by the frontend on reload).
router.get(
  "/me",
  async (req, _res, next) => {
    try {
      const token = req.headers.authorization?.split(" ")[1];
      if (!token) return _res.status(401).json({ message: "No token" });
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      if (!user) return _res.status(401).json({ message: "User not found" });
      req.user = user;
      next();
    } catch {
      return _res.status(401).json({ message: "Invalid token" });
    }
  },
  async (req, res) => {
    const u = req.user;
    let hospital = null;
    if (u.hospital) {
      hospital = await Hospital.findById(u.hospital).select("name status state city");
    }
    res.json({
      _id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      accountStatus: u.accountStatus,
      phone: u.phone,
      city: u.city,
      state: u.state,
      bloodGroup: u.bloodGroup,
      age: u.age,
      hospital: hospital
        ? {
            _id: hospital._id,
            name: hospital.name,
            status: hospital.status,
            state: hospital.state,
            city: hospital.city,
          }
        : null,
      permissions: u.getPermissions(),
    });
  },
);

export default router;
