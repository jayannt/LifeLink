import mongoose from "mongoose";

// ---------------------------------------------------------------------------
// DEPRECATED MODEL — retained for backward-compatible migration only.
//
// The original Request model allowed a recipient to send a request directly
// to a donor for a specific donation, and the donor could accept/reject it.
// This direct donor-to-recipient workflow is removed in the upgraded system.
//
// Existing Request records are migrated into OrganOffer + TransplantCase
// documents by the migration script. New code MUST NOT create Request docs.
// ---------------------------------------------------------------------------

const requestSchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Donation",
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    message: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
    migrated: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model("Request", requestSchema);
