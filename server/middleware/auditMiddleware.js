import AuditLog from "../models/AuditLog.js";

// auditLog — call this from any route that performs a sensitive operation.
// It writes a single append-only AuditLog entry. Never throws to the caller;
// audit failures are logged but do not break the user flow.
export const auditLog = async ({
  user,
  action,
  resourceType = "",
  resourceId = "",
  description = "",
  previousState = null,
  newState = null,
  reason = "",
  req = null,
}) => {
  try {
    await AuditLog.create({
      user: user?._id || null,
      userRole: user?.role || "",
      userEmail: user?.email || "",
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : "",
      description,
      previousState,
      newState,
      reason,
      ipAddress: req?.ip || req?.connection?.remoteAddress || "",
      userAgent: req?.get?.("user-agent") || "",
    });
  } catch (e) {
    console.error("[AUDIT LOG FAILURE]", e.message);
  }
};

// audit middleware factory — for simple "user accessed X" records.
export const auditAction = (action, resourceType = "") => (req, res, next) => {
  res.on("finish", () => {
    if (res.statusCode < 400) {
      auditLog({
        user: req.user,
        action,
        resourceType,
        resourceId: req.params.id || "",
        req,
      });
    }
  });
  next();
};

export default auditLog;
