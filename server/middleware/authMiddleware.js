import jwt from "jsonwebtoken";
import User from "../models/User.js";

// ---------------------------------------------------------------------------
// protect — validates the JWT and loads the current user.
//   * Token is read from the Authorization: Bearer <token> header.
//   * tokenVersion is checked so a logout / forced re-login invalidates old
//     tokens.
//   * The account status is re-checked on every request (a suspended user
//     keeps their token but is blocked here).
// ---------------------------------------------------------------------------
export const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith("Bearer ")) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      if (!user)
        return res.status(401).json({ message: "User not found" });

      // tokenVersion mismatch ⇒ token has been revoked
      if (user.tokenVersion !== (decoded.tokenVersion || 0))
        return res
          .status(401)
          .json({ message: "Session expired, please login again" });

      if (user.accountStatus === "suspended")
        return res
          .status(403)
          .json({ message: "Your account has been suspended" });
      if (user.accountStatus === "deactivated")
        return res
          .status(403)
          .json({ message: "Your account has been deactivated" });

      req.user = user;
      return next();
    } catch {
      return res.status(401).json({ message: "Not authorized, token failed" });
    }
  }
  return res.status(401).json({ message: "Not authorized, no token" });
};

// Optional auth — attaches req.user if a valid token is present, but does not
// block unauthenticated requests. Used by routes that mix public + private
// behaviour.
export const optionalAuth = async (req, res, next) => {
  if (req.headers.authorization?.startsWith("Bearer ")) {
    try {
      const token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      if (user && user.tokenVersion === (decoded.tokenVersion || 0))
        req.user = user;
    } catch {
      /* ignore — leave req.user unset */
    }
  }
  return next();
};

// ---------------------------------------------------------------------------
// authorizeRoles — restrict a route to one or more roles.
//   Usage: router.get("/", protect, authorizeRoles("super_admin", "hospital_admin"), handler)
// ---------------------------------------------------------------------------
export const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user)
    return res.status(401).json({ message: "Authentication required" });
  if (!roles.includes(req.user.role))
    return res
      .status(403)
      .json({ message: "You do not have permission to perform this action" });
  return next();
};

// Backward-compatible alias used by the original admin routes.
export const isAdmin = authorizeRoles("super_admin");

// ---------------------------------------------------------------------------
// authorizePermissions — fine-grained RBAC.
//   The permission list is derived from the user's role (+ extras - revoked).
// ---------------------------------------------------------------------------
export const authorizePermissions = (...perms) => (req, res, next) => {
  if (!req.user)
    return res.status(401).json({ message: "Authentication required" });
  const userPerms = req.user.getPermissions
    ? req.user.getPermissions()
    : [];
  const ok = perms.some((p) => userPerms.includes(p));
  if (!ok)
    return res
      .status(403)
      .json({ message: "Missing required permission: " + perms.join(", ") });
  return next();
};

// ---------------------------------------------------------------------------
// verifyAccount — ensures the account is fully active (email verified).
//   Hospital staff routes additionally require an approved hospital link.
// ---------------------------------------------------------------------------
export const verifyAccount = (req, res, next) => {
  if (!req.user)
    return res.status(401).json({ message: "Authentication required" });
  if (req.user.accountStatus !== "active")
    return res
      .status(403)
      .json({ message: "Account is not active. Please complete verification." });
  return next();
};

// Hospital staff roles that require an approved hospital to operate.
const HOSPITAL_ROLES = [
  "hospital_admin",
  "transplant_coordinator",
  "medical_officer",
  "verification_officer",
  "allocation_officer",
  "laboratory_officer",
  "medical_auditor",
];

// verifyHospital — for hospital-staff routes: loads the hospital and checks
// it is approved. Sets req.hospitalStaff + req.hospital for downstream use.
export const verifyHospital = async (req, res, next) => {
  if (!req.user)
    return res.status(401).json({ message: "Authentication required" });
  if (!HOSPITAL_ROLES.includes(req.user.role))
    return res
      .status(403)
      .json({ message: "This action is reserved for hospital staff" });
  if (!req.user.hospital)
    return res
      .status(403)
      .json({ message: "You are not linked to a hospital" });

  const Hospital = (await import("../models/Hospital.js")).default;
  const HospitalStaff = (await import("../models/HospitalStaff.js")).default;

  const hospital = await Hospital.findById(req.user.hospital);
  if (!hospital)
    return res.status(404).json({ message: "Hospital not found" });
  if (hospital.status !== "approved")
    return res.status(403).json({
      message: "Your hospital is not yet approved for transplant operations",
    });

  const staff = await HospitalStaff.findOne({
    user: req.user._id,
    hospital: hospital._id,
    active: true,
  });
  if (!staff)
    return res
      .status(403)
      .json({ message: "You are not an active staff member of this hospital" });

  req.hospital = hospital;
  req.hospitalStaff = staff;
  return next();
};

// ---------------------------------------------------------------------------
// requireRecentAuthentication — for highly sensitive actions (role changes,
// hospital approval, allocation approval). Requires login within last 15 min.
// Implemented by checking a short-lived "recentAuthAt" on the decoded token.
// ---------------------------------------------------------------------------
export const requireRecentAuthentication = (req, res, next) => {
  if (!req.user)
    return res.status(401).json({ message: "Authentication required" });
  // The auth header is re-decoded for the issued-at timestamp.
  const token = req.headers.authorization?.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const issuedAt = new Date((decoded.iat || 0) * 1000);
    const fifteenMin = 15 * 60 * 1000;
    if (Date.now() - issuedAt.getTime() > fifteenMin)
      return res.status(403).json({
        message: "This action requires recent login. Please log in again.",
      });
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
};

export default protect;
