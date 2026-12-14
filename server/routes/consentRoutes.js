import express from "express";
import ConsentRecord from "../models/ConsentRecord.js";
import {
  protect,
  authorizeRoles,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody, parsePagination, paginatedResponse } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { consentRef } from "../services/referenceService.js";

const router = express.Router();
router.use(protect);

// POST /api/consents — authorised personnel record a consent event.
// Donors/recipients may NOT record clinical consent for themselves; only
// declarations captured at registration (which are stored on the application).
router.post(
  "/",
  authorizeRoles(
    "super_admin",
    "hospital_admin",
    "transplant_coordinator",
    "medical_officer",
  ),
  verifyHospital,
  sanitizeBody(["status", "consentId"]),
  async (req, res, next) => {
    try {
      const consent = await ConsentRecord.create({
        consentId: consentRef(),
        consentType: req.body.consentType,
        subjectUser: req.body.subjectUser || null,
        subjectName: req.body.subjectName || "",
        donorApplication: req.body.donorApplication || null,
        livingDonorCase: req.body.livingDonorCase || null,
        deceasedDonorCase: req.body.deceasedDonorCase || null,
        waitingListEntry: req.body.waitingListEntry || null,
        transplantCase: req.body.transplantCase || null,
        hospital: req.user.hospital,
        status: "recorded",
        recordedBy: req.user._id,
        recordedAt: new Date(),
        consentTextVersion: req.body.consentTextVersion || "v1.0",
        supportingDocument: req.body.supportingDocument || null,
      });
      auditLog({
        user: req.user,
        action: "consent_recorded",
        resourceType: "consent",
        resourceId: consent._id,
        description: `Recorded ${req.body.consentType} consent`,
        req,
      });
      res.status(201).json(consent);
    } catch (e) {
      next(e);
    }
  },
);

// GET /api/consents — filtered list
router.get("/", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.user.role === "donor" || req.user.role === "recipient") {
      filter.subjectUser = req.user._id;
    } else if (req.user.role !== "super_admin") {
      filter.hospital = req.user.hospital;
    }
    if (req.query.consentType) filter.consentType = req.query.consentType;
    if (req.query.transplantCase) filter.transplantCase = req.query.transplantCase;
    const [data, total] = await Promise.all([
      ConsentRecord.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      ConsentRecord.countDocuments(filter),
    ]);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (e) {
    next(e);
  }
});

// PUT /api/consents/:id/withdraw
router.put(
  "/:id/withdraw",
  authorizeRoles(
    "super_admin",
    "hospital_admin",
    "transplant_coordinator",
    "medical_officer",
    "donor",
    "recipient",
  ),
  async (req, res, next) => {
    try {
      const consent = await ConsentRecord.findById(req.params.id);
      if (!consent) return res.status(404).json({ message: "Consent not found" });
      // Subject may withdraw their own consent; authorised staff may withdraw any.
      const isSubject =
        consent.subjectUser &&
        String(consent.subjectUser) === String(req.user._id);
      const isStaff =
        consent.hospital &&
        req.user.hospital &&
        String(consent.hospital) === String(req.user.hospital) &&
        ["super_admin", "hospital_admin", "transplant_coordinator", "medical_officer"].includes(
          req.user.role,
        );
      if (!isSubject && !isStaff)
        return res.status(403).json({ message: "Not authorised" });

      consent.status = "withdrawn";
      consent.withdrawnBy = req.user._id;
      consent.withdrawnAt = new Date();
      consent.withdrawalReason = req.body.reason || "";
      await consent.save();

      auditLog({
        user: req.user,
        action: "consent_withdrawn",
        resourceType: "consent",
        resourceId: consent._id,
        reason: req.body.reason || "",
        req,
      });
      res.json(consent);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
