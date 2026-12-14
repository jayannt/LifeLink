// Centralised constants for the LifeLink frontend. Mirrors the backend enums.

export const ORGANS = [
  "Kidney",
  "Liver",
  "Heart",
  "Lungs",
  "Cornea",
  "Pancreas",
  "Bone Marrow",
  "Small Intestine",
  "Heart-Lung",
];

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Document category catalogue — mirrors the backend DOCUMENT_CATEGORIES enum
// and is used by the FileUpload component to populate its category dropdown.
export const DOCUMENT_CATEGORIES = [
  "identity_proof",
  "address_proof",
  "hospital_registration",
  "transplant_authorisation",
  "medical_report",
  "laboratory_report",
  "consent_document",
  "relationship_proof",
  "brain_death_certification",
  "other_statutory_form",
];

// Grievance categories — mirrors the backend GRIEVANCE_CATEGORIES enum.
export const GRIEVANCE_CATEGORIES = [
  "general",
  "hospital_related",
  "verification_related",
  "privacy",
  "suspicious_activity",
  "misconduct",
  "technical_support",
];

export const ORGAN_STYLES = {
  Kidney: { emoji: "🫘", color: "from-rose-400 to-red-500" },
  Liver: { emoji: "🫀", color: "from-amber-400 to-orange-500" },
  Heart: { emoji: "❤️", color: "from-red-400 to-rose-600" },
  Lungs: { emoji: "🫁", color: "from-sky-400 to-blue-500" },
  Cornea: { emoji: "👁️", color: "from-cyan-400 to-teal-500" },
  Pancreas: { emoji: "🧬", color: "from-lime-400 to-green-500" },
  "Bone Marrow": { emoji: "🦴", color: "from-violet-400 to-purple-500" },
  "Small Intestine": { emoji: "🧠", color: "from-pink-400 to-rose-500" },
  "Heart-Lung": { emoji: "🫀", color: "from-indigo-400 to-blue-600" },
};

// Role metadata for badges and labels.
export const ROLE_LABELS = {
  super_admin: "Super Admin",
  hospital_admin: "Hospital Admin",
  transplant_coordinator: "Transplant Coordinator",
  medical_officer: "Medical Officer",
  verification_officer: "Verification Officer",
  allocation_officer: "Allocation Officer",
  laboratory_officer: "Laboratory Officer",
  medical_auditor: "Medical Auditor",
  platform_auditor: "Platform Auditor",
  donor: "Donor",
  recipient: "Recipient",
};

export const ROLE_STYLES = {
  super_admin: "bg-purple-100 text-purple-700",
  hospital_admin: "bg-indigo-100 text-indigo-700",
  transplant_coordinator: "bg-teal-100 text-teal-700",
  medical_officer: "bg-emerald-100 text-emerald-700",
  verification_officer: "bg-amber-100 text-amber-700",
  allocation_officer: "bg-sky-100 text-sky-700",
  laboratory_officer: "bg-cyan-100 text-cyan-700",
  medical_auditor: "bg-rose-100 text-rose-700",
  platform_auditor: "bg-slate-200 text-slate-700",
  donor: "bg-emerald-100 text-emerald-700",
  recipient: "bg-sky-100 text-sky-700",
};

// Generic status badge colour map (handles most enums).
export const STATUS_BADGE = {
  // generic
  active: "bg-emerald-100 text-emerald-700",
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-rose-100 text-rose-700",
  suspended: "bg-rose-100 text-rose-700",
  expired: "bg-slate-200 text-slate-600",
  // hospital
  under_verification: "bg-amber-100 text-amber-700",
  additional_documents_required: "bg-orange-100 text-orange-700",
  renewal_pending: "bg-amber-100 text-amber-700",
  // donor app
  draft: "bg-slate-200 text-slate-600",
  submitted: "bg-sky-100 text-sky-700",
  email_pending: "bg-amber-100 text-amber-700",
  verification_pending: "bg-amber-100 text-amber-700",
  document_required: "bg-orange-100 text-orange-700",
  under_hospital_review: "bg-indigo-100 text-indigo-700",
  medical_assessment_pending: "bg-violet-100 text-violet-700",
  awaiting_legal_authorisation: "bg-fuchsia-100 text-fuchsia-700",
  approved_for_next_stage: "bg-emerald-100 text-emerald-700",
  withdrawn: "bg-slate-200 text-slate-600",
  closed: "bg-slate-200 text-slate-600",
  // waiting list
  application_submitted: "bg-sky-100 text-sky-700",
  medical_review: "bg-violet-100 text-violet-700",
  awaiting_reports: "bg-amber-100 text-amber-700",
  eligible_for_listing: "bg-teal-100 text-teal-700",
  listed: "bg-emerald-100 text-emerald-700",
  temporarily_inactive: "bg-amber-100 text-amber-700",
  temporarily_ineligible: "bg-rose-100 text-rose-700",
  transplant_offer_under_review: "bg-fuchsia-100 text-fuchsia-700",
  transplanted: "bg-emerald-600 text-white",
  removed_from_list: "bg-slate-200 text-slate-600",
  // transplant case
  initiated: "bg-sky-100 text-sky-700",
  under_verification: "bg-amber-100 text-amber-700",
  under_medical_review: "bg-violet-100 text-violet-700",
  awaiting_authorisation: "bg-fuchsia-100 text-fuchsia-700",
  allocation_pending: "bg-indigo-100 text-indigo-700",
  offer_sent: "bg-cyan-100 text-cyan-700",
  offer_accepted: "bg-teal-100 text-teal-700",
  logistics_in_progress: "bg-blue-100 text-blue-700",
  scheduled: "bg-emerald-100 text-emerald-700",
  completed: "bg-emerald-600 text-white",
  cancelled: "bg-rose-100 text-rose-700",
  // organ offer
  created: "bg-sky-100 text-sky-700",
  pending_review: "bg-amber-100 text-amber-700",
  offered: "bg-cyan-100 text-cyan-700",
  accepted: "bg-emerald-100 text-emerald-700",
  declined: "bg-rose-100 text-rose-700",
  reallocated: "bg-indigo-100 text-indigo-700",
  // document
  uploaded: "bg-sky-100 text-sky-700",
  verified: "bg-emerald-100 text-emerald-700",
  resubmission_required: "bg-orange-100 text-orange-700",
  // consent
  recorded: "bg-emerald-100 text-emerald-700",
  withdrawn: "bg-slate-200 text-slate-600",
  // grievance
  assigned: "bg-indigo-100 text-indigo-700",
  resolved: "bg-emerald-100 text-emerald-700",
};

// Pretty label helper for snake_case statuses.
export const prettify = (s) =>
  (s || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

// Donor application workflow stages (for the progress tracker).
export const DONOR_STAGES = [
  { key: "submitted", label: "Submitted" },
  { key: "verification_pending", label: "Verification" },
  { key: "under_hospital_review", label: "Hospital Review" },
  { key: "medical_assessment_pending", label: "Medical Assessment" },
  { key: "awaiting_legal_authorisation", label: "Legal Authorisation" },
  { key: "approved_for_next_stage", label: "Approved" },
];

export const LIVING_DONOR_STAGES = [
  "interest_registered",
  "identity_verification",
  "relationship_documentation",
  "voluntary_consent",
  "initial_medical_screening",
  "detailed_medical_assessment",
  "psychological_assessment",
  "independent_donor_counselling",
  "recipient_medical_evaluation",
  "compatibility_testing",
  "legal_documentation",
  "authorisation_committee_review",
  "hospital_level_approval",
  "surgery_scheduling",
  "procedure_completion",
  "post_donation_followup",
];

export const DECEASED_STAGES = [
  "pledge_registered",
  "potential_donor_identified",
  "hospital_admission",
  "medical_evaluation",
  "brain_stem_death_determination",
  "statutory_medical_board_certification",
  "prior_authorisation_family_consent",
  "transplant_coordinator_documentation",
  "donor_medical_suitability",
  "organ_specific_assessment",
  "organ_retrieval_authorisation",
  "organ_offer_to_allocation_network",
  "recipient_allocation",
  "hospital_acceptance",
  "organ_retrieval",
  "preservation_transport",
  "transplantation",
  "completion_documentation",
  "follow_up_outcome",
];

export const TRANSPLANT_STAGES = [
  "initiated",
  "under_verification",
  "under_medical_review",
  "awaiting_authorisation",
  "allocation_pending",
  "offer_sent",
  "offer_accepted",
  "logistics_in_progress",
  "scheduled",
  "completed",
];
