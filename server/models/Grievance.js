import mongoose from "mongoose";
import {
  GRIEVANCE_STATUS,
  GRIEVANCE_CATEGORIES,
} from "../config/constants.js";

// Grievance / complaint tracking with escalation.
const grievanceSchema = new mongoose.Schema(
  {
    complaintId: { type: String, required: true, unique: true, index: true },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    category: { type: String, enum: GRIEVANCE_CATEGORIES, required: true },
    subject: { type: String, required: true },
    description: { type: String, required: true },
    againstHospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      default: null,
    },
    againstUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    status: {
      type: String,
      enum: GRIEVANCE_STATUS,
      default: "submitted",
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    resolution: { type: String, default: "" },
    resolutionDate: { type: Date, default: null },
    escalationLevel: { type: Number, default: 0 },

    history: [
      {
        status: String,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        notes: String,
        changedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

const Grievance = mongoose.model("Grievance", grievanceSchema);
export default Grievance;
