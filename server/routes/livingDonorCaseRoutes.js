import express from "express";
import LivingDonorCase from "../models/LivingDonorCase.js";
import DonorApplication from "../models/DonorApplication.js";
import {
  protect,
  authorizeRoles,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody, parsePagination, paginatedResponse } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { livingCaseRef } from "../services/referenceService.js";

const router = express.Router();
router.use(protect);

const LIVING_STAFF = [
  "super_admin",
  "hospital_admin",
  "transplant_coordinator",
  "medical_officer",
];

const STAGE_FLOW = [
  "interest_registered",
  "identity_verification",
  "relationship_documentation",
  "voluntary_consent",
  "initial_medical_screening",
  "detailed_medical_assessment",
  "psychological_assessment",
  "independent_donor_counselling",
  "recipient_medical_evaluation",
  "compatibility_testing",
  "legal_documentation",
  "authorisation_committee_review",
  "hospital_level_approval",
  "surgery_scheduling",
  "procedure_completion",
  "post_donation_followup",
];

// Hospital staff create a living donor case from an approved donor application.
router.post(
  "/",
  authorizeRoles(...LIVING_STAFF),
  verifyHospital,
  sanitizeBody(["caseId", "status"]),
  async (req, res, next) => {
    try {
      const app = await DonorApplication.findById(req.body.application);
      if (!app)
        return res.status(404).json({ message: "Donor application not found" });
      if (app.category !== "living")
        return res
          .status(400)
          .json({ message: "Application is not a living-donation category" });
      if (
        req.user.role !== "super_admin" &&
        String(app.hospital) !== String(req.user.hospital)
      )
        return res.status(403).json({ message: "Not authorised" });

      const existing = await LivingDonorCase.findOne({ application: app._id });
      if (existing)
        return res
          .status(400)
          .json({ message: "A living donor case already exists for this application" });

      const c = await LivingDonorCase.create({
        caseId: livingCaseRef(),
        application: app._id,
        donor: app.donor,
        hospital: app.hospital,
        organ: app.organ,
        donorBloodGroup: app.bloodGroup,
        linkedRecipient: req.body.linkedRecipient || null,
        linkedRecipientProfile: req.body.linkedRecipientProfile || null,
        currentStage: "interest_registered",
        stageHistory: [{ stage: "interest_registered", changedBy: req.user._id }],
        status: "open",
      });
      auditLog({
        user: req.user,
        action: "living_donor_case_created",
        resourceType: "living_donor_case",
        resourceId: c._id,
        description: `Created living donor case ${c.caseId}`,
        req,
      });
      res.status(201).json(c);
    } catch (e) {
      next(e);
    }
  },
);

router.get("/", authorizeRoles(...LIVING_STAFF), async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.user.role !== "super_admin") filter.hospital = req.user.hospital;
    if (req.query.status) filter.status = req.query.status;
    const [data, total] = await Promise.all([
      LivingDonorCase.find(filter)
        .populate("donor", "name email")
        .populate("hospital", "name")
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      LivingDonorCase.countDocuments(filter),
    ]);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (e) {
    next(e);
  }
});

router.get("/:id", authorizeRoles(...LIVING_STAFF), async (req, res, next) => {
  try {
    const c = await LivingDonorCase.findById(req.params.id)
      .populate("donor", "name email")
      .populate("hospital", "name state city");
    if (!c) return res.status(404).json({ message: "Case not found" });
    if (
      req.user.role !== "super_admin" &&
      String(c.hospital) !== String(req.user.hospital)
    )
      return res.status(403).json({ message: "Not authorised" });
    res.json(c);
  } catch (e) {
    next(e);
  }
});

// Advance to next stage (strict ordering).
router.put(
  "/:id/advance",
  authorizeRoles(...LIVING_STAFF),
  verifyHospital,
  async (req, res, next) => {
    try {
      const c = await LivingDonorCase.findById(req.params.id);
      if (!c) return res.status(404).json({ message: "Case not found" });
      if (
        req.user.role !== "super_admin" &&
        String(c.hospital) !== String(req.user.hospital)
      )
        return res.status(403).json({ message: "Not authorised" });
      const idx = STAGE_FLOW.indexOf(c.currentStage);
      if (idx === -1 || idx >= STAGE_FLOW.length - 1)
        return res.status(400).json({ message: "Already at final stage" });
      const previous = c.currentStage;
      c.currentStage = STAGE_FLOW[idx + 1];
      c.stageHistory.push({
        stage: c.currentStage,
        changedBy: req.user._id,
        notes: req.body.notes || "",
        changedAt: new Date(),
      });
      if (c.currentStage === "post_donation_followup") c.status = "completed";
      await c.save();
      auditLog({
        user: req.user,
        action: "living_case_stage_advanced",
        resourceType: "living_donor_case",
        resourceId: c._id,
        previousState: { stage: previous },
        newState: { stage: c.currentStage },
        req,
      });
      res.json(c);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
