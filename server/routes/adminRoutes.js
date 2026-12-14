import express from "express";
import User from "../models/User.js";
import Hospital from "../models/Hospital.js";
import DonorApplication from "../models/DonorApplication.js";
import WaitingListEntry from "../models/WaitingListEntry.js";
import TransplantCase from "../models/TransplantCase.js";
import Grievance from "../models/Grievance.js";
import OrganOffer from "../models/OrganOffer.js";
import Document from "../models/Document.js";
import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import { sanitizeBody } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { sendNotification } from "../services/notificationService.js";
import { ROLES, ACCOUNT_STATUS } from "../config/constants.js";

const router = express.Router();
router.use(protect, authorizeRoles("super_admin"));

// GET /api/admin/stats — comprehensive dashboard statistics.
router.get("/stats", async (req, res, next) => {
  try {
    const [
      totalUsers,
      donors,
      recipients,
      totalHospitals,
      approvedHospitals,
      pendingHospitals,
      donorApplications,
      pendingDonorVerifications,
      recipientRegistrations,
      activeWaitingList,
      totalTransplantCases,
      completedTransplants,
      pendingTransplantCases,
      pendingGrievances,
      expiredDocuments,
      openOrganOffers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "donor" }),
      User.countDocuments({ role: "recipient" }),
      Hospital.countDocuments(),
      Hospital.countDocuments({ status: "approved" }),
      Hospital.countDocuments({ status: { $in: ["pending", "under_verification", "additional_documents_required"] } }),
      DonorApplication.countDocuments(),
      DonorApplication.countDocuments({ status: { $in: ["verification_pending", "document_required", "under_hospital_review"] } }),
      WaitingListEntry.countDocuments(),
      WaitingListEntry.countDocuments({ status: { $in: ["listed", "transplant_offer_under_review"] } }),
      TransplantCase.countDocuments(),
      TransplantCase.countDocuments({ status: "completed" }),
      TransplantCase.countDocuments({ status: { $nin: ["completed", "cancelled", "rejected"] } }),
      Grievance.countDocuments({ status: { $in: ["submitted", "under_review", "assigned"] } }),
      Document.countDocuments({ status: "expired" }),
      OrganOffer.countDocuments({ status: { $in: ["created", "pending_review", "offered"] } }),
    ]);
    res.json({
      totalUsers,
      donors,
      recipients,
      totalHospitals,
      approvedHospitals,
      pendingHospitals,
      donorApplications,
      pendingDonorVerifications,
      recipientRegistrations,
      activeWaitingList,
      totalTransplantCases,
      completedTransplants,
      pendingTransplantCases,
      pendingGrievances,
      expiredDocuments,
      openOrganOffers,
    });
  } catch (e) {
    next(e);
  }
});

// GET /api/admin/users — paginated, filterable.
router.get("/users", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.status) filter.accountStatus = req.query.status;
    if (req.query.q) {
      filter.$or = [
        { name: new RegExp(req.query.q, "i") },
        { email: new RegExp(req.query.q, "i") },
      ];
    }
    const users = await User.find(filter)
      .select("-password -resetPasswordToken -emailVerifyToken")
      .populate("hospital", "name status")
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (e) {
    next(e);
  }
});

// PUT /api/admin/users/:id/status — suspend / reactivate.
router.put("/users/:id/status", async (req, res, next) => {
  try {
    const { accountStatus, reason = "" } = req.body;
    if (!ACCOUNT_STATUS.includes(accountStatus))
      return res.status(400).json({ message: "Invalid account status" });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role === "super_admin")
      return res.status(400).json({ message: "Cannot modify a super admin" });
    const previous = user.accountStatus;
    user.accountStatus = accountStatus;
    // Bump tokenVersion so existing sessions are invalidated.
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await sendNotification({
      recipient: user._id,
      type: "account_security",
      title: "Account status updated",
      message: `Your account status is now: ${accountStatus}. ${reason}`,
      createdBy: req.user._id,
    });

    auditLog({
      user: req.user,
      action: "user_account_status_changed",
      resourceType: "user",
      resourceId: user._id,
      previousState: { accountStatus: previous },
      newState: { accountStatus },
      reason,
      req,
    });
    res.json({ message: "Account status updated", user });
  } catch (e) {
    next(e);
  }
});

// GET /api/admin/hospitals — alias for admin convenience.
router.get("/hospitals", async (req, res, next) => {
  try {
    const hospitals = await Hospital.find()
      .populate("submittedBy", "name email")
      .populate("verifiedBy", "name")
      .sort({ createdAt: -1 });
    res.json(hospitals);
  } catch (e) {
    next(e);
  }
});

// GET /api/admin/cases — all transplant cases.
router.get("/cases", async (req, res, next) => {
  try {
    const cases = await TransplantCase.find()
      .populate("hospital", "name")
      .populate("recipient", "name")
      .sort({ createdAt: -1 });
    res.json(cases);
  } catch (e) {
    next(e);
  }
});

// GET /api/admin/waiting-list — all waiting-list entries.
router.get("/waiting-list", async (req, res, next) => {
  try {
    const entries = await WaitingListEntry.find()
      .populate("recipient", "name email")
      .populate("hospital", "name")
      .sort({ createdAt: -1 });
    res.json(entries);
  } catch (e) {
    next(e);
  }
});

// GET /api/admin/donor-applications — all donor applications.
router.get("/donor-applications", async (req, res, next) => {
  try {
    const apps = await DonorApplication.find()
      .populate("donor", "name email")
      .populate("hospital", "name")
      .sort({ createdAt: -1 });
    res.json(apps);
  } catch (e) {
    next(e);
  }
});

export default router;
