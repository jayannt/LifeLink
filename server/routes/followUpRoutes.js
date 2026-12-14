import express from "express";
import FollowUpRecord from "../models/FollowUpRecord.js";
import {
  protect,
  authorizeRoles,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody, parsePagination, paginatedResponse } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { followUpRef } from "../services/referenceService.js";

const router = express.Router();
router.use(protect);

router.post(
  "/",
  authorizeRoles("medical_officer", "hospital_admin"),
  verifyHospital,
  sanitizeBody(["followUpId"]),
  async (req, res, next) => {
    try {
      const f = await FollowUpRecord.create({
        followUpId: followUpRef(),
        transplantCase: req.body.transplantCase,
        hospital: req.user.hospital,
        recordedBy: req.user._id,
        followUpType: req.body.followUpType,
        followUpDate: req.body.followUpDate || new Date(),
        nextFollowUpDate: req.body.nextFollowUpDate || null,
        clinicalStatus: req.body.clinicalStatus || "stable",
        graftFunction: req.body.graftFunction || "good",
        notes: req.body.notes || "",
        medications: req.body.medications || "",
        investigationSummary: req.body.investigationSummary || "",
      });
      auditLog({
        user: req.user,
        action: "follow_up_recorded",
        resourceType: "follow_up",
        resourceId: f._id,
        req,
      });
      res.status(201).json(f);
    } catch (e) {
      next(e);
    }
  },
);

router.get(
  "/",
  authorizeRoles(
    "super_admin",
    "hospital_admin",
    "medical_officer",
    "transplant_coordinator",
    "medical_auditor",
  ),
  async (req, res, next) => {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const filter = {};
      if (req.user.role !== "super_admin") filter.hospital = req.user.hospital;
      if (req.query.transplantCase) filter.transplantCase = req.query.transplantCase;
      const [data, total] = await Promise.all([
        FollowUpRecord.find(filter)
          .populate("transplantCase", "caseId organ")
          .skip(skip)
          .limit(limit)
          .sort({ followUpDate: -1 }),
        FollowUpRecord.countDocuments(filter),
      ]);
      res.json(paginatedResponse(data, total, page, limit));
    } catch (e) {
      next(e);
    }
  },
);

export default router;
