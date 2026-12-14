export default function About() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-extrabold">About LifeLink</h1>
      <p className="text-slate-500 mt-2">An academic MCA major project.</p>

      <div className="mt-8 space-y-4 text-slate-700 leading-relaxed">
        <p>
          LifeLink is a comprehensive, hospital-integrated Organ Donation and
          Transplant Management System built as an MCA major-project prototype.
          It simulates the legal, medical, administrative, ethical, and
          operational workflow of organ donation and transplantation as
          practised under the Transplantation of Human Organs and Tissues Act
          (THOTA), 1994 and the 2014 Rules.
        </p>
        <p>
          Unlike a basic donor-recipient matching app, LifeLink enforces a
          centralised, controlled workflow. Donors and recipients never
          transact directly. Every donation and transplant goes through
          verified hospitals, authorised medical professionals, transplant
          coordinators, consent verification, and an auditable allocation
          process.
        </p>
        <p>
          The system supports multiple roles — Super Admin, Hospital
          Administrator, Transplant Coordinator, Medical Officer, Verification
          Officer, Allocation Officer, Donor, and Recipient — with role-based
          access control enforced on the backend.
        </p>
      </div>

      <div className="mt-8 card p-6">
        <h2 className="font-bold text-slate-800">Tech Stack</h2>
        <ul className="mt-2 text-sm text-slate-600 space-y-1">
          <li>• Frontend: React.js, Vite, Tailwind CSS, React Router DOM, Axios</li>
          <li>• Backend: Node.js, Express.js</li>
          <li>• Database: MongoDB, Mongoose</li>
          <li>• Authentication: JWT, bcryptjs</li>
        </ul>
      </div>

      <div className="mt-6 card p-6 bg-amber-50 border-amber-100">
        <h2 className="font-bold text-amber-800">Disclaimer</h2>
        <p className="text-sm text-amber-700 mt-1">
          LifeLink is an academic decision-support prototype. It is not a
          government-authorised transplant allocation network and does not
          claim official integration with NOTTO, SOTTO, ROTTO, or any
          government registry. The allocation engine produces decision-support
          output only; final allocation decisions remain with the authorised
          allocation authority and medical professionals.
        </p>
      </div>
    </div>
  );
}
