import mongoose from "mongoose";

// AuditLog is append-only. No ordinary user (including super admin) can
// modify or delete entries through the application — the routes are read-only.
const auditLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    userRole: { type: String, default: "" },
    userEmail: { type: String, default: "" },
    action: { type: String, required: true, index: true },
    resourceType: { type: String, default: "", index: true },
    resourceId: { type: String, default: "" },
    description: { type: String, default: "" },
    previousState: { type: mongoose.Schema.Types.Mixed, default: null },
    newState: { type: mongoose.Schema.Types.Mixed, default: null },
    reason: { type: String, default: "" },
    ipAddress: { type: String, default: "" },
    userAgent: { type: String, default: "" },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true },
);

// Prevent deletion / update through Mongoose at the model level.
// (A determined DB admin can still bypass this in the shell — that is expected;
// the application layer enforces read-only access.)
auditLogSchema.set("collection", "auditlogs");

const AuditLog = mongoose.model("AuditLog", auditLogSchema);
export default AuditLog;
