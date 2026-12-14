import mongoose from "mongoose";
import { HOSPITAL_STATUS, ORGANS } from "../config/constants.js";

const hospitalSchema = new mongoose.Schema(
  {
    // --- Identity ---
    name: { type: String, required: true, trim: true, index: true },
    hospitalType: {
      type: String,
      enum: ["government", "private", "trust", "armed_forces", "other"],
      required: true,
    },
    address: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true, index: true },
    district: { type: String, required: true, trim: true, index: true },
    city: { type: String, required: true, trim: true },
    pincode: { type: String, default: "" },

    // --- Contact ---
    officialEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    contactNumber: { type: String, required: true, trim: true },
    website: { type: String, default: "" },

    // --- Registration & legal ---
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    thotaRegistration: { type: String, default: "" },
    transplantCentreRegistration: { type: String, default: "" },
    retrievalCentreDetails: { type: String, default: "" },

    // --- Clinical scope ---
    approvedOrganCategories: { type: [String], enum: ORGANS, default: [] },

    // --- Institutional heads ---
    institutionalHeadName: { type: String, required: true },
    institutionalHeadDesignation: { type: String, default: "" },
    authorisedRepresentativeName: { type: String, required: true },
    authorisedRepresentativePhone: { type: String, required: true },

    // --- Verification ---
    status: {
      type: String,
      enum: HOSPITAL_STATUS,
      default: "pending",
      index: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    verifiedAt: { type: Date, default: null },
    approvalReason: { type: String, default: "" },
    rejectionReason: { type: String, default: "" },
    suspensionReason: { type: String, default: "" },

    // --- Validity ---
    registrationExpiry: { type: Date, default: null },
    renewalDueDate: { type: Date, default: null },

    // --- Audit ---
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    statusHistory: [
      {
        status: String,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        reason: String,
        changedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

hospitalSchema.methods.isOperational = function () {
  return this.status === "approved";
};

const Hospital = mongoose.model("Hospital", hospitalSchema);
export default Hospital;
