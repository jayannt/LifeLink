import {
  BLOOD_COMPATIBILITY,
  ORGANS,
} from "../config/constants.js";
import WaitingListEntry from "../models/WaitingListEntry.js";
import AllocationPolicy from "../models/AllocationPolicy.js";
import OrganOffer from "../models/OrganOffer.js";

// ---------------------------------------------------------------------------
// Allocation decision-support engine.
//
// IMPORTANT: This module produces a PROPOSED candidate list ONLY. It never
// makes the final allocation decision. An authorised allocation officer must
// review the proposal and create an OrganOffer manually.
//
// The algorithm is a clearly-labelled simulated allocation policy using
// weighted scoring. It is NOT an official NOTTO allocation.
// ---------------------------------------------------------------------------

// Compute days since a given date (for waiting-time scoring).
const daysSince = (d) => Math.max(1, Math.floor((Date.now() - new Date(d).getTime()) / 86400000));

// Priority weight maps.
const URGENCY_WEIGHT = {
  super_urgent: 100,
  highly_urgent: 75,
  urgent: 50,
  routine: 25,
};

// generateCandidateList — returns a ranked candidate list for an available organ.
//
// Input:
//   { organ, donorBloodGroup, sourceHospitalId, state }
// Output:
//   { candidates: [...], policyVersion, computedAt }
export const generateCandidateList = async ({
  organ,
  donorBloodGroup,
  sourceHospitalId,
  state = null,
}) => {
  // 1. Load the active policy for this organ.
  const policy = await AllocationPolicy.findOne({
    applicableOrgan: organ,
    isActive: true,
    effectiveDate: { $lte: new Date() },
    $or: [{ expiryDate: null }, { expiryDate: { $gte: new Date() } }],
  }).sort({ version: -1 });

  // 2. Identify eligible recipients on the waiting list.
  const eligibleFilter = {
    organ,
    status: { $in: ["listed", "transplant_offer_under_review", "temporarily_inactive"] },
  };

  // Blood-group compatibility: donor group must be acceptable to recipient.
  const compatibleRecipientGroups = Object.entries(BLOOD_COMPATIBILITY)
    .filter(([_recipientGroup, compatibleDonors]) =>
      compatibleDonors.includes(donorBloodGroup),
    )
    .map(([recipientGroup]) => recipientGroup);

  eligibleFilter.bloodGroup = { $in: compatibleRecipientGroups };

  const candidates = await WaitingListEntry.find(eligibleFilter)
    .populate("recipient", "name city state")
    .populate("hospital", "name state city")
    .lean();

  // 3. Score each candidate using the policy weights.
  const weights = policy?.priorityCriteria || {
    medicalUrgencyWeight: 40,
    waitingTimeWeight: 30,
    geographicProximityWeight: 20,
    paediatricPriorityWeight: 10,
  };

  const scored = candidates.map((c) => {
    const urgencyScore = URGENCY_WEIGHT[c.medicalPriority] || 25;
    const waitingScore = Math.min(100, daysSince(c.registeredAt) / 2); // ~200 days cap
    const sameHospital =
      String(c.hospital?._id) === String(sourceHospitalId);
    const geoScore = sameHospital ? 100 : c.hospital?.state === state ? 60 : 30;
    // Paediatric proxy: priority boost if registration notes mention paediatric
    const paedsScore = /paediatric|child/i.test(c.clinicalNotes || "") ? 100 : 30;

    const total =
      (urgencyScore * weights.medicalUrgencyWeight) / 100 +
      (waitingScore * weights.waitingTimeWeight) / 100 +
      (geoScore * weights.geographicProximityWeight) / 100 +
      (paedsScore * weights.paediatricPriorityWeight) / 100;

    return {
      waitingListEntry: c._id,
      recipient: c.recipient?._id,
      recipientName: c.recipient?.name,
      hospital: c.hospital?._id,
      hospitalName: c.hospital?.name,
      bloodGroup: c.bloodGroup,
      medicalPriority: c.medicalPriority,
      waitingDays: daysSince(c.registeredAt),
      scores: {
        urgency: urgencyScore,
        waiting: waitingScore,
        geographic: geoScore,
        paediatric: paedsScore,
      },
      totalScore: Math.round(total * 100) / 100,
      bloodGroupCompatible: true,
    };
  });

  // 4. Sort descending by total score.
  scored.sort((a, b) => b.totalScore - a.totalScore);

  // 5. Assign candidate rank.
  scored.forEach((c, i) => (c.candidateRank = i + 1));

  return {
    organ,
    donorBloodGroup,
    policyVersion: policy ? `v${policy.version}` : "default-simulated-v1",
    policyName: policy?.policyName || "Simulated Default Policy (Academic)",
    computedAt: new Date(),
    candidateCount: scored.length,
    candidates: scored.slice(0, 20), // top 20 for review
    disclaimer:
      "This is an academic simulated allocation proposal for decision support only. It is not an official NOTTO/SOTTO/ROTTO allocation. Final allocation is decided by the authorised allocation authority.",
  };
};

// createOrganOfferFromProposal — wraps the proposal into an OrganOffer record
// (still in "created" status — an officer must review and send it).
export const createOrganOfferFromProposal = async ({
  organ,
  donorBloodGroup,
  sourceHospitalId,
  offeredToHospitalId,
  proposal,
  deceasedDonorCaseId = null,
  livingDonorCaseId = null,
  createdBy,
}) => {
  const top = proposal.candidates[0];
  if (!top)
    throw Object.assign(new Error("No eligible candidates for this organ"), {
      status: 400,
    });

  const offerId = `OFF-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 7)
    .toUpperCase()}`;

  const offer = await OrganOffer.create({
    offerId,
    deceasedDonorCase: deceasedDonorCaseId,
    livingDonorCase: livingDonorCaseId,
    organ,
    donorBloodGroup,
    sourceHospital: sourceHospitalId,
    offeredToHospital: top.hospital || offeredToHospitalId,
    allocationProposal: {
      candidateRank: top.candidateRank,
      priorityScore: top.totalScore,
      proposedRecipient: top.recipient,
      waitingListEntry: top.waitingListEntry,
      policyVersion: proposal.policyVersion,
      computedAt: proposal.computedAt,
    },
    status: "created",
    expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000), // 4 hours
    createdBy,
  });

  return offer;
};

export default generateCandidateList;
