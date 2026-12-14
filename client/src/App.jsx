import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import { HOSPITAL_ROLES } from "./lib/navigation";

// Public pages
import Home from "./pages/Home";
import HowItWorks from "./pages/HowItWorks";
import Awareness from "./pages/Awareness";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";

// Auth pages
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";

// Donor pages
import DonorDashboard from "./pages/donor/DonorDashboard";
import DonorProfile from "./pages/donor/DonorProfile";
import DonorRegister from "./pages/donor/DonorRegister";
import DonorPledge from "./pages/donor/DonorPledge";
import DonorApplications from "./pages/donor/DonorApplications";
import DonorDocuments from "./pages/donor/DonorDocuments";
import DonorConsents from "./pages/donor/DonorConsents";
import DonorNotifications from "./pages/donor/DonorNotifications";
import DonorGrievances from "./pages/donor/DonorGrievances";

// Recipient pages
import RecipientDashboard from "./pages/recipient/RecipientDashboard";
import RecipientProfile from "./pages/recipient/RecipientProfile";
import RecipientRegister from "./pages/recipient/RecipientRegister";
import RecipientWaitingList from "./pages/recipient/RecipientWaitingList";
import RecipientCases from "./pages/recipient/RecipientCases";
import RecipientDocuments from "./pages/recipient/RecipientDocuments";
import RecipientNotifications from "./pages/recipient/RecipientNotifications";
import RecipientGrievances from "./pages/recipient/RecipientGrievances";

// Hospital pages
import HospitalDashboard from "./pages/hospital/HospitalDashboard";
import HospitalProfile from "./pages/hospital/HospitalProfile";
import HospitalStaff from "./pages/hospital/HospitalStaff";
import HospitalDonorApplications from "./pages/hospital/HospitalDonorApplications";
import HospitalRecipients from "./pages/hospital/HospitalRecipients";
import HospitalWaitingList from "./pages/hospital/HospitalWaitingList";
import HospitalDeceasedCases from "./pages/hospital/HospitalDeceasedCases";
import HospitalLivingCases from "./pages/hospital/HospitalLivingCases";
import HospitalOrganOffers from "./pages/hospital/HospitalOrganOffers";
import HospitalTransplantCases from "./pages/hospital/HospitalTransplantCases";
import HospitalDocuments from "./pages/hospital/HospitalDocuments";
import HospitalReports from "./pages/hospital/HospitalReports";
import HospitalNotifications from "./pages/hospital/HospitalNotifications";
import HospitalAssessments from "./pages/hospital/HospitalAssessments";
import HospitalConsents from "./pages/hospital/HospitalConsents";

// Admin pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminHospitals from "./pages/admin/AdminHospitals";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminDonorApplications from "./pages/admin/AdminDonorApplications";
import AdminWaitingList from "./pages/admin/AdminWaitingList";
import AdminCases from "./pages/admin/AdminCases";
import AdminGrievances from "./pages/admin/AdminGrievances";
import AdminAuditLogs from "./pages/admin/AdminAuditLogs";
import AdminReports from "./pages/admin/AdminReports";
import AdminNotifications from "./pages/admin/AdminNotifications";

// Shared
import NotificationsPage from "./pages/NotificationsPage";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/awareness" element={<Awareness />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Donor */}
          <Route path="/donor" element={<ProtectedRoute role="donor"><DonorDashboard /></ProtectedRoute>} />
          <Route path="/donor/profile" element={<ProtectedRoute role="donor"><DonorProfile /></ProtectedRoute>} />
          <Route path="/donor/register" element={<ProtectedRoute role="donor"><DonorRegister /></ProtectedRoute>} />
          <Route path="/donor/pledge" element={<ProtectedRoute role="donor"><DonorPledge /></ProtectedRoute>} />
          <Route path="/donor/applications" element={<ProtectedRoute role="donor"><DonorApplications /></ProtectedRoute>} />
          <Route path="/donor/documents" element={<ProtectedRoute role="donor"><DonorDocuments /></ProtectedRoute>} />
          <Route path="/donor/consents" element={<ProtectedRoute role="donor"><DonorConsents /></ProtectedRoute>} />
          <Route path="/donor/notifications" element={<ProtectedRoute role="donor"><DonorNotifications /></ProtectedRoute>} />
          <Route path="/donor/grievances" element={<ProtectedRoute role="donor"><DonorGrievances /></ProtectedRoute>} />

          {/* Recipient */}
          <Route path="/recipient" element={<ProtectedRoute role="recipient"><RecipientDashboard /></ProtectedRoute>} />
          <Route path="/recipient/profile" element={<ProtectedRoute role="recipient"><RecipientProfile /></ProtectedRoute>} />
          <Route path="/recipient/register" element={<ProtectedRoute role="recipient"><RecipientRegister /></ProtectedRoute>} />
          <Route path="/recipient/waiting-list" element={<ProtectedRoute role="recipient"><RecipientWaitingList /></ProtectedRoute>} />
          <Route path="/recipient/cases" element={<ProtectedRoute role="recipient"><RecipientCases /></ProtectedRoute>} />
          <Route path="/recipient/documents" element={<ProtectedRoute role="recipient"><RecipientDocuments /></ProtectedRoute>} />
          <Route path="/recipient/notifications" element={<ProtectedRoute role="recipient"><RecipientNotifications /></ProtectedRoute>} />
          <Route path="/recipient/grievances" element={<ProtectedRoute role="recipient"><RecipientGrievances /></ProtectedRoute>} />

          {/* Hospital staff */}
          <Route path="/hospital" element={<ProtectedRoute roles={HOSPITAL_ROLES}><HospitalDashboard /></ProtectedRoute>} />
          <Route path="/hospital/profile" element={<ProtectedRoute roles={["hospital_admin"]}><HospitalProfile /></ProtectedRoute>} />
          <Route path="/hospital/staff" element={<ProtectedRoute roles={["hospital_admin"]}><HospitalStaff /></ProtectedRoute>} />
          <Route path="/hospital/donor-applications" element={<ProtectedRoute roles={HOSPITAL_ROLES}><HospitalDonorApplications /></ProtectedRoute>} />
          <Route path="/hospital/recipients" element={<ProtectedRoute roles={HOSPITAL_ROLES}><HospitalRecipients /></ProtectedRoute>} />
          <Route path="/hospital/waiting-list" element={<ProtectedRoute roles={HOSPITAL_ROLES}><HospitalWaitingList /></ProtectedRoute>} />
          <Route path="/hospital/deceased-cases" element={<ProtectedRoute roles={["hospital_admin","transplant_coordinator","medical_officer","allocation_officer"]}><HospitalDeceasedCases /></ProtectedRoute>} />
          <Route path="/hospital/living-cases" element={<ProtectedRoute roles={["hospital_admin","transplant_coordinator","medical_officer"]}><HospitalLivingCases /></ProtectedRoute>} />
          <Route path="/hospital/organ-offers" element={<ProtectedRoute roles={["hospital_admin","allocation_officer","transplant_coordinator"]}><HospitalOrganOffers /></ProtectedRoute>} />
          <Route path="/hospital/transplant-cases" element={<ProtectedRoute roles={HOSPITAL_ROLES}><HospitalTransplantCases /></ProtectedRoute>} />
          <Route path="/hospital/documents" element={<ProtectedRoute roles={HOSPITAL_ROLES}><HospitalDocuments /></ProtectedRoute>} />
          <Route path="/hospital/reports" element={<ProtectedRoute roles={["hospital_admin"]}><HospitalReports /></ProtectedRoute>} />
          <Route path="/hospital/notifications" element={<ProtectedRoute roles={HOSPITAL_ROLES}><HospitalNotifications /></ProtectedRoute>} />
          <Route path="/hospital/assessments" element={<ProtectedRoute roles={["medical_officer","hospital_admin"]}><HospitalAssessments /></ProtectedRoute>} />
          <Route path="/hospital/consents" element={<ProtectedRoute roles={["transplant_coordinator","medical_officer","hospital_admin"]}><HospitalConsents /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={["super_admin","platform_auditor","medical_auditor"]}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/hospitals" element={<ProtectedRoute roles={["super_admin"]}><AdminHospitals /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={["super_admin"]}><AdminUsers /></ProtectedRoute>} />
          <Route path="/admin/donor-applications" element={<ProtectedRoute roles={["super_admin"]}><AdminDonorApplications /></ProtectedRoute>} />
          <Route path="/admin/waiting-list" element={<ProtectedRoute roles={["super_admin"]}><AdminWaitingList /></ProtectedRoute>} />
          <Route path="/admin/cases" element={<ProtectedRoute roles={["super_admin"]}><AdminCases /></ProtectedRoute>} />
          <Route path="/admin/grievances" element={<ProtectedRoute roles={["super_admin","platform_auditor"]}><AdminGrievances /></ProtectedRoute>} />
          <Route path="/admin/audit-logs" element={<ProtectedRoute roles={["super_admin","platform_auditor","medical_auditor"]}><AdminAuditLogs /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute roles={["super_admin","platform_auditor"]}><AdminReports /></ProtectedRoute>} />
          <Route path="/admin/notifications" element={<ProtectedRoute roles={["super_admin"]}><AdminNotifications /></ProtectedRoute>} />

          {/* Shared notifications */}
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
