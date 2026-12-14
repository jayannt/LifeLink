import express from "express";
import TransplantCase from "../models/TransplantCase.js";
import OrganOffer from "../models/OrganOffer.js";
import WaitingListEntry from "../models/WaitingListEntry.js";
import {
  protect,
  authorizeRoles,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody, parsePagination, paginatedResponse } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { sendNotification } from "../services/notificationService.js";
import { transplantCaseRef } from "../services/referenceService.js";
import { assertTransplantTransition } from "../services/workflowService.js";

const router = express.Router();
router.use(protect);

const CASE_STAFF = [
  "super_admin",
  "hospital_admin",
  "transplant_coordinator",
  "medical_officer",
  "allocation_officer",
];

// POST /api/transplant-cases — initiate from an accepted organ offer.
router.post(
  "/",
  authorizeRoles("super_admin", "hospital_admin", "transplant_coordinator"),
  verifyHospital,
  sanitizeBody(["caseId", "status"]),
  async (req, res, next) => {
    try {
      const offer = await OrganOffer.findById(req.body.organOffer);
      if (!offer) return res.status(404).json({ message: "Organ offer not found" });
      if (offer.status !== "accepted")
        return res
          .status(400)
          .json({ message: "Organ offer must be accepted before creating a case" });

      const existing = await TransplantCase.findOne({ organOffer: offer._id });
      if (existing)
        return res
          .status(400)
          .json({ message: "A transplant case already exists for this offer" });

      const c = await TransplantCase.create({
        caseId: transplantCaseRef(),
        organ: offer.organ,
        donorBloodGroup: offer.donorBloodGroup,
        deceasedDonorCase: offer.deceasedDonorCase,
        livingDonorCase: offer.livingDonorCase,
        organOffer: offer._id,
        recipient: offer.allocationProposal.proposedRecipient,
        recipientWaitingListEntry: offer.allocationProposal.waitingListEntry,
        hospital: req.user.hospital,
        status: "initiated",
        statusHistory: [{ status: "initiated", changedBy: req.user._id }],
        createdBy: req.user._id,
      });

      await sendNotification({
        recipient: c.recipient,
        type: "transplant_case_milestone",
        title: "Transplant case initiated",
        message: `A transplant case (${c.caseId}) has been initiated for you. Hospital staff will guide you through the next steps.`,
        link: "/recipient",
        createdBy: req.user._id,
      });

      auditLog({
        user: req.user,
        action: "transplant_case_initiated",
        resourceType: "transplant_case",
        resourceId: c._id,
        description: `Initiated transplant case ${c.caseId}`,
        req,
      });
      res.status(201).json(c);
    } catch (e) {
      next(e);
    }
  },
);

router.get("/", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.user.role === "recipient") {
      filter.recipient = req.user._id;
    } else if (req.user.role === "donor") {
      // Donors can see cases that involve them via living/deceased case — limited view
      return res.status(403).json({
        message:
          "Donors view case progress via their donor application dashboard.",
      });
    } else if (req.user.role !== "super_admin") {
      filter.hospital = req.user.hospital;
    }
    if (req.query.status) filter.status = req.query.status;
    const [data, total] = await Promise.all([
      TransplantCase.find(filter)
        .populate("hospital", "name")
        .populate("recipient", "name")
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      TransplantCase.countDocuments(filter),
    ]);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (e) {
    next(e);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const c = await TransplantCase.findById(req.params.id)
      .populate("hospital", "name state city")
      .populate("recipient", "name")
      .populate("organOffer");
    if (!c) return res.status(404).json({ message: "Case not found" });
    const isRecipient = String(c.recipient._id) === String(req.user._id);
    const isHospital =
      req.user.hospital && String(c.hospital._id) === String(req.user.hospital);
    const isAdmin = req.user.role === "super_admin";
    if (!isRecipient && !isHospital && !isAdmin)
      return res.status(403).json({ message: "Not authorised" });
    // Recipients see a stripped view (no internal notes / staff-only fields)
    if (isRecipient && !isHospital && !isAdmin) {
      return res.json({
        _id: c._id,
        caseId: c.caseId,
        organ: c.organ,
        status: c.status,
        statusHistory: c.statusHistory.map((s) => ({
          status: s.status,
          changedAt: s.changedAt,
        })),
        scheduledDate: c.scheduledDate,
        hospital: { name: c.hospital.name, city: c.hospital.city },
      });
    }
    res.json(c);
  } catch (e) {
    next(e);
  }
});

// PUT /api/transplant-cases/:id/status — controlled transition.
router.put(
  "/:id/status",
  authorizeRoles(...CASE_STAFF),
  verifyHospital,
  async (req, res, next) => {
    try {
      const { status, reason = "", notes = "", scheduledDate } = req.body;
      const c = await TransplantCase.findById(req.params.id);
      if (!c) return res.status(404).json({ message: "Case not found" });
      if (
        req.user.role !== "super_admin" &&
        String(c.hospital) !== String(req.user.hospital)
      )
        return res.status(403).json({ message: "Not authorised" });

      assertTransplantTransition(c.status, status);
      const previous = c.status;
      c.status = status;
      if (scheduledDate) c.scheduledDate = scheduledDate;
      if (status === "completed") c.completedDate = new Date();
      if (status === "cancelled") c.cancellationReason = reason;
      c.statusHistory.push({
        status,
        changedBy: req.user._id,
        reason,
        notes,
        changedAt: new Date(),
      });
      await c.save();

      await sendNotification({
        recipient: c.recipient,
        type: "transplant_case_milestone",
        title: "Transplant case update",
        message: `Your transplant case (${c.caseId}) is now: ${status}.`,
        link: "/recipient",
        createdBy: req.user._id,
      });

      auditLog({
        user: req.user,
        action: "transplant_case_status_changed",
        resourceType: "transplant_case",
        resourceId: c._id,
        previousState: { status: previous },
        newState: { status },
        reason,
        req,
      });
      res.json(c);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
