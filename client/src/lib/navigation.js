// Centralised role-based navigation configuration for sidebar menus.
import { ROLE_LABELS } from "./constants";

// Each nav item: { to, label, icon, roles[], permission? }
export const NAV_CONFIG = {
  donor: [
    { to: "/donor", label: "Overview", icon: "📊" },
    { to: "/donor/profile", label: "My Profile", icon: "👤" },
    { to: "/donor/register", label: "Donation Registration", icon: "📝" },
    { to: "/donor/pledge", label: "Deceased Pledge", icon: "🕯️" },
    { to: "/donor/applications", label: "My Applications", icon: "📁" },
    { to: "/donor/documents", label: "Documents", icon: "📄" },
    { to: "/donor/consents", label: "Consent Records", icon: "✍️" },
    { to: "/donor/notifications", label: "Notifications", icon: "🔔" },
    { to: "/donor/grievances", label: "Grievances", icon: "📣" },
  ],
  recipient: [
    { to: "/recipient", label: "Overview", icon: "📊" },
    { to: "/recipient/profile", label: "Patient Profile", icon: "👤" },
    { to: "/recipient/register", label: "Register for Transplant", icon: "📝" },
    { to: "/recipient/waiting-list", label: "Waiting-list Status", icon: "📋" },
    { to: "/recipient/cases", label: "Transplant Cases", icon: "🏥" },
    { to: "/recipient/documents", label: "Documents", icon: "📄" },
    { to: "/recipient/notifications", label: "Notifications", icon: "🔔" },
    { to: "/recipient/grievances", label: "Grievances", icon: "📣" },
  ],
  hospital_admin: [
    { to: "/hospital", label: "Overview", icon: "📊" },
    { to: "/hospital/profile", label: "Hospital Profile", icon: "🏥" },
    { to: "/hospital/staff", label: "Staff Management", icon: "👥" },
    { to: "/hospital/donor-applications", label: "Donor Applications", icon: "📁" },
    { to: "/hospital/recipients", label: "Recipient Registrations", icon: "📋" },
    { to: "/hospital/waiting-list", label: "Waiting List", icon: "🗓️" },
    { to: "/hospital/deceased-cases", label: "Deceased Donor Cases", icon: "🕯️" },
    { to: "/hospital/living-cases", label: "Living Donor Cases", icon: "🫀" },
    { to: "/hospital/organ-offers", label: "Organ Offers", icon: "🎁" },
    { to: "/hospital/transplant-cases", label: "Transplant Cases", icon: "🩺" },
    { to: "/hospital/documents", label: "Documents", icon: "📄" },
    { to: "/hospital/reports", label: "Reports", icon: "📈" },
    { to: "/hospital/notifications", label: "Notifications", icon: "🔔" },
  ],
  transplant_coordinator: [
    { to: "/hospital", label: "Overview", icon: "📊" },
    { to: "/hospital/donor-applications", label: "Donor Applications", icon: "📁" },
    { to: "/hospital/recipients", label: "Recipient Registrations", icon: "📋" },
    { to: "/hospital/waiting-list", label: "Waiting List", icon: "🗓️" },
    { to: "/hospital/transplant-cases", label: "Transplant Cases", icon: "🩺" },
    { to: "/hospital/consents", label: "Consents", icon: "✍️" },
    { to: "/hospital/documents", label: "Documents", icon: "📄" },
    { to: "/hospital/notifications", label: "Notifications", icon: "🔔" },
  ],
  medical_officer: [
    { to: "/hospital", label: "Overview", icon: "📊" },
    { to: "/hospital/donor-applications", label: "Donor Applications", icon: "📁" },
    { to: "/hospital/assessments", label: "Medical Assessments", icon: "🧪" },
    { to: "/hospital/transplant-cases", label: "Transplant Cases", icon: "🩺" },
    { to: "/hospital/documents", label: "Documents", icon: "📄" },
    { to: "/hospital/consents", label: "Consents", icon: "✍️" },
    { to: "/hospital/notifications", label: "Notifications", icon: "🔔" },
  ],
  verification_officer: [
    { to: "/hospital", label: "Overview", icon: "📊" },
    { to: "/hospital/donor-applications", label: "Donor Applications", icon: "📁" },
    { to: "/hospital/recipients", label: "Recipient Registrations", icon: "📋" },
    { to: "/hospital/documents", label: "Documents", icon: "📄" },
    { to: "/hospital/notifications", label: "Notifications", icon: "🔔" },
  ],
  allocation_officer: [
    { to: "/hospital", label: "Overview", icon: "📊" },
    { to: "/hospital/deceased-cases", label: "Deceased Donor Cases", icon: "🕯️" },
    { to: "/hospital/organ-offers", label: "Organ Offers", icon: "🎁" },
    { to: "/hospital/transplant-cases", label: "Transplant Cases", icon: "🩺" },
    { to: "/hospital/notifications", label: "Notifications", icon: "🔔" },
  ],
  super_admin: [
    { to: "/admin", label: "Overview", icon: "📊" },
    { to: "/admin/hospitals", label: "Hospitals", icon: "🏥" },
    { to: "/admin/users", label: "Users", icon: "👥" },
    { to: "/admin/donor-applications", label: "Donor Applications", icon: "📁" },
    { to: "/admin/waiting-list", label: "Waiting List", icon: "🗓️" },
    { to: "/admin/cases", label: "Transplant Cases", icon: "🩺" },
    { to: "/admin/grievances", label: "Grievances", icon: "📣" },
    { to: "/admin/audit-logs", label: "Audit Logs", icon: "📜" },
    { to: "/admin/reports", label: "Reports", icon: "📈" },
    { to: "/admin/notifications", label: "Notifications", icon: "🔔" },
  ],
  platform_auditor: [
    { to: "/admin", label: "Overview", icon: "📊" },
    { to: "/admin/audit-logs", label: "Audit Logs", icon: "📜" },
    { to: "/admin/grievances", label: "Grievances", icon: "📣" },
    { to: "/admin/reports", label: "Reports", icon: "📈" },
  ],
  medical_auditor: [
    { to: "/hospital", label: "Overview", icon: "📊" },
    { to: "/hospital/transplant-cases", label: "Transplant Cases", icon: "🩺" },
    { to: "/admin/audit-logs", label: "Audit Logs", icon: "📜" },
  ],
};

// The hospital-scoped roles that share the /hospital/* dashboard.
export const HOSPITAL_ROLES = [
  "hospital_admin",
  "transplant_coordinator",
  "medical_officer",
  "verification_officer",
  "allocation_officer",
  "laboratory_officer",
  "medical_auditor",
];

export const navFor = (role) => NAV_CONFIG[role] || [];

export default NAV_CONFIG;
