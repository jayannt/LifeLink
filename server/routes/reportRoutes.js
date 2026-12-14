import express from "express";
import User from "../models/User.js";
import Hospital from "../models/Hospital.js";
import DonorApplication from "../models/DonorApplication.js";
import WaitingListEntry from "../models/WaitingListEntry.js";
import TransplantCase from "../models/TransplantCase.js";
import Grievance from "../models/Grievance.js";
import OrganOffer from "../models/OrganOffer.js";
import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect, authorizeRoles("super_admin", "platform_auditor", "hospital_admin"));

// Helper: scope to caller's hospital for hospital_admin.
const scopeFilter = (req, base = {}) =>
  req.user.role === "hospital_admin"
    ? { ...base, hospital: req.user.hospital }
    : base;

// GET /api/reports/overview
router.get("/overview", async (req, res, next) => {
  try {
    const f = scopeFilter(req);
    const [donors, recipients, hospitals, donorApps, waiting, cases, completed] =
      await Promise.all([
        User.countDocuments({ role: "donor" }),
        User.countDocuments({ role: "recipient" }),
        Hospital.countDocuments(req.user.role === "hospital_admin" ? { _id: req.user.hospital } : {}),
        DonorApplication.countDocuments(f),
        WaitingListEntry.countDocuments(f),
        TransplantCase.countDocuments(f),
        TransplantCase.countDocuments({ ...f, status: "completed" }),
      ]);
    res.json({ donors, recipients, hospitals, donorApps, waiting, cases, completed });
  } catch (e) {
    next(e);
  }
});

// GET /api/reports/organ-distribution — waiting list by organ.
router.get("/organ-distribution", async (req, res, next) => {
  try {
    const agg = await WaitingListEntry.aggregate([
      { $match: scopeFilter(req) },
      { $group: { _id: "$organ", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    res.json(agg);
  } catch (e) {
    next(e);
  }
});

// GET /api/reports/case-status — transplant case status distribution.
router.get("/case-status", async (req, res, next) => {
  try {
    const agg = await TransplantCase.aggregate([
      { $match: scopeFilter(req) },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    res.json(agg);
  } catch (e) {
    next(e);
  }
});

// GET /api/reports/monthly — registration trend (last 12 months).
router.get("/monthly", async (req, res, next) => {
  try {
    const since = new Date();
    since.setMonth(since.getMonth() - 12);
    const match = { createdAt: { $gte: since } };
    if (req.user.role === "hospital_admin") {
      // User registrations don't carry hospital; show donor apps instead.
    }
    const [donorApps, waiting, cases] = await Promise.all([
      DonorApplication.aggregate([
        { $match: { ...match, ...(req.user.role === "hospital_admin" ? { hospital: req.user.hospital } : {}) } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
      ]),
      WaitingListEntry.aggregate([
        { $match: { ...match, ...scopeFilter(req) } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
      ]),
      TransplantCase.aggregate([
        { $match: { ...match, ...scopeFilter(req) } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);
    res.json({ donorApps, waiting, cases });
  } catch (e) {
    next(e);
  }
});

// GET /api/reports/hospital-performance (admin only)
router.get(
  "/hospital-performance",
  authorizeRoles("super_admin"),
  async (req, res, next) => {
    try {
      const agg = await TransplantCase.aggregate([
        { $group: { _id: "$hospital", total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } } } },
        { $lookup: { from: "hospitals", localField: "_id", foreignField: "_id", as: "hospital" } },
        { $unwind: "$hospital" },
        { $project: { name: "$hospital.name", total: 1, completed: 1 } },
        { $sort: { total: -1 } },
      ]);
      res.json(agg);
    } catch (e) {
      next(e);
    }
  },
);

// GET /api/reports/export — simple CSV of waiting list (admin).
router.get(
  "/export/waiting-list",
  authorizeRoles("super_admin", "hospital_admin"),
  async (req, res, next) => {
    try {
      const filter = scopeFilter(req);
      const rows = await WaitingListEntry.find(filter)
        .populate("recipient", "name email")
        .populate("hospital", "name")
        .sort({ createdAt: -1 });
      const header = [
        "registrationNumber",
        "recipient",
        "email",
        "hospital",
        "organ",
        "bloodGroup",
        "medicalPriority",
        "status",
        "registeredAt",
      ];
      const csv = [
        header.join(","),
        ...rows.map((r) =>
          [
            r.registrationNumber,
            `"${r.recipient?.name || ""}"`,
            r.recipient?.email || "",
            `"${r.hospital?.name || ""}"`,
            r.organ,
            r.bloodGroup,
            r.medicalPriority,
            r.status,
            new Date(r.registeredAt).toISOString(),
          ].join(","),
        ),
      ].join("\n");
      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        "attachment; filename=waiting-list.csv",
      );
      res.send(csv);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
