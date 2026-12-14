import express from "express";
import OrganOffer from "../models/OrganOffer.js";
import AllocationPolicy from "../models/AllocationPolicy.js";
import DeceasedDonorCase from "../models/DeceasedDonorCase.js";
import {
  protect,
  authorizeRoles,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody, parsePagination, paginatedResponse } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { sendNotification } from "../services/notificationService.js";
import { organOfferRef } from "../services/referenceService.js";
import { assertOrganOfferTransition } from "../services/workflowService.js";
import {
  generateCandidateList,
  createOrganOfferFromProposal,
} from "../services/allocationService.js";

const router = express.Router();
router.use(protect);

const OFFER_STAFF = [
  "super_admin",
  "hospital_admin",
  "allocation_officer",
  "transplant_coordinator",
];

// POST /api/organ-offers/generate — run proposal and create an offer in
// "created" status (still needs review before it is sent).
router.post(
  "/generate",
  authorizeRoles("super_admin", "allocation_officer", "hospital_admin"),
  verifyHospital,
  async (req, res, next) => {
    try {
      const { organ, donorBloodGroup, deceasedDonorCaseId, livingDonorCaseId } =
        req.body;
      if (!organ || !donorBloodGroup)
        return res
          .status(400)
          .json({ message: "organ and donorBloodGroup are required" });

      const proposal = await generateCandidateList({
        organ,
        donorBloodGroup,
        sourceHospitalId: req.user.hospital,
      });
      if (proposal.candidates.length === 0)
        return res
          .status(400)
          .json({ message: "No eligible candidates found for this organ" });

      const offer = await createOrganOfferFromProposal({
        organ,
        donorBloodGroup,
        sourceHospitalId: req.user.hospital,
        offeredToHospitalId: proposal.candidates[0].hospital,
        proposal,
        deceasedDonorCaseId,
        livingDonorCaseId,
        createdBy: req.user._id,
      });
      auditLog({
        user: req.user,
        action: "organ_offer_created",
        resourceType: "organ_offer",
        resourceId: offer._id,
        description: `Created offer ${offer.offerId} for ${organ}`,
        req,
      });
      res.status(201).json(offer);
    } catch (e) {
      next(e);
    }
  },
);

// GET /api/organ-offers — hospital sees offers to/from their hospital.
router.get("/", authorizeRoles(...OFFER_STAFF), async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.user.role !== "super_admin") {
      filter.$or = [
        { sourceHospital: req.user.hospital },
        { offeredToHospital: req.user.hospital },
      ];
    }
    if (req.query.status) filter.status = req.query.status;
    const [data, total] = await Promise.all([
      OrganOffer.find(filter)
        .populate("sourceHospital", "name")
        .populate("offeredToHospital", "name")
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      OrganOffer.countDocuments(filter),
    ]);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (e) {
    next(e);
  }
});

router.get("/:id", authorizeRoles(...OFFER_STAFF), async (req, res, next) => {
  try {
    const o = await OrganOffer.findById(req.params.id)
      .populate("sourceHospital", "name state city")
      .populate("offeredToHospital", "name state city");
    if (!o) return res.status(404).json({ message: "Offer not found" });
    if (
      req.user.role !== "super_admin" &&
      String(o.sourceHospital) !== String(req.user.hospital) &&
      String(o.offeredToHospital) !== String(req.user.hospital)
    )
      return res.status(403).json({ message: "Not authorised" });
    res.json(o);
  } catch (e) {
    next(e);
  }
});

// PUT /api/organ-offers/:id/status — controlled transitions.
router.put(
  "/:id/status",
  authorizeRoles(...OFFER_STAFF),
  verifyHospital,
  async (req, res, next) => {
    try {
      const { status, reason = "" } = req.body;
      const o = await OrganOffer.findById(req.params.id);
      if (!o) return res.status(404).json({ message: "Offer not found" });
      if (
        req.user.role !== "super_admin" &&
        String(o.sourceHospital) !== String(req.user.hospital) &&
        String(o.offeredToHospital) !== String(req.user.hospital)
      )
        return res.status(403).json({ message: "Not authorised" });

      assertOrganOfferTransition(o.status, status);
      const previous = o.status;
      o.status = status;
      if (reason) o.hospitalResponseReason = reason;
      o.statusHistory.push({
        status,
        changedBy: req.user._id,
        reason,
        changedAt: new Date(),
      });
      await o.save();

      auditLog({
        user: req.user,
        action: "organ_offer_status_changed",
        resourceType: "organ_offer",
        resourceId: o._id,
        previousState: { status: previous },
        newState: { status },
        reason,
        req,
      });
      res.json(o);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
