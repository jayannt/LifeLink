import express from "express";
import Request from "../models/Request.js";
import Donation from "../models/Donation.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// RECEIVER — send a request
router.post("/", protect, async (req, res) => {
  try {
    if (req.user.role !== "receiver")
      return res
        .status(403)
        .json({ message: "Only receivers can send requests" });

    const { donationId, message } = req.body;
    const donation = await Donation.findById(donationId);
    if (!donation) return res.status(404).json({ message: "Organ not found" });
    if (donation.status !== "available")
      return res
        .status(400)
        .json({ message: "This organ is no longer available" });

    const existing = await Request.findOne({
      donation: donationId,
      receiver: req.user._id,
    });
    if (existing)
      return res
        .status(400)
        .json({ message: "You already requested this organ" });

    const request = await Request.create({
      donation: donationId,
      receiver: req.user._id,
      donor: donation.donor,
      message,
    });
    res.status(201).json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// RECEIVER — my sent requests
router.get("/mine", protect, async (req, res) => {
  try {
    const requests = await Request.find({ receiver: req.user._id })
      .populate({
        path: "donation",
        populate: { path: "donor", select: "name phone email" },
      })
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DONOR — requests I received
router.get("/received", protect, async (req, res) => {
  try {
    const requests = await Request.find({ donor: req.user._id })
      .populate("receiver", "name email phone city bloodGroup")
      .populate("donation", "organ bloodGroup city hospital status")
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DONOR — accept / reject a request
router.put("/:id", protect, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["accepted", "rejected"].includes(status))
      return res.status(400).json({ message: "Invalid status" });

    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (request.donor.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not allowed" });

    request.status = status;
    await request.save();

    if (status === "accepted") {
      await Donation.findByIdAndUpdate(request.donation, { status: "matched" });
      // auto-reject other pending requests for the same organ
      await Request.updateMany(
        {
          donation: request.donation,
          _id: { $ne: request._id },
          status: "pending",
        },
        { status: "rejected" },
      );
    }
    res.json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
