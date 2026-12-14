import multer from "multer";
import path from "path";
import crypto from "crypto";
import fs from "fs";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
} from "../config/constants.js";

// Private storage directory — never served statically by the frontend.
const UPLOAD_DIR = process.env.UPLOAD_DIR || "uploads";

// Ensure the directory exists on boot.
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    // Generate a safe random filename; never use the user-supplied name on disk.
    const random = crypto.randomBytes(16).toString("hex");
    const ext = path.extname(file.originalname).toLowerCase().slice(0, 8);
    cb(null, `${Date.now()}-${random}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) cb(null, true);
  else cb(new Error("Unsupported file type. Allowed: PDF, JPEG, PNG, WEBP."));
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

export default upload;
