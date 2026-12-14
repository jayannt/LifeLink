import mongoose from "mongoose";
import {
  WAITING_LIST_STATUS,
  ORGANS,
  BLOOD_GROUPS,
  WAITING_LIST_TRANSITIONS,
} from "../config/constants.js";

// WaitingListEntry is the recipient's place on a hospital's waiting list.
// The recipient can never change their own priority — only authorised
// professionals can update clinical priority or status.
const waitingListEntrySchema = new mongoose.Schema(
  {
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    recipientProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RecipientProfile",
      required: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },
    organ: { type: String, enum: ORGANS, required: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },

    // Clinical priority — recorded by authorised personnel only
    medicalPriority: {
      type: String,
      enum: ["routine", "urgent", "highly_urgent", "super_urgent"],
      default: "routine",
    },
    priorityScore: { type: Number, default: 0, min: 0, max: 100 },

    status: {
      type: String,
      enum: WAITING_LIST_STATUS,
      default: "application_submitted",
      index: true,
    },
    statusHistory: [
      {
        status: String,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        reason: String,
        changedAt: { type: Date, default: Date.now },
      },
    ],

    registeredAt: { type: Date, default: Date.now },
    nextReassessmentDate: { type: Date, default: null },
    clinicalNotes: { type: String, default: "" },
  },
  { timestamps: true },
);

waitingListEntrySchema.methods.canTransitionTo = function (next) {
  const allowed = WAITING_LIST_TRANSITIONS[this.status] || [];
  return allowed.includes(next);
};

const WaitingListEntry = mongoose.model(
  "WaitingListEntry",
  waitingListEntrySchema,
);
export default WaitingListEntry;
