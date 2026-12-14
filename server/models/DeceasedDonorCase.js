import mongoose from "mongoose";
import { ORGANS, BLOOD_GROUPS } from "../config/constants.js";

// DeceasedDonorCase can ONLY be created by authorised hospital personnel.
// A donor pledge is an intent; this case is the operational record.
const DECEASED_STAGES = [
  "pledge_registered",
  "potential_donor_identified",
  "hospital_admission",
  "medical_evaluation",
  "brain_stem_death_determination",
  "statutory_medical_board_certification",
  "prior_authorisation_family_consent",
  "transplant_coordinator_documentation",
  "donor_medical_suitability",
  "organ_specific_assessment",
  "organ_retrieval_authorisation",
  "organ_offer_to_allocation_network",
  "recipient_allocation",
  "hospital_acceptance",
  "organ_retrieval",
  "preservation_transport",
  "transplantation",
  "completion_documentation",
  "follow_up_outcome",
];

const deceasedDonorCaseSchema = new mongoose.Schema(
  {
    caseId: { type: String, required: true, unique: true, index: true },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    // The pledge may come from a registered donor (if available) or be created
    // by the hospital for an unidentified deceased patient.
    pledgeApplication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DonorApplication",
      default: null,
    },

    // Non-identifying case metadata
    patientCode: { type: String, required: true }, // internal hospital code, NOT patient name
    donorBloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    ageBracket: { type: String, enum: ["0-17", "18-40", "41-60", "61+"], required: true },
    gender: {
      type: String,
      enum: ["male", "female", "other", "undisclosed"],
      default: "undisclosed",
    },

    organsForDonation: { type: [String], enum: ORGANS, default: [] },

    currentStage: {
      type: String,
      enum: DECEASED_STAGES,
      default: "pledge_registered",
    },
    stageHistory: [
      {
        stage: String,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        notes: String,
        changedAt: { type: Date, default: Date.now },
      },
    ],

    // Brain-stem death certification
    brainDeathCertifiedAt: { type: Date, default: null },
    medicalBoardMembers: [
      {
        name: String,
        designation: String,
        registrationNumber: String,
      },
    ],

    // Consent verification
    priorPledgeVerified: { type: Boolean, default: false },
    familyConsentObtained: { type: Boolean, default: false },
    familyConsentDetails: { type: String, default: "" },

    status: {
      type: String,
      enum: ["open", "retrieval_done", "transplanted", "closed", "cancelled"],
      default: "open",
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

const DeceasedDonorCase = mongoose.model(
  "DeceasedDonorCase",
  deceasedDonorCaseSchema,
);
export default DeceasedDonorCase;
