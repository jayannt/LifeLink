import express from "express";
import Notification from "../models/Notification.js";
import { protect } from "../middleware/authMiddleware.js";
import { parsePagination, paginatedResponse } from "../middleware/validators.js";

const router = express.Router();
router.use(protect);

// GET /api/notifications — current user's notifications.
router.get("/", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { recipient: req.user._id };
    if (req.query.unread === "true") filter.read = false;
    const [data, total] = await Promise.all([
      Notification.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      Notification.countDocuments(filter),
    ]);
    const unread = await Notification.countDocuments({
      recipient: req.user._id,
      read: false,
    });
    res.json({ ...paginatedResponse(data, total, page, limit), unread });
  } catch (e) {
    next(e);
  }
});

// PUT /api/notifications/:id/read
router.put("/:id/read", async (req, res, next) => {
  try {
    const n = await Notification.findById(req.params.id);
    if (!n) return res.status(404).json({ message: "Notification not found" });
    if (String(n.recipient) !== String(req.user._id))
      return res.status(403).json({ message: "Not authorised" });
    n.read = true;
    await n.save();
    res.json(n);
  } catch (e) {
    next(e);
  }
});

// PUT /api/notifications/read-all
router.put("/read-all/read", async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { read: true },
    );
    res.json({ message: "All marked as read" });
  } catch (e) {
    next(e);
  }
});

export default router;
