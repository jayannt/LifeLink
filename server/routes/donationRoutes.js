import express from "express";
import Donation from "../models/Donation.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// PUBLIC — browse/search organs: /api/donations?organ=&bloodGroup=&city=&status=
router.get("/", async (req, res) => {
  try {
    const { organ, bloodGroup, city, status } = req.query;
    const filter = {};
    if (organ) filter.organ = organ;
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (city) filter.city = { $regex: city, $options: "i" };
    if (status) filter.status = status;

    const donations = await Donation.find(filter)
      .populate("donor", "name phone email")
      .sort({ createdAt: -1 });
    res.json(donations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DONOR — my donations
router.get("/mine", protect, async (req, res) => {
  try {
    const donations = await Donation.find({ donor: req.user._id }).sort({
      createdAt: -1,
    });
    res.json(donations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUBLIC — single donation detail (includes donor contact)
router.get("/:id", async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id).populate(
      "donor",
      "name phone email city bloodGroup",
    );
    if (!donation)
      return res.status(404).json({ message: "Donation not found" });
    res.json(donation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DONOR — create donation
router.post("/", protect, async (req, res) => {
  try {
    if (req.user.role !== "donor")
      return res.status(403).json({ message: "Only donors can add donations" });
    const { organ, bloodGroup, city, hospital, note } = req.body;
    if (!organ || !bloodGroup || !city || !hospital)
      return res
        .status(400)
        .json({
          message: "Organ, blood group, city and hospital are required",
        });

    const donation = await Donation.create({
      donor: req.user._id,
      organ,
      bloodGroup,
      city,
      hospital,
      note,
    });
    res.status(201).json(donation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DONOR (owner) or ADMIN — update
router.put("/:id", protect, async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation)
      return res.status(404).json({ message: "Donation not found" });
    if (
      donation.donor.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    )
      return res.status(403).json({ message: "Not allowed" });

    const { organ, bloodGroup, city, hospital, note, status } = req.body;
    if (organ) donation.organ = organ;
    if (bloodGroup) donation.bloodGroup = bloodGroup;
    if (city) donation.city = city;
    if (hospital) donation.hospital = hospital;
    if (note !== undefined) donation.note = note;
    if (status) donation.status = status;

    res.json(await donation.save());
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DONOR (owner) or ADMIN — delete
router.delete("/:id", protect, async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation)
      return res.status(404).json({ message: "Donation not found" });
    if (
      donation.donor.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    )
      return res.status(403).json({ message: "Not allowed" });

    await donation.deleteOne();
    res.json({ message: "Donation removed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
