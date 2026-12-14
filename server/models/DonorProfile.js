import mongoose from "mongoose";
import { BLOOD_GROUPS } from "../config/constants.js";

// DonorProfile keeps personal + demographic donor information separate from the
// account document. Clinical data lives in MedicalAssessment / MedicalReport.
const donorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    fullName: { type: String, required: true, trim: true },
    dateOfBirth: { type: Date, required: true },
    gender: {
      type: String,
      enum: ["male", "female", "other", "undisclosed"],
      default: "undisclosed",
    },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    address: { type: String, default: "" },
    state: { type: String, default: "" },
    city: { type: String, default: "" },
    pincode: { type: String, default: "" },
    emergencyContactName: { type: String, default: "" },
    emergencyContactPhone: { type: String, default: "" },
    emergencyContactRelation: { type: String, default: "" },

    preferredHospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      default: null,
    },
  },
  { timestamps: true },
);

const DonorProfile = mongoose.model("DonorProfile", donorProfileSchema);
export default DonorProfile;
