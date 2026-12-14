import express from "express";
import AllocationPolicy from "../models/AllocationPolicy.js";
import DeceasedDonorCase from "../models/DeceasedDonorCase.js";
import LivingDonorCase from "../models/LivingDonorCase.js";
import Hospital from "../models/Hospital.js";
import {
  protect,
  authorizeRoles,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import {
  generateCandidateList,
  createOrganOfferFromProposal,
} from "../services/allocationService.js";

const router = express.Router();
router.use(protect);

// GET /api/allocation/policies — list active policies (admin/hospital staff)
router.get(
  "/policies",
  authorizeRoles(
    "super_admin",
    "hospital_admin",
    "allocation_officer",
    "medical_auditor",
  ),
  async (req, res, next) => {
    try {
      const policies = await AllocationPolicy.find()
        .sort({ effectiveDate: -1 })
        .populate("approvedBy", "name");
      res.json(policies);
    } catch (e) {
      next(e);
    }
  },
);

// POST /api/allocation/policies — super_admin creates / updates a policy.
router.post(
  "/policies",
  authorizeRoles("super_admin"),
  sanitizeBody(["version"]),
  async (req, res, next) => {
    try {
      const existing = await AllocationPolicy.findOne({
        applicableOrgan: req.body.applicableOrgan,
        isActive: true,
      }).sort({ version: -1 });
      const version = (existing?.version || 0) + 1;
      const policy = await AllocationPolicy.create({
        ...req.body,
        version,
        isActive: true,
        approvedBy: req.user._id,
      });
      // Deactivate older versions
      if (existing)
        await AllocationPolicy.updateMany(
          { applicableOrgan: req.body.applicableOrgan, _id: { $ne: policy._id } },
          { isActive: false },
        );
      auditLog({
        user: req.user,
        action: "allocation_policy_created",
        resourceType: "allocation_policy",
        resourceId: policy._id,
        description: `Created policy ${policy.policyName} v${version}`,
        req,
      });
      res.status(201).json(policy);
    } catch (e) {
      next(e);
    }
  },
);

// POST /api/allocation/propose — run the decision-support engine for a donor
// case's organ. Returns a ranked candidate list (NO allocation is made).
router.post(
  "/propose",
  authorizeRoles("super_admin", "allocation_officer", "hospital_admin"),
  verifyHospital,
  async (req, res, next) => {
    try {
      const {
        organ,
        donorBloodGroup,
        deceasedDonorCaseId,
        livingDonorCaseId,
      } = req.body;
      if (!organ || !donorBloodGroup)
        return res
          .status(400)
          .json({ message: "organ and donorBloodGroup are required" });

      const hospital = await Hospital.findById(req.user.hospital);
      const proposal = await generateCandidateList({
        organ,
        donorBloodGroup,
        sourceHospitalId: req.user.hospital,
        state: hospital?.state,
      });

      auditLog({
        user: req.user,
        action: "allocation_proposal_generated",
        resourceType: "allocation_proposal",
        resourceId: deceasedDonorCaseId || livingDonorCaseId || "",
        description: `Generated proposal for ${organ} (${proposal.candidateCount} candidates)`,
        newState: { policyVersion: proposal.policyVersion },
        req,
      });

      res.json(proposal);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
