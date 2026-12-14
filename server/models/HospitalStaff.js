import mongoose from "mongoose";
import { ROLES } from "../config/constants.js";

// HospitalStaff links a User (with a hospital role) to a Hospital and records
// who created the staff account. A hospital administrator manages this list.
const hospitalStaffSchema = new mongoose.Schema(
  {
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    role: {
      type: String,
      enum: [
        "hospital_admin",
        "transplant_coordinator",
        "medical_officer",
        "verification_officer",
        "allocation_officer",
        "laboratory_officer",
        "medical_auditor",
      ],
      required: true,
    },
    designation: { type: String, default: "" },
    department: { type: String, default: "" },
    employeeId: { type: String, default: "" },
    medicalRegistrationNumber: { type: String, default: "" },
    active: { type: Boolean, default: true },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

hospitalStaffSchema.index({ hospital: 1, role: 1 });

const HospitalStaff = mongoose.model("HospitalStaff", hospitalStaffSchema);
export default HospitalStaff;
