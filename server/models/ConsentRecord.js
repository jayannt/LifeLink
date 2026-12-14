import mongoose from "mongoose";
import {
  CONSENT_TYPES,
  CONSENT_STATUS,
} from "../config/constants.js";

// ConsentRecord captures one consent event. A software checkbox is NEVER a
// substitute for the legally required consent — this record is the audit
// evidence that the proper process was followed by an authorised person.
const consentRecordSchema = new mongoose.Schema(
  {
    consentId: { type: String, required: true, unique: true, index: true },
    consentType: { type: String, enum: CONSENT_TYPES, required: true },

    // The person whose consent is recorded
    subjectUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    subjectName: { type: String, default: "" },

    // Related case / application (any may be set)
    donorApplication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DonorApplication",
      default: null,
    },
    livingDonorCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LivingDonorCase",
      default: null,
    },
    deceasedDonorCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeceasedDonorCase",
      default: null,
    },
    waitingListEntry: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WaitingListEntry",
      default: null,
    },
    transplantCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TransplantCase",
      default: null,
    },

    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      default: null,
    },

    status: {
      type: String,
      enum: CONSENT_STATUS,
      default: "draft",
      index: true,
    },

    // The professional who recorded the consent (NOT the donor themselves
    // for clinical consent — must be an authorised person)
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    recordedAt: { type: Date, default: Date.now },

    consentTextVersion: { type: String, default: "v1.0" },
    supportingDocument: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      default: null,
    },

    // Withdrawal
    withdrawnBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    withdrawnAt: { type: Date, default: null },
    withdrawalReason: { type: String, default: "" },
  },
  { timestamps: true },
);

const ConsentRecord = mongoose.model(
  "ConsentRecord",
  consentRecordSchema,
);
export default ConsentRecord;
