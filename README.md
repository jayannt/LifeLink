# LifeLink — Organ Donation & Transplant Management System

A comprehensive, secure, hospital-integrated Organ Donation and Transplant Management System built as an MCA major project. LifeLink simulates the legal, medical, administrative, ethical, and operational workflow of organ donation and transplantation under India's Transplantation of Human Organs and Tissues Act (THOTA), 1994 and the 2014 Rules.

> **This is an UPGRADE of a basic donor-recipient matching app into a controlled, multi-role, hospital-integrated system.** Donors and recipients never transact directly — every donation and transplant goes through verified hospitals, authorised medical professionals, transplant coordinators, consent verification, and an auditable allocation workflow.

---

## Tech Stack (preserved from the original project)

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS, React Router DOM, Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |

**Additional compatible packages added (with justification):**

| Package | Where | Why |
|---|---|---|
| `helmet` | server | HTTP security headers |
| `express-rate-limit` | server | Login & API rate limiting / account lockout support |
| `multer` | server | Secure file uploads for document management |

No migration to Next.js, TypeScript, Firebase, Supabase, PostgreSQL, or any other framework/database was performed.

---

## Folder Structure (existing structure preserved as foundation)

```
lifelink/
  client/
    public/
    src/
      assets/
      components/         ← shared components (Sidebar, DashboardLayout, StatusBadge, DataTable, ...)
      context/            ← AuthContext
      lib/                ← api, constants, navigation
      pages/
        donor/            ← 9 donor dashboard pages
        recipient/        ← 8 recipient dashboard pages
        hospital/         ← 15 hospital dashboard pages
        admin/            ← 10 admin dashboard pages
        Home.jsx, Login.jsx, Register.jsx, ...  ← public + auth pages
      App.jsx
      App.css
      index.css
    package.json
    vite.config.js
    tailwind.config.js

  server/
    config/               ← db.js, constants.js (centralised enums)
    middleware/           ← authMiddleware, auditMiddleware, errorMiddleware, uploadMiddleware, validators
    models/               ← 24 Mongoose models
    routes/               ← 21 route files
    services/             ← notificationService, allocationService, workflowService, referenceService
    server.js
    seed.js
    .env.example
    package.json
```

---

## User Roles

| Role | Description |
|---|---|
| `super_admin` | Platform-owning organisation administrator. Manages hospitals, users, verification oversight, reports, audit logs. |
| `hospital_admin` | Hospital institutional account. Manages hospital profile, staff, cases. |
| `transplant_coordinator` | Reviews donor applications, coordinates consent, manages waiting list. |
| `medical_officer` | Records medical assessments, approves clinical assessments. |
| `verification_officer` | Verifies documents and applications. |
| `allocation_officer` | Runs allocation proposals, creates organ offers. |
| `laboratory_officer` | Uploads lab reports. |
| `medical_auditor` | Views medical records and audit logs. |
| `platform_auditor` | Views audit logs, reports, grievances. |
| `donor` | Registers donation interest (living or deceased pledge). |
| `recipient` | Registers for transplant, views waiting-list status. |

**Backend role-based access control is enforced on every protected API.** Frontend role checks are a usability layer only.

---

## Key Business Rules Enforced

- Donors **cannot** directly donate organs to recipients through the application.
- Recipients **cannot** directly request organs from individual donors.
- Donors **cannot** accept or reject recipients; recipients **cannot** choose donors.
- Hospitals must be **verified** before transplant operations.
- Medical assessments must be performed by **authorised professionals**.
- Consent and legal authorisation must be verified through the applicable process.
- Only **authorised professionals** can modify clinical records.
- Allocation follows the applicable **authorised policy**.
- The system **never** autonomously decides final medical eligibility or organ allocation.
- No buying, selling, auctioning, or financial negotiation of organs is permitted.
- No sensitive donor or recipient information is publicly exposed.
- Every sensitive operation is recorded in an **audit trail**.
- No role can bypass backend security.
- No transplant case can skip mandatory workflow stages.

---

## Complete Workflow

### Donor Registration Workflow
Draft → Submitted → Email Pending → Verification Pending → Document Required → Under Hospital Review → Medical Assessment Pending → Awaiting Legal Authorisation → Approved for Next Stage → (Rejected / Withdrawn / Closed)

### Living Donor Stages (16 stages)
Interest → Identity → Relationship → Consent → Initial Screening → Detailed Medical → Psychological → Counselling → Recipient Evaluation → Compatibility Testing → Legal Documentation → Authorisation Committee → Hospital Approval → Surgery Scheduling → Procedure Completion → Post-Donation Follow-up

### Deceased Donor Stages (19 stages)
Pledge → Identification → Admission → Medical Evaluation → Brain-Stem Death Determination → Statutory Medical Board Certification → Prior Authorisation/Family Consent → Coordinator Documentation → Donor Suitability → Organ-Specific Assessment → Retrieval Authorisation → Organ Offer to Allocation Network → Recipient Allocation → Hospital Acceptance → Organ Retrieval → Preservation/Transport → Transplantation → Completion → Follow-up

### Transplant Case Statuses
Initiated → Under Verification → Under Medical Review → Awaiting Authorisation → Allocation Pending → Offer Sent → Offer Accepted → Logistics In Progress → Scheduled → Completed (or Cancelled / Rejected)

All transitions are validated by state machines in `server/services/workflowService.js`.

---

## Database Models (24)

User, Hospital, HospitalStaff, DonorProfile, RecipientProfile, DonorApplication, DeceasedDonorCase, LivingDonorCase, MedicalAssessment, MedicalReport, ConsentRecord, Document, WaitingListEntry, AllocationPolicy, OrganOffer, TransplantCase, FollowUpRecord, Notification, Grievance, AuditLog, VerificationRecord, Donation (deprecated), Request (deprecated).

The legacy `Donation` and `Request` models are retained for backward-compatible migration only. New code does not create them.

---

## API Endpoints

```
/api/auth              register, login, logout, forgot-password, reset-password, change-password, me
/api/admin             stats, users, users/:id/status, hospitals, cases, waiting-list, donor-applications
/api/hospitals         approved, /, /:id, /register, /:id, /:id/verify
/api/hospital-staff    /, POST, /:id
/api/donor-applications POST, /mine, /, /:id, /:id/status
/api/deceased-donor-cases POST, /, /:id, /:id/advance
/api/living-donor-cases POST, /, /:id, /:id/advance
/api/donors            /profile (GET/PUT)
/api/recipients        /profile (GET/PUT), /register, /registrations/mine, /registrations, /registrations/:id/status
/api/documents         /upload, /, /:id, /:id/download, /:id/verify
/api/consents          POST, /, /:id/withdraw
/api/medical-assessments POST, /, /:id, /reports, /reports POST
/api/allocation        /policies, /policies POST, /propose
/api/organ-offers      /generate, /, /:id, /:id/status
/api/transplant-cases  POST, /, /:id, /:id/status
/api/follow-ups        POST, /
/api/notifications     /, /:id/read, /read-all/read
/api/grievances        POST, /mine, /, /:id
/api/audit-logs        /, /summary  (read-only)
/api/reports           /overview, /organ-distribution, /case-status, /monthly, /hospital-performance, /export/waiting-list
```

---

## Installation & Setup

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Clone and install dependencies

```bash
# Server
cd lifelink/server
npm install

# Client
cd ../client
npm install
```

### 2. Configure environment variables

```bash
cd ../server
cp .env.example .env
```

Edit `.env`:
```
MONGO_URI=mongodb://127.0.0.1:27017/lifelink
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
PORT=5000
CLIENT_URL=http://localhost:5173
MAX_FAILED_LOGIN=5
ACCOUNT_LOCK_MS=1800000
UPLOAD_DIR=uploads
NODE_ENV=development
```

### 3. Seed the database

```bash
cd server
npm run seed
```

This creates demo accounts, hospitals, donor/recipient profiles, applications, waiting-list entries, a deceased donor case, a completed transplant case, allocation policies, a grievance, and notifications.

### 4. Start the servers

```bash
# Terminal 1 — backend
cd server
npm run dev
# → http://localhost:5000

# Terminal 2 — frontend
cd client
npm run dev
# → http://localhost:5173
```

---

## Demo Credentials

| Role | Email | Password |
|---|---|---|
| Super Admin | `admin@lifelink.com` | `Admin@123` |
| Hospital Admin (Apollo) | `apollo.admin@demo.com` | `Hospital@123` |
| Transplant Coordinator | `priya.coord@demo.com` | `Hospital@123` |
| Medical Officer | `arjun.doc@demo.com` | `Hospital@123` |
| Verification Officer | `ravi.verify@demo.com` | `Hospital@123` |
| Allocation Officer | `sneha.alloc@demo.com` | `Hospital@123` |
| Hospital Admin (AIIMS) | `aiims.admin@demo.com` | `Hospital@123` |
| Donor | `ramesh@demo.com` | `Donor@123` |
| Donor | `sita@demo.com` | `Donor@123` |
| Donor | `arjun@demo.com` | `Donor@123` |
| Recipient | `john@demo.com` | `Patient@123` |
| Recipient | `fatima@demo.com` | `Patient@123` |
| Recipient | `rajesh@demo.com` | `Patient@123` |

---

## Features Implemented

### Authentication & Security
- Secure registration with strong password validation
- Login with account lockout after repeated failed attempts
- JWT with token version (logout invalidates all tokens)
- Forgot password / reset password with expiring tokens
- Change password
- Email verification (auto-verified in demo)
- Account status verification on every request
- Role-based access control with fine-grained permissions
- Helmet security headers
- Rate limiting (general API + stricter auth)
- Input sanitisation (MongoDB injection prevention, mass-assignment protection)
- Centralised error handling (no stack traces exposed)

### Hospital Management
- Hospital registration by hospital admins
- Document submission
- Admin verification workflow (8 statuses)
- Suspension / reactivation controls
- Registration expiry tracking
- Hospital staff management (create accounts, toggle active)

### Donor Workflow
- Living donor application with 4 mandatory declarations
- Deceased donor pledge (expression of intent, not removal authorisation)
- Document upload (identity, address, medical)
- Consent records
- Application status tracking with progress bar
- Withdraw application

### Recipient Workflow
- Patient profile with medical history
- Transplant registration to preferred hospital
- Waiting-list status tracking
- Transplant case tracking (privacy-safe view)
- Document upload
- Grievance submission

### Allocation Engine (Decision Support)
- Configurable, versioned allocation policies per organ
- Blood-group compatibility screening
- Weighted priority scoring (urgency, waiting time, geographic proximity, paediatric)
- Generates ranked candidate list — **never makes the final decision**
- Clear "simulated academic policy" disclaimer

### Transplant Case Management
- Unique case IDs
- Strict state-machine transitions (no skipping stages)
- Full status history with responsible user, reason, notes
- Organ offer generation, review, acceptance/decline
- Follow-up records

### Document Management
- Secure upload (PDF, JPEG, PNG, WEBP — 5 MB limit)
- Private storage (never served statically)
- Authenticated, authorised downloads
- Verification workflow
- Version history
- Audit trail for every access

### Consent Management
- Separate consent types (living, deceased pledge, family, recipient, procedure, withdrawal)
- Recorded by authorised personnel only
- Withdrawal tracking
- Consent text versioning

### Notifications
- Central in-app notification system
- Read/unread status
- Role-specific notifications
- No sensitive medical details in messages

### Grievances
- Categorized complaint submission
- Assignment and escalation
- Resolution tracking
- Status history

### Audit Logging
- Append-only audit logs
- Records logins, role changes, hospital approvals, document access, consent updates, allocation decisions, transplant status changes, administrative actions
- IP address and user agent captured
- Read-only access for authorised roles
- No ordinary admin can modify or delete

### Reports & Analytics
- Organisation-wide statistics
- Hospital performance
- Organ distribution
- Case status distribution
- Monthly trends
- CSV export (privacy-safe aggregated data)

### Frontend
- Responsive design (mobile + desktop)
- Role-specific sidebar navigation
- Status badges
- Data tables with search/filter/pagination
- Loading indicators
- Empty states
- Error handling
- Confirmation dialogs
- Progress bars for workflow tracking
- File upload component
- Modern dashboard layouts

---

## Limitations & Integrations Requiring Real Institutional Authorisation

1. **Email/SMS sending**: The demo auto-verifies emails and returns reset tokens in the API response. Production requires a real email/SMS service.
2. **NOTTO/SOTTO/ROTTO integration**: Not implemented. The allocation engine is a clearly-labelled simulated academic policy.
3. **Government registry verification**: Hospital registration numbers are not verified against any government database.
4. **Real medical devices/lab integration**: Lab reports are manually uploaded; no HL7/device integration.
5. **Digital signatures**: Consent documents are recorded as metadata + uploaded scans; no cryptographic digital signature.
6. **Production file storage**: Local private storage is used. Production would use encrypted cloud storage (S3 with KMS, etc.).
7. **OTP/phone verification**: Phone verification is configured but not implemented with a real SMS provider.
8. **Payment/commerce**: None — and strictly prohibited for organ transactions.

---

## Disclaimer

LifeLink is an **academic decision-support prototype** for an MCA major project. It is **not** a government-authorised transplant allocation network and does **not** claim official integration with NOTTO, SOTTO, ROTTO, or any government registry. The allocation engine produces decision-support output only; final allocation decisions remain with the authorised allocation authority and medical professionals. Real transplantation requires actual institutional authorisation, statutory compliance, and certified medical processes.

---

## License

Academic project for educational demonstration purposes.
