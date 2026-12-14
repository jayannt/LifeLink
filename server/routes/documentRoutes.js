import express from "express";
import path from "path";
import fs from "fs";
import Document from "../models/Document.js";
import {
  protect,
  authorizeRoles,
  verifyHospital,
} from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import { sanitizeBody, parsePagination, paginatedResponse } from "../middleware/validators.js";
import auditLog from "../middleware/auditMiddleware.js";
import { sendNotification } from "../services/notificationService.js";
import { documentRef } from "../services/referenceService.js";
import { ALLOWED_MIME_TYPES } from "../config/constants.js";

const router = express.Router();
router.use(protect);

// POST /api/documents/upload — multipart upload.
// Fields: file, category, title, donorApplication?/recipientProfile?/transplantCase?/consentRecord?/hospitalRegistration?
router.post(
  "/upload",
  upload.single("file"),
  async (req, res, next) => {
    try {
      if (!req.file)
        return res.status(400).json({ message: "No file uploaded" });
      const { category, title } = req.body;
      if (!category || !title)
        return res
          .status(400)
          .json({ message: "category and title are required" });

      const doc = await Document.create({
        documentId: documentRef(),
        category,
        title,
        uploadedBy: req.user._id,
        hospital: req.user.hospital || req.body.hospital || null,
        donorApplication: req.body.donorApplication || null,
        recipientProfile: req.body.recipientProfile || null,
        transplantCase: req.body.transplantCase || null,
        consentRecord: req.body.consentRecord || null,
        hospitalRegistration: req.body.hospitalRegistration || null,
        storedFilename: req.file.filename,
        originalFilename: req.file.originalname,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        versions: [
          {
            storedFilename: req.file.filename,
            originalFilename: req.file.originalname,
            uploadedBy: req.user._id,
            sizeBytes: req.file.size,
            mimeType: req.file.mimetype,
          },
        ],
      });

      auditLog({
        user: req.user,
        action: "document_uploaded",
        resourceType: "document",
        resourceId: doc._id,
        description: `Uploaded ${title} (${category})`,
        req,
      });
      res.status(201).json(doc);
    } catch (e) {
      next(e);
    }
  },
);

// GET /api/documents — filter by resource or ownership.
router.get("/", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    // Visibility rules:
    //  - donor/recipient: only their own uploads
    //  - hospital staff: uploads linked to their hospital or their resources
    //  - admin: all
    if (req.user.role === "donor" || req.user.role === "recipient") {
      filter.uploadedBy = req.user._id;
    } else if (req.user.role !== "super_admin") {
      filter.hospital = req.user.hospital;
    }

    if (req.query.category) filter.category = req.query.category;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.donorApplication) filter.donorApplication = req.query.donorApplication;
    if (req.query.transplantCase) filter.transplantCase = req.query.transplantCase;

    const [data, total] = await Promise.all([
      Document.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      Document.countDocuments(filter),
    ]);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (e) {
    next(e);
  }
});

// GET /api/documents/:id — metadata only (not the file).
router.get("/:id", async (req, res, next) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Document not found" });
    // Visibility
    const isOwner = String(doc.uploadedBy) === String(req.user._id);
    const isHospital =
      doc.hospital && req.user.hospital && String(doc.hospital) === String(req.user.hospital);
    const isAdmin = req.user.role === "super_admin";
    if (!isOwner && !isHospital && !isAdmin)
      return res.status(403).json({ message: "Not authorised" });
    res.json(doc);
  } catch (e) {
    next(e);
  }
});

// GET /api/documents/:id/download — streams the file (gated by ownership).
router.get("/:id/download", async (req, res, next) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Document not found" });
    const isOwner = String(doc.uploadedBy) === String(req.user._id);
    const isHospital =
      doc.hospital && req.user.hospital && String(doc.hospital) === String(req.user.hospital);
    const isAdmin = req.user.role === "super_admin";
    if (!isOwner && !isHospital && !isAdmin)
      return res.status(403).json({ message: "Not authorised to download" });

    const UPLOAD_DIR = process.env.UPLOAD_DIR || "uploads";
    const fp = path.resolve(UPLOAD_DIR, doc.storedFilename);
    if (!fs.existsSync(fp))
      return res.status(404).json({ message: "File missing on disk" });

    auditLog({
      user: req.user,
      action: "document_downloaded",
      resourceType: "document",
      resourceId: doc._id,
      description: `Downloaded ${doc.title}`,
      req,
    });

    res.setHeader("Content-Type", doc.mimeType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${encodeURIComponent(doc.originalFilename)}"`,
    );
    fs.createReadStream(fp).pipe(res);
  } catch (e) {
    next(e);
  }
});

// PUT /api/documents/:id/verify — verification officer / admin.
router.put(
  "/:id/verify",
  authorizeRoles(
    "super_admin",
    "verification_officer",
    "hospital_admin",
    "medical_officer",
  ),
  async (req, res, next) => {
    try {
      const { status, reason = "" } = req.body;
      const doc = await Document.findById(req.params.id);
      if (!doc) return res.status(404).json({ message: "Document not found" });
      const previous = doc.status;
      doc.status = status;
      if (status === "verified") {
        doc.verifiedBy = req.user._id;
        doc.verifiedAt = new Date();
      } else if (status === "rejected") {
        doc.rejectionReason = reason;
      }
      await doc.save();

      await sendNotification({
        recipient: doc.uploadedBy,
        type:
          status === "verified" ? "document_approval" : "document_rejection",
        title: "Document verification update",
        message: `Your document "${doc.title}" is now: ${status}.`,
        createdBy: req.user._id,
      });

      auditLog({
        user: req.user,
        action: "document_verified",
        resourceType: "document",
        resourceId: doc._id,
        previousState: { status: previous },
        newState: { status },
        reason,
        req,
      });
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
