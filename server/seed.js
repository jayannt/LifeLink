import dotenv from "dotenv";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Hospital from "./models/Hospital.js";
import HospitalStaff from "./models/HospitalStaff.js";
import DonorProfile from "./models/DonorProfile.js";
import RecipientProfile from "./models/RecipientProfile.js";
import DonorApplication from "./models/DonorApplication.js";
import WaitingListEntry from "./models/WaitingListEntry.js";
import DeceasedDonorCase from "./models/DeceasedDonorCase.js";
import LivingDonorCase from "./models/LivingDonorCase.js";
import OrganOffer from "./models/OrganOffer.js";
import TransplantCase from "./models/TransplantCase.js";
import AllocationPolicy from "./models/AllocationPolicy.js";
import Notification from "./models/Notification.js";
import Grievance from "./models/Grievance.js";
import { donorAppRef, waitingListRef, deceasedCaseRef, livingCaseRef } from "./services/referenceService.js";

dotenv.config();

const log = (m) => console.log(m);

// Helper: find-or-create a user.
const ensureUser = async (payload) => {
  let u = await User.findOne({ email: payload.email });
  if (!u) {
    u = await User.create({ ...payload, accountStatus: "active", emailVerified: true });
  }
  return u;
};

const seed = async () => {
  try {
    await connectDB();
    log("Seeding LifeLink demonstration data...");

    // -----------------------------------------------------------------------
    // 1. Super Admin
    // -----------------------------------------------------------------------
    const admin = await ensureUser({
      name: "Platform Admin",
      email: "admin@lifelink.com",
      password: "Admin@123",
      role: "super_admin",
      phone: "9999999999",
      city: "Mumbai",
      state: "Maharashtra",
      bloodGroup: "O+",
    });
    log("Super admin ready: admin@lifelink.com / Admin@123");

    // -----------------------------------------------------------------------
    // 2. Hospitals (2 approved + 1 pending)
    // -----------------------------------------------------------------------
    const hospitalData = [
      {
        name: "Apollo Multi-Specialty Hospital",
        hospitalType: "private",
        address: "15 Marine Drive, Mumbai",
        state: "Maharashtra",
        district: "Mumbai",
        city: "Mumbai",
        pincode: "400020",
        officialEmail: "transplant@apollo.example.com",
        contactNumber: "9820010001",
        website: "https://apollo.example.com",
        registrationNumber: "MH-TRANS-2018-0001",
        thotaRegistration: "THOTA-MH-0001",
        transplantCentreRegistration: "TC-MH-0001",
        approvedOrganCategories: ["Kidney", "Liver", "Heart", "Lungs", "Cornea"],
        institutionalHeadName: "Dr. Vikram Rao",
        institutionalHeadDesignation: "Medical Director",
        authorisedRepresentativeName: "Mrs. Anita Desai",
        authorisedRepresentativePhone: "9820010002",
        status: "approved",
        verifiedBy: admin._id,
        verifiedAt: new Date(),
        registrationExpiry: new Date("2027-12-31"),
      },
      {
        name: "AIIMS New Delhi",
        hospitalType: "government",
        address: "Ansari Nagar, New Delhi",
        state: "Delhi",
        district: "South Delhi",
        city: "New Delhi",
        pincode: "110029",
        officialEmail: "transplant@aiims.example.com",
        contactNumber: "9810010001",
        registrationNumber: "DL-TRANS-2019-0005",
        thotaRegistration: "THOTA-DL-0005",
        transplantCentreRegistration: "TC-DL-0005",
        approvedOrganCategories: ["Kidney", "Liver", "Heart", "Pancreas", "Cornea"],
        institutionalHeadName: "Dr. Ramesh Singh",
        institutionalHeadDesignation: "Director",
        authorisedRepresentativeName: "Mr. Suresh Kumar",
        authorisedRepresentativePhone: "9810010002",
        status: "approved",
        verifiedBy: admin._id,
        verifiedAt: new Date(),
        registrationExpiry: new Date("2027-06-30"),
      },
      {
        name: "Sunrise Care Hospital (Pending)",
        hospitalType: "trust",
        address: "45 Ring Road, Bengaluru",
        state: "Karnataka",
        district: "Bengaluru Urban",
        city: "Bengaluru",
        pincode: "560001",
        officialEmail: "admin@sunrise.example.com",
        contactNumber: "9800010001",
        registrationNumber: "KA-TRANS-2024-0099",
        approvedOrganCategories: ["Kidney", "Cornea"],
        institutionalHeadName: "Dr. Lakshmi Nair",
        authorisedRepresentativeName: "Mr. Prakash Rao",
        authorisedRepresentativePhone: "9800010002",
        status: "pending",
      },
    ];
    const hospitals = [];
    for (const h of hospitalData) {
      let existing = await Hospital.findOne({ registrationNumber: h.registrationNumber });
      if (!existing) existing = await Hospital.create(h);
      hospitals.push(existing);
    }
    const apollo = hospitals[0];
    const aiims = hospitals[1];
    log(`Hospitals ready: ${hospitals.length} (approved: ${hospitals.filter((h) => h.status === "approved").length})`);

    // -----------------------------------------------------------------------
    // 3. Hospital staff — hospital_admin + coordinator + medical_officer for each approved hospital
    // -----------------------------------------------------------------------
    const staffData = [
      // Apollo
      { name: "Apollo Admin", email: "apollo.admin@demo.com", password: "Hospital@123", role: "hospital_admin", hospital: apollo, phone: "9820010010", designation: "Transplant Administrator" },
      { name: "Priya Coordinator", email: "priya.coord@demo.com", password: "Hospital@123", role: "transplant_coordinator", hospital: apollo, phone: "9820010011", designation: "Senior Transplant Coordinator" },
      { name: "Dr. Arjun Mehta", email: "arjun.doc@demo.com", password: "Hospital@123", role: "medical_officer", hospital: apollo, phone: "9820010012", designation: "Transplant Surgeon", medicalRegistrationNumber: "MCI-2010-12345" },
      { name: "Ravi Verifier", email: "ravi.verify@demo.com", password: "Hospital@123", role: "verification_officer", hospital: apollo, phone: "9820010013", designation: "Verification Officer" },
      { name: "Sneha Allocator", email: "sneha.alloc@demo.com", password: "Hospital@123", role: "allocation_officer", hospital: apollo, phone: "9820010014", designation: "Allocation Officer" },
      // AIIMS
      { name: "AIIMS Admin", email: "aiims.admin@demo.com", password: "Hospital@123", role: "hospital_admin", hospital: aiims, phone: "9810010010", designation: "Transplant Administrator" },
      { name: "Kavya Coordinator", email: "kavya.coord@demo.com", password: "Hospital@123", role: "transplant_coordinator", hospital: aiims, phone: "9810010011", designation: "Transplant Coordinator" },
      { name: "Dr. Sanjay Gupta", email: "sanjay.doc@demo.com", password: "Hospital@123", role: "medical_officer", hospital: aiims, phone: "9810010012", designation: "Nephrologist", medicalRegistrationNumber: "MCI-2008-67890" },
    ];
    for (const s of staffData) {
      const u = await ensureUser({
        name: s.name,
        email: s.email,
        password: s.password,
        role: s.role,
        phone: s.phone,
        hospital: s.hospital._id,
        city: s.hospital.city,
        state: s.hospital.state,
      });
      const exists = await HospitalStaff.findOne({ user: u._id });
      if (!exists)
        await HospitalStaff.create({
          hospital: s.hospital._id,
          user: u._id,
          role: s.role,
          designation: s.designation,
          medicalRegistrationNumber: s.medicalRegistrationNumber || "",
          addedBy: admin._id,
        });
    }
    log(`Hospital staff ready (password for all: Hospital@123)`);

    // -----------------------------------------------------------------------
    // 4. Donors + donor profiles + donor applications
    // -----------------------------------------------------------------------
    const donorData = [
      { name: "Ramesh Kumar", email: "ramesh@demo.com", password: "Donor@123", phone: "9876543210", bloodGroup: "O+", city: "Mumbai", state: "Maharashtra", age: 32, gender: "male", dateOfBirth: "1992-05-12", category: "living", organ: "Kidney", hospital: apollo },
      { name: "Sita Sharma", email: "sita@demo.com", password: "Donor@123", phone: "9876500011", bloodGroup: "B+", city: "Delhi", state: "Delhi", age: 28, gender: "female", dateOfBirth: "1996-08-22", category: "deceased_pledge", organ: "Cornea", hospital: aiims },
      { name: "Arjun Patel", email: "arjun@demo.com", password: "Donor@123", phone: "9812345678", bloodGroup: "A-", city: "Ahmedabad", state: "Gujarat", age: 35, gender: "male", dateOfBirth: "1989-03-15", category: "living", organ: "Liver", hospital: apollo },
    ];
    const donors = [];
    for (const d of donorData) {
      const u = await ensureUser({
        name: d.name,
        email: d.email,
        password: d.password,
        role: "donor",
        phone: d.phone,
        bloodGroup: d.bloodGroup,
        city: d.city,
        state: d.state,
        age: d.age,
      });
      let profile = await DonorProfile.findOne({ user: u._id });
      if (!profile)
        profile = await DonorProfile.create({
          user: u._id,
          fullName: d.name,
          dateOfBirth: new Date(d.dateOfBirth),
          gender: d.gender,
          bloodGroup: d.bloodGroup,
          city: d.city,
          state: d.state,
          preferredHospital: d.hospital._id,
        });
      donors.push({ user: u, profile, ...d });
    }
    log(`Donors ready (password for all: Donor@123)`);

    // Donor applications
    if ((await DonorApplication.countDocuments()) === 0) {
      for (const d of donors) {
        const app = await DonorApplication.create({
          referenceNumber: donorAppRef(),
          donor: d.user._id,
          donorProfile: d.profile._id,
          category: d.category,
          organ: d.organ,
          bloodGroup: d.user.bloodGroup,
          hospital: d.hospital._id,
          declarations: {
            voluntary: true,
            noFinancialInducement: true,
            understandsNotGuaranteed: true,
            consentsToMedicalScreening: true,
          },
          status: d.category === "living" ? "under_hospital_review" : "approved_for_next_stage",
          statusHistory: [
            { status: "submitted", changedBy: d.user._id },
            ...(d.category === "living"
              ? [{ status: "verification_pending", changedBy: d.user._id }, { status: "under_hospital_review", changedBy: d.user._id }]
              : [{ status: "verification_pending", changedBy: d.user._id }, { status: "approved_for_next_stage", changedBy: d.user._id }]),
          ],
        });
        d.app = app;
      }
      log("Donor applications created");
    }

    // -----------------------------------------------------------------------
    // 5. Recipients + profiles + waiting-list entries
    // -----------------------------------------------------------------------
    const recipientData = [
      { name: "John Mathew", email: "john@demo.com", password: "Patient@123", phone: "9988776655", bloodGroup: "O+", city: "Pune", state: "Maharashtra", age: 45, gender: "male", dateOfBirth: "1980-01-20", organ: "Kidney", hospital: apollo, priority: "urgent", diagnosis: "End-stage renal disease" },
      { name: "Fatima Sheikh", email: "fatima@demo.com", password: "Patient@123", phone: "9988776644", bloodGroup: "B+", city: "Noida", state: "Uttar Pradesh", age: 38, gender: "female", dateOfBirth: "1986-11-05", organ: "Liver", hospital: aiims, priority: "highly_urgent", diagnosis: "Cirrhosis" },
      { name: "Rajesh Verma", email: "rajesh@demo.com", password: "Patient@123", phone: "9988776633", bloodGroup: "A-", city: "Mumbai", state: "Maharashtra", age: 52, gender: "male", dateOfBirth: "1972-07-18", organ: "Kidney", hospital: apollo, priority: "routine", diagnosis: "Diabetic nephropathy" },
    ];
    const recipients = [];
    for (const r of recipientData) {
      const u = await ensureUser({
        name: r.name,
        email: r.email,
        password: r.password,
        role: "recipient",
        phone: r.phone,
        bloodGroup: r.bloodGroup,
        city: r.city,
        state: r.state,
        age: r.age,
      });
      let profile = await RecipientProfile.findOne({ user: u._id });
      if (!profile)
        profile = await RecipientProfile.create({
          user: u._id,
          fullName: r.name,
          dateOfBirth: new Date(r.dateOfBirth),
          gender: r.gender,
          bloodGroup: r.bloodGroup,
          city: r.city,
          state: r.state,
          requiredOrgan: r.organ,
          diagnosis: r.diagnosis,
          preferredHospital: r.hospital._id,
        });
      recipients.push({ user: u, profile, ...r });
    }
    log(`Recipients ready (password for all: Patient@123)`);

    // Waiting-list entries
    if ((await WaitingListEntry.countDocuments()) === 0) {
      for (const r of recipients) {
        const entry = await WaitingListEntry.create({
          registrationNumber: waitingListRef(),
          recipient: r.user._id,
          recipientProfile: r.profile._id,
          hospital: r.hospital._id,
          organ: r.organ,
          bloodGroup: r.user.bloodGroup,
          medicalPriority: r.priority,
          priorityScore: r.priority === "highly_urgent" ? 90 : r.priority === "urgent" ? 70 : 40,
          status: "listed",
          registeredAt: new Date(Date.now() - 30 * 86400000 * (recipients.indexOf(r) + 1)),
          statusHistory: [
            { status: "application_submitted", changedBy: r.user._id },
            { status: "hospital_verification", changedBy: r.user._id },
            { status: "medical_review", changedBy: r.user._id },
            { status: "eligible_for_listing", changedBy: r.user._id },
            { status: "listed", changedBy: r.user._id },
          ],
          clinicalNotes: `Diagnosis: ${r.diagnosis}. Awaiting suitable donor organ.`,
        });
        r.entry = entry;
      }
      log("Waiting-list entries created");
    }

    // -----------------------------------------------------------------------
    // 6. Allocation policy (default simulated policy per organ)
    // -----------------------------------------------------------------------
    if ((await AllocationPolicy.countDocuments()) === 0) {
      for (const organ of ["Kidney", "Liver", "Heart", "Lungs"]) {
        await AllocationPolicy.create({
          policyName: `Simulated Default Policy — ${organ}`,
          applicableOrgan: organ,
          jurisdiction: "national",
          effectiveDate: new Date(),
          isActive: true,
          priorityCriteria: {
            medicalUrgencyWeight: 40,
            waitingTimeWeight: 30,
            geographicProximityWeight: 20,
            paediatricPriorityWeight: 10,
          },
          compatibilityCriteria: { requireBloodGroupMatch: true, requireTissueTyping: false },
          geographicAllocationSequence: ["local", "regional", "national"],
          approvedBy: admin._id,
          version: 1,
          notes:
            "Academic simulated allocation policy for decision-support only. NOT an official NOTTO allocation.",
        });
      }
      log("Allocation policies seeded (simulated)");
    }

    // -----------------------------------------------------------------------
    // 7. A deceased donor case (in progress) + an organ offer + transplant case (completed)
    // -----------------------------------------------------------------------
    if ((await DeceasedDonorCase.countDocuments()) === 0) {
      await DeceasedDonorCase.create({
        caseId: deceasedCaseRef(),
        hospital: apollo._id,
        patientCode: "DDC-APOLLO-001",
        donorBloodGroup: "O+",
        ageBracket: "41-60",
        gender: "male",
        organsForDonation: ["Kidney", "Liver"],
        currentStage: "organ_offer_to_allocation_network",
        stageHistory: [
          { stage: "pledge_registered", changedBy: admin._id },
          { stage: "potential_donor_identified", changedBy: admin._id },
          { stage: "hospital_admission", changedBy: admin._id },
          { stage: "medical_evaluation", changedBy: admin._id },
          { stage: "brain_stem_death_determination", changedBy: admin._id },
          { stage: "statutory_medical_board_certification", changedBy: admin._id },
          { stage: "prior_authorisation_family_consent", changedBy: admin._id },
          { stage: "transplant_coordinator_documentation", changedBy: admin._id },
          { stage: "donor_medical_suitability", changedBy: admin._id },
          { stage: "organ_specific_assessment", changedBy: admin._id },
          { stage: "organ_retrieval_authorisation", changedBy: admin._id },
          { stage: "organ_offer_to_allocation_network", changedBy: admin._id },
        ],
        brainDeathCertifiedAt: new Date(Date.now() - 2 * 86400000),
        priorPledgeVerified: true,
        familyConsentObtained: true,
        status: "open",
        createdBy: admin._id,
      });
      log("Deceased donor case created");
    }

    if ((await TransplantCase.countDocuments()) === 0) {
      const john = recipients[0];
      await TransplantCase.create({
        caseId: `TC-DEMO-${Date.now().toString(36).toUpperCase()}`,
        organ: "Kidney",
        donorBloodGroup: "O+",
        recipient: john.user._id,
        recipientWaitingListEntry: john.entry?._id,
        hospital: apollo._id,
        status: "completed",
        scheduledDate: new Date(Date.now() - 10 * 86400000),
        completedDate: new Date(Date.now() - 8 * 86400000),
        assignedSurgeon: "Dr. Arjun Mehta",
        statusHistory: [
          { status: "initiated", changedBy: admin._id },
          { status: "under_verification", changedBy: admin._id },
          { status: "under_medical_review", changedBy: admin._id },
          { status: "awaiting_authorisation", changedBy: admin._id },
          { status: "allocation_pending", changedBy: admin._id },
          { status: "offer_sent", changedBy: admin._id },
          { status: "offer_accepted", changedBy: admin._id },
          { status: "logistics_in_progress", changedBy: admin._id },
          { status: "scheduled", changedBy: admin._id },
          { status: "completed", changedBy: admin._id },
        ],
        createdBy: admin._id,
      });
      log("Completed transplant case (demo) created");
    }

    // -----------------------------------------------------------------------
    // 8. A grievance
    // -----------------------------------------------------------------------
    if ((await Grievance.countDocuments()) === 0) {
      await Grievance.create({
        complaintId: `GRV-${Date.now().toString(36).toUpperCase()}`,
        submittedBy: recipients[0].user._id,
        category: "hospital_related",
        subject: "Difficulty reaching coordinator",
        description: "I tried contacting the transplant coordinator but could not get a response for two days.",
        againstHospital: apollo._id,
        priority: "medium",
        status: "submitted",
        history: [{ status: "submitted", changedBy: recipients[0].user._id }],
      });
      log("Demo grievance created");
    }

    // -----------------------------------------------------------------------
    // 9. Welcome notification for admin
    // -----------------------------------------------------------------------
    if ((await Notification.countDocuments()) === 0) {
      await Notification.create({
        recipient: admin._id,
        type: "account_registration",
        title: "LifeLink demonstration environment ready",
        message:
          "Demo accounts have been created. See README.md for credentials.",
        link: "/admin",
      });
    }

    log("\n========================================");
    log("Seeding complete!");
    log("Demo logins (password in brackets):");
    log("  Super admin   : admin@lifelink.com      [Admin@123]");
    log("  Hospital admin: apollo.admin@demo.com   [Hospital@123]");
    log("  Coordinator   : priya.coord@demo.com     [Hospital@123]");
    log("  Medical officer: arjun.doc@demo.com      [Hospital@123]");
    log("  Donor         : ramesh@demo.com           [Donor@123]");
    log("  Recipient     : john@demo.com             [Patient@123]");
    log("========================================\n");
    process.exit();
  } catch (err) {
    console.error("Seed error:", err);
    process.exit(1);
  }
};

seed();
