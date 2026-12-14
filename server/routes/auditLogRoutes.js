import express from "express";
import AuditLog from "../models/AuditLog.js";
import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import { parsePagination, paginatedResponse } from "../middleware/validators.js";

const router = express.Router();
router.use(protect);

// Audit logs are read-only for authorised roles. No create/update/delete
// endpoints exist — entries are produced only by the audit middleware / service.
router.get(
  "/",
  authorizeRoles("super_admin", "platform_auditor", "medical_auditor"),
  async (req, res, next) => {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const filter = {};
      if (req.query.action) filter.action = req.query.action;
      if (req.query.resourceType) filter.resourceType = req.query.resourceType;
      if (req.query.userId) filter.user = req.query.userId;
      if (req.query.from || req.query.to) {
        filter.timestamp = {};
        if (req.query.from) filter.timestamp.$gte = new Date(req.query.from);
        if (req.query.to) filter.timestamp.$lte = new Date(req.query.to);
      }
      const [data, total] = await Promise.all([
        AuditLog.find(filter)
          .skip(skip)
          .limit(limit)
          .sort({ timestamp: -1 }),
        AuditLog.countDocuments(filter),
      ]);
      res.json(paginatedResponse(data, total, page, limit));
    } catch (e) {
      next(e);
    }
  },
);

// Aggregated action counts for the audit dashboard.
router.get(
  "/summary",
  authorizeRoles("super_admin", "platform_auditor"),
  async (req, res, next) => {
    try {
      const agg = await AuditLog.aggregate([
        { $group: { _id: "$action", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ]);
      res.json(agg);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
