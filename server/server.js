import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";
import fs from "fs";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Hospital from "./models/Hospital.js";

import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import hospitalRoutes from "./routes/hospitalRoutes.js";
import hospitalStaffRoutes from "./routes/hospitalStaffRoutes.js";
import donorApplicationRoutes from "./routes/donorApplicationRoutes.js";
import deceasedDonorCaseRoutes from "./routes/deceasedDonorCaseRoutes.js";
import livingDonorCaseRoutes from "./routes/livingDonorCaseRoutes.js";
import donorRoutes from "./routes/donorRoutes.js";
import recipientRoutes from "./routes/recipientRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import consentRoutes from "./routes/consentRoutes.js";
import medicalAssessmentRoutes from "./routes/medicalAssessmentRoutes.js";
import allocationRoutes from "./routes/allocationRoutes.js";
import organOfferRoutes from "./routes/organOfferRoutes.js";
import transplantCaseRoutes from "./routes/transplantCaseRoutes.js";
import followUpRoutes from "./routes/followUpRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import grievanceRoutes from "./routes/grievanceRoutes.js";
import auditLogRoutes from "./routes/auditLogRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";

dotenv.config();
connectDB();

const app = express();

// Security middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting — general API + stricter auth limit.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many auth attempts, please try again later." },
});
app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);

// Static serving of uploaded documents is intentionally NOT enabled here.
// Document downloads go through the authenticated /api/documents/:id/download
// route so access can be authorised and audited.

// PUBLIC — homepage stats (non-sensitive aggregate counts).
app.get("/api/stats", async (req, res, next) => {
  try {
    const [donors, recipients, hospitals, saved] = await Promise.all([
      User.countDocuments({ role: "donor" }),
      User.countDocuments({ role: "recipient" }),
      Hospital.countDocuments({ status: "approved" }),
      // completed transplants
      (await import("./models/TransplantCase.js")).default.countDocuments({
        status: "completed",
      }),
    ]);
    res.json({ donors, recipients, hospitals, saved });
  } catch (e) {
    next(e);
  }
});

app.get("/", (req, res) => res.send("LifeLink API is running..."));

// Route registration
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/hospitals", hospitalRoutes);
app.use("/api/hospital-staff", hospitalStaffRoutes);
app.use("/api/donor-applications", donorApplicationRoutes);
app.use("/api/deceased-donor-cases", deceasedDonorCaseRoutes);
app.use("/api/living-donor-cases", livingDonorCaseRoutes);
app.use("/api/donors", donorRoutes);
app.use("/api/recipients", recipientRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/consents", consentRoutes);
app.use("/api/medical-assessments", medicalAssessmentRoutes);
app.use("/api/allocation", allocationRoutes);
app.use("/api/organ-offers", organOfferRoutes);
app.use("/api/transplant-cases", transplantCaseRoutes);
app.use("/api/follow-ups", followUpRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/grievances", grievanceRoutes);
app.use("/api/audit-logs", auditLogRoutes);
app.use("/api/reports", reportRoutes);

// Centralised error handling
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`),
);
