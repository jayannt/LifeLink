import mongoose from "mongoose";

// MedicalAssessment records a clinical assessment by an authorised medical
// officer. It is attached to a donor application, living/deceased case, or a
// recipient's waiting-list entry.
const medicalAssessmentSchema = new mongoose.Schema(
  {
    assessmentId: { type: String, required: true, unique: true, index: true },
    assessmentType: {
      type: String,
      enum: [
        "donor_initial_screening",
        "donor_detailed_medical",
        "donor_psychological",
        "donor_suitability",
        "recipient_readiness",
        "recipient_eligibility",
        "deceased_donor_suitability",
        "organ_specific",
        "follow_up",
      ],
      required: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
    },

    // Polymorphic link
    donorApplication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DonorApplication",
      default: null,
    },
    livingDonorCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LivingDonorCase",
      default: null,
    },
    deceasedDonorCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeceasedDonorCase",
      default: null,
    },
    waitingListEntry: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WaitingListEntry",
      default: null,
    },

    clinicalNotes: { type: String, default: "" },
    findings: { type: String, default: "" },
    recommendation: { type: String, default: "" },
    suitability: {
      type: String,
      enum: ["suitable", "unsuitable", "conditionally_suitable", "pending"],
      default: "pending",
    },
    decision: {
      type: String,
      enum: ["approved", "rejected", "on_hold", "pending"],
      default: "pending",
    },
    decisionReason: { type: String, default: "" },

    assessedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

const MedicalAssessment = mongoose.model(
  "MedicalAssessment",
  medicalAssessmentSchema,
);
export default MedicalAssessment;
