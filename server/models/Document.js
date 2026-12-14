import mongoose from "mongoose";
import {
  DOCUMENT_STATUS,
  DOCUMENT_CATEGORIES,
  ALLOWED_MIME_TYPES,
} from "../config/constants.js";

// Document stores metadata about an uploaded file. The file itself is kept in
// a private storage folder (uploads/) that is never served statically by the
// frontend. Downloads are gated by an authenticated, authorised route.
const documentSchema = new mongoose.Schema(
  {
    documentId: { type: String, required: true, unique: true, index: true },
    category: { type: String, enum: DOCUMENT_CATEGORIES, required: true },
    title: { type: String, required: true, trim: true },

    // Ownership
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      default: null,
    },

    // Polymorphic subject
    donorApplication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DonorApplication",
      default: null,
    },
    recipientProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RecipientProfile",
      default: null,
    },
    transplantCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TransplantCase",
      default: null,
    },
    consentRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ConsentRecord",
      default: null,
    },
    hospitalRegistration: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      default: null,
    },

    // File storage (generated safe filename, never user-supplied)
    storedFilename: { type: String, required: true },
    originalFilename: { type: String, required: true },
    mimeType: { type: String, enum: ALLOWED_MIME_TYPES, required: true },
    sizeBytes: { type: Number, required: true },

    // Verification
    status: {
      type: String,
      enum: DOCUMENT_STATUS,
      default: "uploaded",
      index: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    verifiedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: "" },
    expiryDate: { type: Date, default: null },

    // Version history (re-uploads append a new version)
    versions: [
      {
        storedFilename: String,
        originalFilename: String,
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        uploadedAt: { type: Date, default: Date.now },
        sizeBytes: Number,
        mimeType: String,
      },
    ],
  },
  { timestamps: true },
);

const Document = mongoose.model("Document", documentSchema);
export default Document;
