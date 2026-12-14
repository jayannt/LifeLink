import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import {
  ROLES,
  ACCOUNT_STATUS,
  BLOOD_GROUPS,
  ROLE_PERMISSIONS,
  ROLE_ALIASES,
} from "../config/constants.js";

const userSchema = new mongoose.Schema(
  {
    // --- Identity ---
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: { type: String, required: true, minlength: 6, select: false },
    phone: { type: String, default: "", trim: true },

    // --- Role & access ---
    role: {
      type: String,
      enum: ROLES,
      required: true,
      index: true,
    },
    // Fine-grained permissions are derived from role but can be extended.
    extraPermissions: { type: [String], default: [] },
    revokedPermissions: { type: [String], default: [] },

    // --- Account lifecycle ---
    accountStatus: {
      type: String,
      enum: ACCOUNT_STATUS,
      default: "pending_email_verification",
      index: true,
    },
    emailVerified: { type: Boolean, default: false },
    emailVerifyToken: String,
    emailVerifyExpires: Date,
    resetPasswordToken: String,
    resetPasswordExpires: Date,

    // Token version — bumping it invalidates all previously issued JWTs.
    tokenVersion: { type: Number, default: 0 },

    // Failed login tracking (account lockout)
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },

    // --- Institutional link (hospital staff) ---
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      default: null,
      index: true,
    },

    // --- Basic demographics (kept on account, NOT clinical data) ---
    bloodGroup: { type: String, enum: BLOOD_GROUPS, default: null },
    age: { type: Number, default: null, min: 0, max: 120 },
    city: { type: String, default: "", trim: true },
    state: { type: String, default: "", trim: true },

    // Who created this staff account (audit trail)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

// Hash password before save
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Effective permission list for the user (role permissions + extras - revoked)
userSchema.methods.getPermissions = function () {
  const base = ROLE_PERMISSIONS[this.role] || [];
  const merged = new Set([...base, ...(this.extraPermissions || [])]);
  for (const p of this.revokedPermissions || []) merged.delete(p);
  return Array.from(merged);
};

userSchema.methods.hasPermission = function (perm) {
  return this.getPermissions().includes(perm);
};

// True when the account is operationally usable.
userSchema.methods.isAccountActive = function () {
  if (this.accountStatus !== "active") return false;
  // Super admin is always considered active once status is active.
  if (this.role === "super_admin") return true;
  return true;
};

// Normalise legacy role aliases used by the original LifeLink project.
userSchema.statics.normaliseRole = function (role) {
  if (!role) return role;
  return ROLE_ALIASES[role] || role;
};

const User = mongoose.model("User", userSchema);
export default User;
