import express from "express";
import RecipientProfile from "../models/RecipientProfile.js";
import WaitingListEntry from "../models/WaitingListEntry.js";
import {
  protect,
  authorizeRoles,
  verifyAccount,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody, parsePagination, paginatedResponse } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { sendNotification } from "../services/notificationService.js";
import { waitingListRef } from "../services/referenceService.js";
import { assertWaitingListTransition } from "../services/workflowService.js";

const router = express.Router();
router.use(protect);

// POST /api/recipients/register — recipient submits a transplant registration
// to their preferred hospital. This creates a WaitingListEntry in
// "application_submitted" status — NOT a confirmed listing.
router.post(
  "/register",
  authorizeRoles("recipient"),
  verifyAccount,
  sanitizeBody(["status", "registrationNumber"]),
  async (req, res, next) => {
    try {
      const profile = await RecipientProfile.findOne({ user: req.user._id });
      if (!profile)
        return res
          .status(400)
          .json({ message: "Please complete your recipient profile first" });
      if (!profile.preferredHospital)
        return res
          .status(400)
          .json({ message: "Please select a preferred transplant hospital in your profile" });

      // Prevent duplicate active registration for the same organ at the same hospital.
      const existing = await WaitingListEntry.findOne({
        recipient: req.user._id,
        hospital: profile.preferredHospital,
        organ: profile.requiredOrgan,
        status: { $nin: ["transplanted", "removed_from_list", "withdrawn"] },
      });
      if (existing)
        return res.status(400).json({
          message:
            "You already have an active registration for this organ at this hospital.",
        });

      const entry = await WaitingListEntry.create({
        registrationNumber: waitingListRef(),
        recipient: req.user._id,
        recipientProfile: profile._id,
        hospital: profile.preferredHospital,
        organ: profile.requiredOrgan,
        bloodGroup: profile.bloodGroup,
        status: "application_submitted",
        statusHistory: [{ status: "application_submitted", changedBy: req.user._id }],
        clinicalNotes: req.body.clinicalNotes || "",
      });

      await sendNotification({
        recipient: req.user._id,
        type: "waiting_list_registration",
        title: "Transplant registration submitted",
        message: `Your transplant registration (${entry.registrationNumber}) has been submitted for hospital verification.`,
        link: "/recipient",
        createdBy: req.user._id,
      });

      auditLog({
        user: req.user,
        action: "recipient_registration_submitted",
        resourceType: "waiting_list_entry",
        resourceId: entry._id,
        description: `Transplant registration ${entry.registrationNumber}`,
        req,
      });
      res.status(201).json(entry);
    } catch (e) {
      next(e);
    }
  },
);

// GET /api/recipients/registrations/mine
router.get("/registrations/mine", authorizeRoles("recipient"), async (req, res, next) => {
  try {
    const entries = await WaitingListEntry.find({ recipient: req.user._id })
      .populate("hospital", "name state city")
      .sort({ createdAt: -1 });
    res.json(entries);
  } catch (e) {
    next(e);
  }
});

// GET /api/recipients/registrations — hospital staff sees their hospital's list.
router.get(
  "/registrations",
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
      if (req.query.organ) filter.organ = req.query.organ;
      const [data, total] = await Promise.all([
        WaitingListEntry.find(filter)
          .populate("recipient", "name email phone bloodGroup")
          .populate("hospital", "name")
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 }),
        WaitingListEntry.countDocuments(filter),
      ]);
      res.json(paginatedResponse(data, total, page, limit));
    } catch (e) {
      next(e);
    }
  },
);

// PUT /api/recipients/registrations/:id/status — hospital staff update status.
// Recipients can never change their own priority or status.
router.put(
  "/registrations/:id/status",
  authorizeRoles(
    "super_admin",
    "hospital_admin",
    "transplant_coordinator",
    "medical_officer",
  ),
  verifyHospital,
  async (req, res, next) => {
    try {
      const { status, reason = "", medicalPriority, clinicalNotes } = req.body;
      const entry = await WaitingListEntry.findById(req.params.id);
      if (!entry)
        return res.status(404).json({ message: "Registration not found" });
      if (
        req.user.role !== "super_admin" &&
        String(entry.hospital) !== String(req.user.hospital)
      )
        return res.status(403).json({ message: "Not authorised" });

      assertWaitingListTransition(entry.status, status);
      const previous = entry.status;
      entry.status = status;
      if (medicalPriority) entry.medicalPriority = medicalPriority;
      if (clinicalNotes !== undefined) entry.clinicalNotes = clinicalNotes;
      entry.statusHistory.push({
        status,
        changedBy: req.user._id,
        reason,
        changedAt: new Date(),
      });
      await entry.save();

      await sendNotification({
        recipient: entry.recipient,
        type: "waiting_list_registration",
        title: "Registration status updated",
        message: `Your transplant registration (${entry.registrationNumber}) is now: ${status}.`,
        link: "/recipient",
        createdBy: req.user._id,
      });

      auditLog({
        user: req.user,
        action: "waiting_list_status_changed",
        resourceType: "waiting_list_entry",
        resourceId: entry._id,
        previousState: { status: previous },
        newState: { status, medicalPriority },
        reason,
        req,
      });
      res.json(entry);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
