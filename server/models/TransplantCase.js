import mongoose from "mongoose";
import {
  TRANSPLANT_CASE_STATUS,
  TRANSPLANT_TRANSITIONS,
  ORGANS,
  BLOOD_GROUPS,
} from "../config/constants.js";

// TransplantCase is the master record that tracks one transplant from
// initiation to follow-up. Every status change is a controlled transition.
const transplantCaseSchema = new mongoose.Schema(
  {
    caseId: { type: String, required: true, unique: true, index: true },
    organ: { type: String, enum: ORGANS, required: true },
    donorBloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },

    // Source donor case (one of these must be set)
    deceasedDonorCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeceasedDonorCase",
      default: null,
    },
    livingDonorCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LivingDonorCase",
      default: null,
    },

    // The organ offer that triggered this case
    organOffer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "OrganOffer",
      default: null,
    },

    // Recipient
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    recipientWaitingListEntry: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WaitingListEntry",
      default: null,
    },

    // Transplant hospital
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    status: {
      type: String,
      enum: TRANSPLANT_CASE_STATUS,
      default: "initiated",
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

    scheduledDate: { type: Date, default: null },
    completedDate: { type: Date, default: null },
    cancellationReason: { type: String, default: "" },

    assignedSurgeon: { type: String, default: "" },
    assignedCoordinator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

transplantCaseSchema.methods.canTransitionTo = function (next) {
  const allowed = TRANSPLANT_TRANSITIONS[this.status] || [];
  return allowed.includes(next);
};

const TransplantCase = mongoose.model(
  "TransplantCase",
  transplantCaseSchema,
);
export default TransplantCase;
