import express from "express";
import DonorApplication from "../models/DonorApplication.js";
import DonorProfile from "../models/DonorProfile.js";
import {
  protect,
  authorizeRoles,
  verifyAccount,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody, parsePagination, paginatedResponse } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { sendNotification } from "../services/notificationService.js";
import { donorAppRef } from "../services/referenceService.js";
import { assertDonorApplicationTransition } from "../services/workflowService.js";
import User from "../models/User.js";

const router = express.Router();
router.use(protect);

// POST /api/donor-applications — donor submits an application.
router.post(
  "/",
  authorizeRoles("donor"),
  verifyAccount,
  sanitizeBody(["status", "referenceNumber"]),
  async (req, res, next) => {
    try {
      const {
        category,
        organ,
        bloodGroup,
        hospital,
        declarations = {},
        recipientRelationship = "",
      } = req.body;
      if (!category || !organ || !bloodGroup || !hospital)
        return res.status(400).json({
          message: "category, organ, bloodGroup and hospital are required",
        });

      // One active application per donor per category.
      const existing = await DonorApplication.findOne({
        donor: req.user._id,
        category,
        status: { $nin: ["rejected", "withdrawn", "closed"] },
      });
      if (existing)
        return res.status(400).json({
          message:
            "You already have an active application in this category. Withdraw it first if you wish to submit a new one.",
        });

      const profile = await DonorProfile.findOne({ user: req.user._id });
      if (!profile)
        return res
          .status(400)
          .json({ message: "Please complete your donor profile first" });

      const app = await DonorApplication.create({
        referenceNumber: donorAppRef(),
        donor: req.user._id,
        donorProfile: profile._id,
        category,
        organ,
        bloodGroup,
        hospital,
        declarations,
        recipientRelationship,
        status: "submitted",
        statusHistory: [{ status: "submitted", changedBy: req.user._id }],
      });

      await sendNotification({
        recipient: req.user._id,
        type: "application_submission",
        title: "Donor application submitted",
        message: `Your ${category} donor application (${app.referenceNumber}) has been submitted to the hospital for review.`,
        link: "/donor",
        createdBy: req.user._id,
      });

      auditLog({
        user: req.user,
        action: "donor_application_submitted",
        resourceType: "donor_application",
        resourceId: app._id,
        description: `Donor application ${app.referenceNumber} (${category}/${organ})`,
        req,
      });
      res.status(201).json(app);
    } catch (e) {
      next(e);
    }
  },
);

// GET /api/donor-applications/mine — donor sees own applications.
router.get("/mine", authorizeRoles("donor"), async (req, res, next) => {
  try {
    const apps = await DonorApplication.find({ donor: req.user._id })
      .populate("hospital", "name state city")
      .sort({ createdAt: -1 });
    res.json(apps);
  } catch (e) {
    next(e);
  }
});

// GET /api/donor-applications — hospital staff sees their hospital's apps; admin sees all.
router.get(
  "/",
  authorizeRoles(
    "super_admin",
    "hospital_admin",
    "transplant_coordinator",
    "verification_officer",
    "medical_officer",
  ),
  async (req, res, next) => {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const filter = {};
      if (req.user.role !== "super_admin") filter.hospital = req.user.hospital;
      if (req.query.status) filter.status = req.query.status;
      if (req.query.category) filter.category = req.query.category;
      if (req.query.organ) filter.organ = req.query.organ;

      const [data, total] = await Promise.all([
        DonorApplication.find(filter)
          .populate("donor", "name email phone")
          .populate("hospital", "name state city")
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 }),
        DonorApplication.countDocuments(filter),
      ]);
      res.json(paginatedResponse(data, total, page, limit));
    } catch (e) {
      next(e);
    }
  },
);

// GET /api/donor-applications/:id
router.get("/:id", async (req, res, next) => {
  try {
    const app = await DonorApplication.findById(req.params.id)
      .populate("donor", "name email phone bloodGroup age city state")
      .populate("hospital", "name state city status")
      .populate("donorProfile")
      .populate("assignedCoordinator", "name email");
    if (!app)
      return res.status(404).json({ message: "Application not found" });

    // Visibility: donor owner, hospital staff of this hospital, or admin.
    const isOwner = String(app.donor._id) === String(req.user._id);
    const isHospitalStaff =
      req.user.hospital && String(app.hospital._id) === String(req.user.hospital);
    const isAdmin = req.user.role === "super_admin";
    if (!isOwner && !isHospitalStaff && !isAdmin)
      return res.status(403).json({ message: "Not authorised" });
    res.json(app);
  } catch (e) {
    next(e);
  }
});

// PUT /api/donor-applications/:id/status — hospital staff / admin change status
// with workflow validation. The donor may only withdraw.
router.put(
  "/:id/status",
  async (req, res, next) => {
    try {
      const { status, reason = "", notes = "" } = req.body;
      const app = await DonorApplication.findById(req.params.id);
      if (!app)
        return res.status(404).json({ message: "Application not found" });

      const isOwner = String(app.donor) === String(req.user._id);
      const isHospitalStaff =
        req.user.hospital && String(app.hospital) === String(req.user.hospital);
      const isAdmin = req.user.role === "super_admin";

      // Donor can only withdraw their own app
      if (isOwner && status === "withdrawn" && !isHospitalStaff && !isAdmin) {
        // allowed
      } else if (!isHospitalStaff && !isAdmin) {
        return res
          .status(403)
          .json({ message: "Not authorised to change this application's status" });
      }

      assertDonorApplicationTransition(app.status, status);

      const previous = app.status;
      app.status = status;
      if (status === "rejected") app.rejectionReason = reason;
      app.statusHistory.push({
        status,
        changedBy: req.user._id,
        reason,
        notes,
        changedAt: new Date(),
      });
      await app.save();

      await sendNotification({
        recipient: app.donor,
        type: "medical_review_update",
        title: "Application status updated",
        message: `Your donor application (${app.referenceNumber}) is now: ${status}.`,
        link: "/donor",
        createdBy: req.user._id,
      });

      auditLog({
        user: req.user,
        action: "donor_application_status_changed",
        resourceType: "donor_application",
        resourceId: app._id,
        previousState: { status: previous },
        newState: { status },
        reason,
        req,
      });
      res.json(app);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
