import mongoose from "mongoose";
import { ORGANS } from "../config/constants.js";

// AllocationPolicy is a configurable, versioned policy that the allocation
// engine consults when generating a candidate list. The system NEVER makes the
// final allocation decision — it produces decision-support output only.
const allocationPolicySchema = new mongoose.Schema(
  {
    policyName: { type: String, required: true },
    applicableOrgan: { type: String, enum: ORGANS, required: true },
    jurisdiction: { type: String, default: "national" },
    effectiveDate: { type: Date, required: true },
    expiryDate: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },

    // Weighted priority criteria (weights must sum to ~100)
    priorityCriteria: {
      medicalUrgencyWeight: { type: Number, default: 40, min: 0, max: 100 },
      waitingTimeWeight: { type: Number, default: 30, min: 0, max: 100 },
      geographicProximityWeight: { type: Number, default: 20, min: 0, max: 100 },
      paediatricPriorityWeight: { type: Number, default: 10, min: 0, max: 100 },
    },
    compatibilityCriteria: {
      requireBloodGroupMatch: { type: Boolean, default: true },
      requireTissueTyping: { type: Boolean, default: false },
    },
    geographicAllocationSequence: { type: [String], default: ["local", "regional", "national"] },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    version: { type: Number, default: 1 },
    notes: { type: String, default: "" },
  },
  { timestamps: true },
);

const AllocationPolicy = mongoose.model(
  "AllocationPolicy",
  allocationPolicySchema,
);
export default AllocationPolicy;
