import express from "express";
import DonorProfile from "../models/DonorProfile.js";
import RecipientProfile from "../models/RecipientProfile.js";
import User from "../models/User.js";
import Hospital from "../models/Hospital.js";
import {
  protect,
  authorizeRoles,
  verifyAccount,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";

const router = express.Router();
router.use(protect);

// ---------------------------------------------------------------------------
// Donor profile
// ---------------------------------------------------------------------------
router.get("/profile", authorizeRoles("donor"), async (req, res, next) => {
  try {
    const profile = await DonorProfile.findOne({ user: req.user._id }).populate(
      "preferredHospital",
      "name state city status",
    );
    if (!profile)
      return res.status(404).json({ message: "Profile not found" });
    res.json(profile);
  } catch (e) {
    next(e);
  }
});

router.put(
  "/profile",
  authorizeRoles("donor"),
  verifyAccount,
  sanitizeBody(["user"]),
  async (req, res, next) => {
    try {
      const profile = await DonorProfile.findOneAndUpdate(
        { user: req.user._id },
        { $set: { ...req.body, user: req.user._id } },
        { new: true, upsert: true, runValidators: true },
      );
      auditLog({
        user: req.user,
        action: "donor_profile_updated",
        resourceType: "donor_profile",
        resourceId: profile._id,
        req,
      });
      res.json(profile);
    } catch (e) {
      next(e);
    }
  },
);

// ---------------------------------------------------------------------------
// Recipient profile
// ---------------------------------------------------------------------------
router.get("/profile", authorizeRoles("recipient"), async (req, res, next) => {
  try {
    const profile = await RecipientProfile.findOne({
      user: req.user._id,
    }).populate("preferredHospital", "name state city status");
    if (!profile)
      return res.status(404).json({ message: "Profile not found" });
    res.json(profile);
  } catch (e) {
    next(e);
  }
});

router.put(
  "/profile",
  authorizeRoles("recipient"),
  verifyAccount,
  sanitizeBody(["user"]),
  async (req, res, next) => {
    try {
      if (req.body.preferredHospital) {
        const h = await Hospital.findById(req.body.preferredHospital);
        if (!h || h.status !== "approved")
          return res
            .status(400)
            .json({ message: "Preferred hospital must be an approved hospital" });
      }
      const profile = await RecipientProfile.findOneAndUpdate(
        { user: req.user._id },
        { $set: { ...req.body, user: req.user._id } },
        { new: true, upsert: true, runValidators: true },
      );
      auditLog({
        user: req.user,
        action: "recipient_profile_updated",
        resourceType: "recipient_profile",
        resourceId: profile._id,
        req,
      });
      res.json(profile);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
