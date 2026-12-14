import mongoose from "mongoose";
import { BLOOD_GROUPS, ORGANS } from "../config/constants.js";

// RecipientProfile holds the patient's administrative / demographic data.
// Clinical data is kept in MedicalReport / MedicalAssessment documents.
const recipientProfileSchema = new mongoose.Schema(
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

    requiredOrgan: { type: String, enum: ORGANS, required: true },
    diagnosis: { type: String, default: "" },
    medicalHistory: { type: String, default: "" },

    treatingDoctor: { type: String, default: "" },
    emergencyContactName: { type: String, default: "" },
    emergencyContactPhone: { type: String, default: "" },

    preferredHospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },
  },
  { timestamps: true },
);

const RecipientProfile = mongoose.model(
  "RecipientProfile",
  recipientProfileSchema,
);
export default RecipientProfile;
