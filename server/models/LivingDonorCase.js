import mongoose from "mongoose";
import { ORGANS, BLOOD_GROUPS } from "../config/constants.js";

// LivingDonorCase extends a DonorApplication into the full living-donor
// workflow. It tracks each clinical / legal milestone separately.
const LIVING_DONOR_STAGES = [
  "interest_registered",
  "identity_verification",
  "relationship_documentation",
  "voluntary_consent",
  "initial_medical_screening",
  "detailed_medical_assessment",
  "psychological_assessment",
  "independent_donor_counselling",
  "recipient_medical_evaluation",
  "compatibility_testing",
  "legal_documentation",
  "authorisation_committee_review",
  "hospital_level_approval",
  "surgery_scheduling",
  "procedure_completion",
  "post_donation_followup",
];

const livingDonorCaseSchema = new mongoose.Schema(
  {
    caseId: { type: String, required: true, unique: true, index: true },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DonorApplication",
      required: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },
    organ: { type: String, enum: ORGANS, required: true },
    donorBloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },

    // Linked recipient (for directed living donation only)
    linkedRecipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    linkedRecipientProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RecipientProfile",
      default: null,
    },

    currentStage: {
      type: String,
      enum: LIVING_DONOR_STAGES,
      default: "interest_registered",
    },
    stageHistory: [
      {
        stage: String,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        notes: String,
        changedAt: { type: Date, default: Date.now },
      },
    ],

    status: {
      type: String,
      enum: ["open", "approved", "rejected", "withdrawn", "completed"],
      default: "open",
      index: true,
    },
  },
  { timestamps: true },
);

const LivingDonorCase = mongoose.model(
  "LivingDonorCase",
  livingDonorCaseSchema,
);
export default LivingDonorCase;
