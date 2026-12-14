import express from "express";
import DeceasedDonorCase from "../models/DeceasedDonorCase.js";
import DonorApplication from "../models/DonorApplication.js";
import {
  protect,
  authorizeRoles,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody, parsePagination, paginatedResponse } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { sendNotification } from "../services/notificationService.js";
import { deceasedCaseRef } from "../services/referenceService.js";

const router = express.Router();
router.use(protect);

// Only authorised hospital personnel can create / process a deceased donor case.
const DECEASED_STAFF = [
  "super_admin",
  "hospital_admin",
  "transplant_coordinator",
  "medical_officer",
];

const STAGE_FLOW = [
  "pledge_registered",
  "potential_donor_identified",
  "hospital_admission",
  "medical_evaluation",
  "brain_stem_death_determination",
  "statutory_medical_board_certification",
  "prior_authorisation_family_consent",
  "transplant_coordinator_documentation",
  "donor_medical_suitability",
  "organ_specific_assessment",
  "organ_retrieval_authorisation",
  "organ_offer_to_allocation_network",
  "recipient_allocation",
  "hospital_acceptance",
  "organ_retrieval",
  "preservation_transport",
  "transplantation",
  "completion_documentation",
  "follow_up_outcome",
];

router.post(
  "/",
  authorizeRoles(...DECEASED_STAFF),
  verifyHospital,
  sanitizeBody(["caseId", "status"]),
  async (req, res, next) => {
    try {
      const c = await DeceasedDonorCase.create({
        caseId: deceasedCaseRef(),
        hospital: req.user.hospital,
        pledgeApplication: req.body.pledgeApplication || null,
        patientCode: req.body.patientCode,
        donorBloodGroup: req.body.donorBloodGroup,
        ageBracket: req.body.ageBracket,
        gender: req.body.gender || "undisclosed",
        organsForDonation: req.body.organsForDonation || [],
        currentStage: "pledge_registered",
        stageHistory: [{ stage: "pledge_registered", changedBy: req.user._id }],
        status: "open",
        createdBy: req.user._id,
      });
      auditLog({
        user: req.user,
        action: "deceased_donor_case_created",
        resourceType: "deceased_donor_case",
        resourceId: c._id,
        description: `Created deceased donor case ${c.caseId}`,
        req,
      });
      res.status(201).json(c);
    } catch (e) {
      next(e);
    }
  },
);

router.get(
  "/",
  authorizeRoles(...DECEASED_STAFF),
  async (req, res, next) => {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const filter = {};
      if (req.user.role !== "super_admin") filter.hospital = req.user.hospital;
      if (req.query.status) filter.status = req.query.status;
      const [data, total] = await Promise.all([
        DeceasedDonorCase.find(filter)
          .populate("hospital", "name")
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 }),
        DeceasedDonorCase.countDocuments(filter),
      ]);
      res.json(paginatedResponse(data, total, page, limit));
    } catch (e) {
      next(e);
    }
  },
);

router.get("/:id", authorizeRoles(...DECEASED_STAFF), async (req, res, next) => {
  try {
    const c = await DeceasedDonorCase.findById(req.params.id).populate(
      "hospital",
      "name state city",
    );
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

// Advance the case to the next stage (strict ordering).
router.put(
  "/:id/advance",
  authorizeRoles(...DECEASED_STAFF),
  verifyHospital,
  async (req, res, next) => {
    try {
      const c = await DeceasedDonorCase.findById(req.params.id);
      if (!c) return res.status(404).json({ message: "Case not found" });
      if (
        req.user.role !== "super_admin" &&
        String(c.hospital) !== String(req.user.hospital)
      )
        return res.status(403).json({ message: "Not authorised" });

      const idx = STAGE_FLOW.indexOf(c.currentStage);
      if (idx === -1 || idx >= STAGE_FLOW.length - 1)
        return res.status(400).json({ message: "Case is already at the final stage" });
      const previous = c.currentStage;
      c.currentStage = STAGE_FLOW[idx + 1];
      c.stageHistory.push({
        stage: c.currentStage,
        changedBy: req.user._id,
        notes: req.body.notes || "",
        changedAt: new Date(),
      });

      // Side-effects at specific stages
      if (c.currentStage === "statutory_medical_board_certification" && req.body.medicalBoardMembers) {
        c.brainDeathCertifiedAt = new Date();
        c.medicalBoardMembers = req.body.medicalBoardMembers;
      }
      if (c.currentStage === "prior_authorisation_family_consent") {
        c.priorPledgeVerified = req.body.priorPledgeVerified ?? c.priorPledgeVerified;
        c.familyConsentObtained = req.body.familyConsentObtained ?? c.familyConsentObtained;
        if (req.body.familyConsentDetails) c.familyConsentDetails = req.body.familyConsentDetails;
      }
      if (c.currentStage === "follow_up_outcome") c.status = "closed";
      await c.save();

      auditLog({
        user: req.user,
        action: "deceased_case_stage_advanced",
        resourceType: "deceased_donor_case",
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
