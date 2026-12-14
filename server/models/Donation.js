import mongoose from "mongoose";
import { ORGANS, BLOOD_GROUPS } from "../config/constants.js";

// ---------------------------------------------------------------------------
// DEPRECATED MODEL — retained for backward-compatible migration only.
//
// The original LifeLink project used a direct donor-to-recipient Donation
// model where donors published "available" organs and recipients contacted
// them directly. This violates the upgraded architecture's central rule:
// donors and recipients must NEVER transact directly.
//
// This model is kept ONLY so that existing MongoDB records can be migrated by
// the seed/migration script into the new DonorApplication / TransplantCase
// structures. New code MUST NOT create Donation documents.
// ---------------------------------------------------------------------------

const donationSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    organ: { type: String, required: true, enum: ORGANS },
    bloodGroup: { type: String, required: true, enum: BLOOD_GROUPS },
    city: { type: String, required: true, trim: true },
    hospital: { type: String, required: true, trim: true },
    note: { type: String, default: "" },
    status: {
      type: String,
      enum: ["available", "matched", "completed"],
      default: "available",
    },
    migrated: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model("Donation", donationSchema);
