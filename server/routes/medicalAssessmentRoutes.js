import express from "express";
import MedicalAssessment from "../models/MedicalAssessment.js";
import MedicalReport from "../models/MedicalReport.js";
import {
  protect,
  authorizeRoles,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody, parsePagination, paginatedResponse } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { assessmentRef, reportRef } from "../services/referenceService.js";
import { sendNotification } from "../services/notificationService.js";

const router = express.Router();
router.use(protect);

// ---------------------------------------------------------------------------
// Medical assessments — recorded by medical officers only.
// ---------------------------------------------------------------------------
router.post(
  "/",
  authorizeRoles("medical_officer", "hospital_admin"),
  verifyHospital,
  sanitizeBody(["assessmentId"]),
  async (req, res, next) => {
    try {
      const a = await MedicalAssessment.create({
        assessmentId: assessmentRef(),
        assessmentType: req.body.assessmentType,
        performedBy: req.user._id,
        hospital: req.user.hospital,
        donorApplication: req.body.donorApplication || null,
        livingDonorCase: req.body.livingDonorCase || null,
        deceasedDonorCase: req.body.deceasedDonorCase || null,
        waitingListEntry: req.body.waitingListEntry || null,
        clinicalNotes: req.body.clinicalNotes || "",
        findings: req.body.findings || "",
        recommendation: req.body.recommendation || "",
        suitability: req.body.suitability || "pending",
        decision: req.body.decision || "pending",
        decisionReason: req.body.decisionReason || "",
        assessedAt: new Date(),
      });
      auditLog({
        user: req.user,
        action: "medical_assessment_recorded",
        resourceType: "medical_assessment",
        resourceId: a._id,
        description: `Recorded ${req.body.assessmentType} assessment`,
        req,
      });
      res.status(201).json(a);
    } catch (e) {
      next(e);
    }
  },
);

router.get("/", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.user.role !== "super_admin") filter.hospital = req.user.hospital;
    if (req.user.role === "donor" || req.user.role === "recipient") {
      // Patients can see assessments about their own records (via populated link)
      return res.status(403).json({
        message:
          "Medical assessments are visible to authorised clinical staff only.",
      });
    }
    if (req.query.assessmentType) filter.assessmentType = req.query.assessmentType;
    const [data, total] = await Promise.all([
      MedicalAssessment.find(filter)
        .populate("performedBy", "name role")
        .skip(skip)
        .limit(limit)
        .sort({ assessedAt: -1 }),
      MedicalAssessment.countDocuments(filter),
    ]);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (e) {
    next(e);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const a = await MedicalAssessment.findById(req.params.id).populate(
      "performedBy",
      "name role",
    );
    if (!a) return res.status(404).json({ message: "Assessment not found" });
    if (
      req.user.role !== "super_admin" &&
      String(a.hospital) !== String(req.user.hospital)
    )
      return res.status(403).json({ message: "Not authorised" });
    res.json(a);
  } catch (e) {
    next(e);
  }
});

// ---------------------------------------------------------------------------
// Medical reports — laboratory metadata linked to a Document.
// ---------------------------------------------------------------------------
router.post(
  "/reports",
  authorizeRoles("medical_officer", "laboratory_officer", "hospital_admin"),
  verifyHospital,
  sanitizeBody(["reportId"]),
  async (req, res, next) => {
    try {
      const r = await MedicalReport.create({
        reportId: reportRef(),
        reportType: req.body.reportType,
        title: req.body.title,
        hospital: req.user.hospital,
        uploadedBy: req.user._id,
        document: req.body.document || null,
        donorApplication: req.body.donorApplication || null,
        waitingListEntry: req.body.waitingListEntry || null,
        livingDonorCase: req.body.livingDonorCase || null,
        deceasedDonorCase: req.body.deceasedDonorCase || null,
        resultSummary: req.body.resultSummary || "",
        resultValues: req.body.resultValues || "",
        performedDate: req.body.performedDate || null,
        verified: false,
      });
      auditLog({
        user: req.user,
        action: "medical_report_uploaded",
        resourceType: "medical_report",
        resourceId: r._id,
        description: `Uploaded ${req.body.reportType} report`,
        req,
      });
      res.status(201).json(r);
    } catch (e) {
      next(e);
    }
  },
);

router.get("/reports", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.user.role !== "super_admin") filter.hospital = req.user.hospital;
    const [data, total] = await Promise.all([
      MedicalReport.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      MedicalReport.countDocuments(filter),
    ]);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (e) {
    next(e);
  }
});

export default router;
