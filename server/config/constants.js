// Centralised shared constants for the LifeLink backend.
// Keeping enums in one place prevents schema drift between models and routes.

// ---------------------------------------------------------------------------
// Organs & medical
// ---------------------------------------------------------------------------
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

// Blood-group compatibility matrix for the allocation decision-support engine.
// Recipient can accept donor blood group if the donor group is listed below.
export const BLOOD_COMPATIBILITY = {
  "O-": ["O-"],
  "O+": ["O-", "O+"],
  "B-": ["O-", "B-"],
  "B+": ["O-", "O+", "B-", "B+"],
  "A-": ["O-", "A-"],
  "A+": ["O-", "O+", "A-", "A+"],
  "AB-": ["O-", "A-", "B-", "AB-"],
  "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
};

// ---------------------------------------------------------------------------
// User roles & permissions (centralised RBAC)
// ---------------------------------------------------------------------------
export const ROLES = [
  "super_admin",
  "hospital_admin",
  "transplant_coordinator",
  "medical_officer",
  "verification_officer",
  "allocation_officer",
  "laboratory_officer",
  "medical_auditor",
  "platform_auditor",
  "donor",
  "recipient",
];

// Backward compatibility: the original project used "admin", "donor", "receiver".
// We keep "receiver" accepted as an alias for "recipient" on login/register.
export const ROLE_ALIASES = { receiver: "recipient", admin: "super_admin" };

// Permission catalogue. Each role is granted a fixed set of permissions.
// Permissions are enforced on the backend via authorizePermissions().
export const PERMISSIONS = [
  // platform
  "platform.manage_config",
  "platform.manage_hospitals",
  "platform.manage_users",
  "platform.view_audit_logs",
  "platform.manage_compliance",
  "platform.view_reports",
  "platform.manage_grievances",
  // hospital
  "hospital.manage_profile",
  "hospital.manage_staff",
  "hospital.view_cases",
  "hospital.manage_donor_apps",
  "hospital.manage_recipient_apps",
  "hospital.manage_waiting_list",
  "hospital.manage_organ_offers",
  "hospital.manage_transplant_cases",
  "hospital.manage_documents",
  // clinical
  "clinical.record_assessment",
  "clinical.approve_assessment",
  "clinical.view_medical_records",
  "clinical.record_consent",
  // allocation
  "allocation.run_proposal",
  "allocation.approve_offer",
  // donor / recipient self
  "donor.manage_profile",
  "donor.submit_application",
  "donor.upload_documents",
  "recipient.manage_profile",
  "recipient.submit_registration",
  "recipient.upload_documents",
];

export const ROLE_PERMISSIONS = {
  super_admin: [
    "platform.manage_config",
    "platform.manage_hospitals",
    "platform.manage_users",
    "platform.view_audit_logs",
    "platform.manage_compliance",
    "platform.view_reports",
    "platform.manage_grievances",
  ],
  hospital_admin: [
    "hospital.manage_profile",
    "hospital.manage_staff",
    "hospital.view_cases",
    "hospital.manage_donor_apps",
    "hospital.manage_recipient_apps",
    "hospital.manage_waiting_list",
    "hospital.manage_organ_offers",
    "hospital.manage_transplant_cases",
    "hospital.manage_documents",
    "allocation.approve_offer",
  ],
  transplant_coordinator: [
    "hospital.view_cases",
    "hospital.manage_donor_apps",
    "hospital.manage_recipient_apps",
    "hospital.manage_waiting_list",
    "hospital.manage_organ_offers",
    "hospital.manage_transplant_cases",
    "hospital.manage_documents",
    "clinical.record_consent",
  ],
  medical_officer: [
    "hospital.view_cases",
    "clinical.record_assessment",
    "clinical.approve_assessment",
    "clinical.view_medical_records",
    "clinical.record_consent",
    "hospital.manage_documents",
  ],
  verification_officer: [
    "hospital.view_cases",
    "hospital.manage_documents",
    "hospital.manage_donor_apps",
    "hospital.manage_recipient_apps",
  ],
  allocation_officer: [
    "hospital.view_cases",
    "allocation.run_proposal",
    "allocation.approve_offer",
    "hospital.manage_organ_offers",
  ],
  laboratory_officer: [
    "hospital.view_cases",
    "hospital.manage_documents",
  ],
  medical_auditor: [
    "hospital.view_cases",
    "clinical.view_medical_records",
    "platform.view_audit_logs",
  ],
  platform_auditor: [
    "platform.view_audit_logs",
    "platform.view_reports",
  ],
  donor: [
    "donor.manage_profile",
    "donor.submit_application",
    "donor.upload_documents",
  ],
  recipient: [
    "recipient.manage_profile",
    "recipient.submit_registration",
    "recipient.upload_documents",
  ],
};

// ---------------------------------------------------------------------------
// Account / verification statuses
// ---------------------------------------------------------------------------
export const ACCOUNT_STATUS = [
  "active",
  "pending_email_verification",
  "suspended",
  "deactivated",
];

export const HOSPITAL_STATUS = [
  "pending",
  "under_verification",
  "additional_documents_required",
  "approved",
  "rejected",
  "suspended",
  "expired",
  "renewal_pending",
];

export const DONOR_APPLICATION_STATUS = [
  "draft",
  "submitted",
  "email_pending",
  "verification_pending",
  "document_required",
  "under_hospital_review",
  "medical_assessment_pending",
  "awaiting_legal_authorisation",
  "approved_for_next_stage",
  "rejected",
  "withdrawn",
  "closed",
];

export const DONOR_CATEGORY = ["living", "deceased_pledge"];

export const WAITING_LIST_STATUS = [
  "application_submitted",
  "hospital_verification",
  "medical_review",
  "awaiting_reports",
  "eligible_for_listing",
  "listed",
  "temporarily_inactive",
  "temporarily_ineligible",
  "transplant_offer_under_review",
  "transplanted",
  "removed_from_list",
  "withdrawn",
];

export const TRANSPLANT_CASE_STATUS = [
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
  "cancelled",
  "rejected",
];

export const ORGAN_OFFER_STATUS = [
  "created",
  "pending_review",
  "offered",
  "accepted",
  "declined",
  "expired",
  "reallocated",
  "cancelled",
];

export const DOCUMENT_STATUS = [
  "uploaded",
  "pending_review",
  "verified",
  "rejected",
  "expired",
  "resubmission_required",
];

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

export const CONSENT_TYPES = [
  "living_donor_consent",
  "deceased_donor_pledge",
  "family_near_relative",
  "recipient_consent",
  "medical_procedure_consent",
  "withdrawal_of_consent",
];

export const CONSENT_STATUS = [
  "draft",
  "recorded",
  "verified",
  "withdrawn",
  "expired",
];

export const GRIEVANCE_STATUS = [
  "submitted",
  "under_review",
  "assigned",
  "additional_information_required",
  "resolved",
  "rejected",
  "closed",
];

export const GRIEVANCE_CATEGORIES = [
  "general",
  "hospital_related",
  "verification_related",
  "privacy",
  "suspicious_activity",
  "misconduct",
  "technical_support",
];

export const NOTIFICATION_TYPES = [
  "account_registration",
  "email_verification",
  "application_submission",
  "hospital_verification",
  "document_request",
  "document_approval",
  "document_rejection",
  "medical_review_update",
  "consent_status_update",
  "waiting_list_registration",
  "reassessment_reminder",
  "organ_offer_update",
  "transplant_case_milestone",
  "hospital_approval",
  "account_security",
  "grievance_update",
];

// ---------------------------------------------------------------------------
// Workflow state machines — each map defines the permitted next statuses.
// A transition is rejected if the target is not in the allowed list.
// ---------------------------------------------------------------------------
export const TRANSPLANT_TRANSITIONS = {
  initiated: ["under_verification", "cancelled"],
  under_verification: ["under_medical_review", "cancelled", "rejected"],
  under_medical_review: ["awaiting_authorisation", "cancelled", "rejected", "allocation_pending"],
  awaiting_authorisation: ["allocation_pending", "cancelled", "rejected"],
  allocation_pending: ["offer_sent", "cancelled", "rejected"],
  offer_sent: ["offer_accepted", "cancelled", "rejected"],
  offer_accepted: ["logistics_in_progress", "cancelled"],
  logistics_in_progress: ["scheduled", "cancelled"],
  scheduled: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
  rejected: ["initiated"], // only an authorised reopen
};

export const ORGAN_OFFER_TRANSITIONS = {
  created: ["pending_review", "cancelled"],
  pending_review: ["offered", "cancelled"],
  offered: ["accepted", "declined", "expired", "reallocated", "cancelled"],
  accepted: [],
  declined: [],
  expired: ["reallocated"],
  reallocated: ["pending_review", "cancelled"],
  cancelled: [],
};

export const DONOR_APPLICATION_TRANSITIONS = {
  draft: ["submitted", "withdrawn"],
  submitted: ["email_pending", "verification_pending", "withdrawn"],
  email_pending: ["verification_pending", "withdrawn"],
  verification_pending: ["document_required", "under_hospital_review", "rejected", "withdrawn"],
  document_required: ["under_hospital_review", "rejected", "withdrawn"],
  under_hospital_review: ["medical_assessment_pending", "rejected", "approved_for_next_stage", "withdrawn"],
  medical_assessment_pending: ["awaiting_legal_authorisation", "rejected", "approved_for_next_stage", "withdrawn"],
  awaiting_legal_authorisation: ["approved_for_next_stage", "rejected", "withdrawn"],
  approved_for_next_stage: ["closed"],
  rejected: [],
  withdrawn: [],
  closed: [],
};

export const WAITING_LIST_TRANSITIONS = {
  application_submitted: ["hospital_verification", "withdrawn"],
  hospital_verification: ["medical_review", "removed_from_list", "withdrawn"],
  medical_review: ["awaiting_reports", "eligible_for_listing", "temporarily_ineligible", "withdrawn"],
  awaiting_reports: ["eligible_for_listing", "temporarily_ineligible", "withdrawn"],
  eligible_for_listing: ["listed", "withdrawn"],
  listed: ["temporarily_inactive", "transplant_offer_under_review", "transplanted", "removed_from_list", "withdrawn"],
  temporarily_inactive: ["listed", "withdrawn"],
  temporarily_ineligible: ["medical_review", "withdrawn"],
  transplant_offer_under_review: ["listed", "transplanted", "withdrawn"],
  transplanted: [],
  removed_from_list: [],
  withdrawn: [],
};

// ---------------------------------------------------------------------------
// File upload policy (used by multer middleware)
// ---------------------------------------------------------------------------
export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB per file

// ---------------------------------------------------------------------------
// Pagination defaults
// ---------------------------------------------------------------------------
export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;
