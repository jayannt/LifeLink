import mongoose from "mongoose";

// FollowUpRecord tracks post-transplant or post-donation follow-up visits.
const followUpRecordSchema = new mongoose.Schema(
  {
    followUpId: { type: String, required: true, unique: true, index: true },
    transplantCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TransplantCase",
      required: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    followUpType: {
      type: String,
      enum: ["post_transplant", "post_donation", "complication_review"],
      required: true,
    },
    followUpDate: { type: Date, default: Date.now },
    nextFollowUpDate: { type: Date, default: null },

    clinicalStatus: {
      type: String,
      enum: ["stable", "improving", "complications", "critical", "deceased"],
      default: "stable",
    },
    graftFunction: {
      type: String,
      enum: ["good", "fair", "poor", "failed", "not_applicable"],
      default: "good",
    },
    notes: { type: String, default: "" },
    medications: { type: String, default: "" },
    investigationSummary: { type: String, default: "" },
  },
  { timestamps: true },
);

const FollowUpRecord = mongoose.model(
  "FollowUpRecord",
  followUpRecordSchema,
);
export default FollowUpRecord;
