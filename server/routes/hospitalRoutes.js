import express from "express";
import Hospital from "../models/Hospital.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { sanitizeBody } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { sendNotification } from "../services/notificationService.js";
import User from "../models/User.js";

const router = express.Router();

// PUBLIC — list of approved hospitals (for donor/recipient dropdowns).
router.get("/approved", async (req, res, next) => {
  try {
    const hospitals = await Hospital.find({ status: "approved" })
      .select("name state district city approvedOrganCategories")
      .sort({ name: 1 });
    res.json(hospitals);
  } catch (e) {
    next(e);
  }
});

// PROTECT — everything below requires auth.
router.use(protect);

// GET /api/hospitals — admin sees all; hospital_admin sees own; others see approved.
router.get("/", async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === "super_admin") {
      filter = {};
    } else if (req.user.role === "hospital_admin") {
      filter = { _id: req.user.hospital };
    } else {
      filter = { status: "approved" };
    }
    // Filters
    if (req.query.state) filter.state = new RegExp(req.query.state, "i");
    if (req.query.district) filter.district = new RegExp(req.query.district, "i");
    if (req.query.status && req.user.role === "super_admin")
      filter.status = req.query.status;

    const hospitals = await Hospital.find(filter)
      .select("-statusHistory")
      .sort({ createdAt: -1 });
    res.json(hospitals);
  } catch (e) {
    next(e);
  }
});

// GET /api/hospitals/:id
router.get("/:id", async (req, res, next) => {
  try {
    const h = await Hospital.findById(req.params.id);
    if (!h) return res.status(404).json({ message: "Hospital not found" });
    // Visibility: admin or own hospital or approved
    const canSee =
      req.user.role === "super_admin" ||
      String(h._id) === String(req.user.hospital) ||
      h.status === "approved";
    if (!canSee)
      return res.status(403).json({ message: "Not authorised" });
    res.json(h);
  } catch (e) {
    next(e);
  }
});

// POST /api/hospitals/register — a hospital_admin registers their hospital.
// The account is created as hospital_admin with no hospital link until approved.
router.post(
  "/register",
  authorizeRoles("super_admin", "hospital_admin"),
  sanitizeBody(["status", "verifiedBy", "verifiedAt"]),
  async (req, res, next) => {
    try {
      // A hospital_admin may only register one hospital (their own).
      if (req.user.role === "hospital_admin" && req.user.hospital)
        return res.status(400).json({
          message: "Your account is already linked to a hospital.",
        });

      const required = [
        "name",
        "hospitalType",
        "address",
        "state",
        "district",
        "city",
        "officialEmail",
        "contactNumber",
        "registrationNumber",
        "institutionalHeadName",
        "authorisedRepresentativeName",
        "authorisedRepresentativePhone",
      ];
      for (const f of required)
        if (!req.body[f])
          return res.status(400).json({ message: `Missing field: ${f}` });

      const exists = await Hospital.findOne({
        registrationNumber: req.body.registrationNumber,
      });
      if (exists)
        return res
          .status(400)
          .json({ message: "A hospital with this registration number already exists" });

      const h = await Hospital.create({
        ...req.body,
        status: "pending",
        submittedBy: req.user._id,
      });

      // Link the hospital_admin to the hospital (still pending approval).
      if (req.user.role === "hospital_admin") {
        await User.findByIdAndUpdate(req.user._id, { hospital: h._id });
      }

      auditLog({
        user: req.user,
        action: "hospital_registered",
        resourceType: "hospital",
        resourceId: h._id,
        description: `Hospital ${h.name} submitted for verification`,
        req,
      });

      res.status(201).json(h);
    } catch (e) {
      next(e);
    }
  },
);

// PUT /api/hospitals/:id — hospital_admin updates own hospital (pending fields).
router.put(
  "/:id",
  authorizeRoles("super_admin", "hospital_admin"),
  sanitizeBody(["status", "verifiedBy", "verifiedAt", "registrationNumber"]),
  async (req, res, next) => {
    try {
      const h = await Hospital.findById(req.params.id);
      if (!h) return res.status(404).json({ message: "Hospital not found" });
      if (
        req.user.role === "hospital_admin" &&
        String(h._id) !== String(req.user.hospital)
      )
        return res.status(403).json({ message: "Not authorised for this hospital" });

      const allowed = [
        "name",
        "address",
        "state",
        "district",
        "city",
        "pincode",
        "officialEmail",
        "contactNumber",
        "website",
        "thotaRegistration",
        "transplantCentreRegistration",
        "retrievalCentreDetails",
        "approvedOrganCategories",
        "institutionalHeadName",
        "institutionalHeadDesignation",
        "authorisedRepresentativeName",
        "authorisedRepresentativePhone",
        "registrationExpiry",
        "renewalDueDate",
      ];
      for (const k of allowed) if (req.body[k] !== undefined) h[k] = req.body[k];

      await h.save();
      auditLog({
        user: req.user,
        action: "hospital_updated",
        resourceType: "hospital",
        resourceId: h._id,
        req,
      });
      res.json(h);
    } catch (e) {
      next(e);
    }
  },
);

// ===========================================================================
// Admin-only verification actions
// ===========================================================================
router.put(
  "/:id/verify",
  authorizeRoles("super_admin"),
  async (req, res, next) => {
    try {
      const { status, reason } = req.body;
      const h = await Hospital.findById(req.params.id);
      if (!h) return res.status(404).json({ message: "Hospital not found" });

      const previous = h.status;
      h.status = status;
      if (status === "approved") {
        h.verifiedBy = req.user._id;
        h.verifiedAt = new Date();
        h.approvalReason = reason || "";
      } else if (status === "rejected") {
        h.rejectionReason = reason || "";
      } else if (status === "suspended") {
        h.suspensionReason = reason || "";
      }
      h.statusHistory.push({
        status,
        changedBy: req.user._id,
        reason: reason || "",
        changedAt: new Date(),
      });
      await h.save();

      // Notify the hospital admin(s)
      const staff = await User.find({ hospital: h._id, role: "hospital_admin" });
      await Promise.all(
        staff.map((s) =>
          sendNotification({
            recipient: s._id,
            type: "hospital_verification",
            title: "Hospital verification update",
            message: `Your hospital status is now: ${status}.`,
            link: "/hospital",
            createdBy: req.user._id,
          }),
        ),
      );

      auditLog({
        user: req.user,
        action: "hospital_status_changed",
        resourceType: "hospital",
        resourceId: h._id,
        previousState: { status: previous },
        newState: { status },
        reason: reason || "",
        req,
      });
      res.json(h);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
