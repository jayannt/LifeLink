import mongoose from "mongoose";
import { NOTIFICATION_TYPES } from "../config/constants.js";

// Notification is a central, role-aware notification record. Messages never
// contain sensitive medical details — they are status pointers only.
const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    // Optional deep link for the frontend
    link: { type: String, default: "" },
    read: { type: Boolean, default: false, index: true },
    // Related resource (any)
    relatedResource: {
      kind: { type: String, default: "" },
      id: { type: mongoose.Schema.Types.ObjectId, default: null },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;
