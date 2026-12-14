import mongoose from "mongoose";
import {
  DONOR_APPLICATION_STATUS,
  DONOR_CATEGORY,
  ORGANS,
  BLOOD_GROUPS,
  DONOR_APPLICATION_TRANSITIONS,
} from "../config/constants.js";

// DonorApplication is the top-level donor onboarding record. Each donor can
// submit one application per donation category.
const donorApplicationSchema = new mongoose.Schema(
  {
    referenceNumber: { type: String, required: true, unique: true, index: true },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    donorProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DonorProfile",
      default: null,
    },
    category: { type: String, enum: DONOR_CATEGORY, required: true },
    organ: { type: String, enum: ORGANS, required: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },

    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    // Declarations captured at submission (not a substitute for legal consent)
    declarations: {
      voluntary: { type: Boolean, default: false },
      noFinancialInducement: { type: Boolean, default: false },
      understandsNotGuaranteed: { type: Boolean, default: false },
      consentsToMedicalScreening: { type: Boolean, default: false },
    },

    // Relationship to recipient (only relevant for living near-relative donation)
    recipientRelationship: { type: String, default: "" },

    status: {
      type: String,
      enum: DONOR_APPLICATION_STATUS,
      default: "draft",
      index: true,
    },

    statusHistory: [
      {
        status: String,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        reason: String,
        notes: String,
        changedAt: { type: Date, default: Date.now },
      },
    ],

    rejectionReason: { type: String, default: "" },
    assignedCoordinator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

// Validate workflow transitions on every save.
donorApplicationSchema.methods.canTransitionTo = function (next) {
  const allowed = DONOR_APPLICATION_TRANSITIONS[this.status] || [];
  return allowed.includes(next);
};

const DonorApplication = mongoose.model(
  "DonorApplication",
  donorApplicationSchema,
);
export default DonorApplication;
