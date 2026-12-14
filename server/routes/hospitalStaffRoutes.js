import express from "express";
import User from "../models/User.js";
import HospitalStaff from "../models/HospitalStaff.js";
import Hospital from "../models/Hospital.js";
import {
  protect,
  authorizeRoles,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { sanitizeBody } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { sendNotification } from "../services/notificationService.js";

const router = express.Router();
router.use(protect);

// GET /api/hospital-staff — list staff of the caller's hospital.
router.get("/", verifyHospital, async (req, res, next) => {
  try {
    const staff = await HospitalStaff.find({ hospital: req.hospital._id })
      .populate("user", "name email phone role accountStatus")
      .sort({ createdAt: -1 });
    res.json(staff);
  } catch (e) {
    next(e);
  }
});

// POST /api/hospital-staff — hospital_admin creates a staff account.
// The new user is created with a default password and linked to the hospital.
router.post(
  "/",
  authorizeRoles("hospital_admin"),
  verifyHospital,
  sanitizeBody(["accountStatus", "tokenVersion", "emailVerified", "_id"]),
  async (req, res, next) => {
    try {
      const {
        name,
        email,
        phone = "",
        role,
        designation = "",
        department = "",
        employeeId = "",
        medicalRegistrationNumber = "",
        password = "LifeLink@123", // default; staff must change on first login
      } = req.body;

      const allowedRoles = [
        "transplant_coordinator",
        "medical_officer",
        "verification_officer",
        "allocation_officer",
        "laboratory_officer",
        "medical_auditor",
      ];
      if (!allowedRoles.includes(role))
        return res.status(400).json({
          message: `role must be one of: ${allowedRoles.join(", ")}`,
        });

      const existing = await User.findOne({ email });
      if (existing)
        return res
          .status(400)
          .json({ message: "A user with this email already exists" });

      const user = await User.create({
        name,
        email,
        password,
        phone,
        role,
        hospital: req.hospital._id,
        accountStatus: "active",
        emailVerified: true,
        createdBy: req.user._id,
      });

      const staff = await HospitalStaff.create({
        hospital: req.hospital._id,
        user: user._id,
        role,
        designation,
        department,
        employeeId,
        medicalRegistrationNumber,
        addedBy: req.user._id,
      });

      await sendNotification({
        recipient: user._id,
        type: "account_registration",
        title: "Staff account created",
        message: `You have been added as ${role} at ${req.hospital.name}.`,
        createdBy: req.user._id,
      });

      auditLog({
        user: req.user,
        action: "staff_created",
        resourceType: "user",
        resourceId: user._id,
        description: `Created ${role} staff account for ${req.hospital.name}`,
        req,
      });

      res.status(201).json({
        staff,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          defaultPassword: password,
        },
      });
    } catch (e) {
      next(e);
    }
  },
);

// PUT /api/hospital-staff/:id — toggle active / update fields.
router.put(
  "/:id",
  authorizeRoles("hospital_admin"),
  verifyHospital,
  async (req, res, next) => {
    try {
      const staff = await HospitalStaff.findById(req.params.id);
      if (!staff) return res.status(404).json({ message: "Staff record not found" });
      if (String(staff.hospital) !== String(req.hospital._id))
        return res.status(403).json({ message: "Not authorised" });

      const { active, designation, department, employeeId } = req.body;
      if (typeof active === "boolean") staff.active = active;
      if (designation !== undefined) staff.designation = designation;
      if (department !== undefined) staff.department = department;
      if (employeeId !== undefined) staff.employeeId = employeeId;
      await staff.save();

      // Reflect in the linked user account
      if (typeof active === "boolean") {
        await User.findByIdAndUpdate(staff.user, {
          accountStatus: active ? "active" : "suspended",
        });
      }

      auditLog({
        user: req.user,
        action: "staff_updated",
        resourceType: "hospital_staff",
        resourceId: staff._id,
        req,
      });
      res.json(staff);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
