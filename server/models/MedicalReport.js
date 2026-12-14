import mongoose from "mongoose";

// MedicalReport stores structured laboratory / diagnostic report metadata.
// The actual file lives in Document; this record describes the result.
const medicalReportSchema = new mongoose.Schema(
  {
    reportId: { type: String, required: true, unique: true, index: true },
    reportType: {
      type: String,
      enum: [
        "blood_test",
        "tissue_typing",
        "hla_typing",
        "cross_match",
        "imaging",
        "biopsy",
        "serology",
        "virology",
        "other",
      ],
      required: true,
    },
    title: { type: String, required: true },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    document: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      default: null,
    },

    // Polymorphic link to subject
    donorApplication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DonorApplication",
      default: null,
    },
    waitingListEntry: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WaitingListEntry",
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

    resultSummary: { type: String, default: "" },
    resultValues: { type: String, default: "" },
    performedDate: { type: Date, default: null },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const MedicalReport = mongoose.model("MedicalReport", medicalReportSchema);
export default MedicalReport;
