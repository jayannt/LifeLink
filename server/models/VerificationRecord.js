import mongoose from "mongoose";

// VerificationRecord is a generic verification event used by verification
// officers for hospitals, documents, applications and waiting-list entries.
const verificationRecordSchema = new mongoose.Schema(
  {
    verificationId: { type: String, required: true, unique: true, index: true },
    resourceType: {
      type: String,
      enum: ["hospital", "document", "donor_application", "recipient_registration", "waiting_list_entry", "consent"],
      required: true,
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      default: null,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    outcome: {
      type: String,
      enum: ["approved", "rejected", "requires_additional_info", "on_hold"],
      required: true,
    },
    notes: { type: String, default: "" },
    reason: { type: String, default: "" },
    verifiedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

const VerificationRecord = mongoose.model(
  "VerificationRecord",
  verificationRecordSchema,
);
export default VerificationRecord;
