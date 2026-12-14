import express from "express";
import Grievance from "../models/Grievance.js";
import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import { sanitizeBody, parsePagination, paginatedResponse } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { sendNotification } from "../services/notificationService.js";
import { grievanceRef } from "../services/referenceService.js";

const router = express.Router();
router.use(protect);

// Any logged-in user can submit a grievance.
router.post(
  "/",
  sanitizeBody(["status", "complaintId"]),
  async (req, res, next) => {
    try {
      const { category, subject, description, againstHospital, againstUser, priority } =
        req.body;
      if (!category || !subject || !description)
        return res
          .status(400)
          .json({ message: "category, subject and description are required" });
      const g = await Grievance.create({
        complaintId: grievanceRef(),
        submittedBy: req.user._id,
        category,
        subject,
        description,
        againstHospital: againstHospital || null,
        againstUser: againstUser || null,
        priority: priority || "medium",
        status: "submitted",
        history: [{ status: "submitted", changedBy: req.user._id }],
      });
      auditLog({
        user: req.user,
        action: "grievance_submitted",
        resourceType: "grievance",
        resourceId: g._id,
        description: `Grievance ${g.complaintId}: ${subject}`,
        req,
      });
      res.status(201).json(g);
    } catch (e) {
      next(e);
    }
  },
);

// User sees their own grievances.
router.get("/mine", async (req, res, next) => {
  try {
    const g = await Grievance.find({ submittedBy: req.user._id }).sort({
      createdAt: -1,
    });
    res.json(g);
  } catch (e) {
    next(e);
  }
});

// Admin / platform_auditor sees all.
router.get(
  "/",
  authorizeRoles("super_admin", "platform_auditor"),
  async (req, res, next) => {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const filter = {};
      if (req.query.status) filter.status = req.query.status;
      if (req.query.category) filter.category = req.query.category;
      const [data, total] = await Promise.all([
        Grievance.find(filter)
          .populate("submittedBy", "name email")
          .populate("againstHospital", "name")
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 }),
        Grievance.countDocuments(filter),
      ]);
      res.json(paginatedResponse(data, total, page, limit));
    } catch (e) {
      next(e);
    }
  },
);

// Update status / assign.
router.put(
  "/:id",
  authorizeRoles("super_admin", "platform_auditor"),
  async (req, res, next) => {
    try {
      const { status, assignedTo, resolution, priority } = req.body;
      const g = await Grievance.findById(req.params.id);
      if (!g) return res.status(404).json({ message: "Grievance not found" });
      const previous = g.status;
      if (status) g.status = status;
      if (assignedTo) g.assignedTo = assignedTo;
      if (resolution) {
        g.resolution = resolution;
        g.resolutionDate = new Date();
      }
      if (priority) g.priority = priority;
      g.history.push({
        status: status || g.status,
        changedBy: req.user._id,
        notes: req.body.notes || "",
        changedAt: new Date(),
      });
      await g.save();

      await sendNotification({
        recipient: g.submittedBy,
        type: "grievance_update",
        title: "Grievance update",
        message: `Your grievance (${g.complaintId}) is now: ${g.status}.`,
        createdBy: req.user._id,
      });

      auditLog({
        user: req.user,
        action: "grievance_updated",
        resourceType: "grievance",
        resourceId: g._id,
        previousState: { status: previous },
        newState: { status: g.status },
        req,
      });
      res.json(g);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
