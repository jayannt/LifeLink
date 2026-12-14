export default function Privacy() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 prose prose-slate">
      <h1 className="text-3xl font-extrabold">Privacy Policy</h1>
      <div className="mt-6 space-y-4 text-slate-700 text-sm leading-relaxed">
        <p>
          LifeLink treats donor and recipient personal and medical information
          as strictly confidential. This policy summarises how the platform
          handles data.
        </p>
        <h2 className="text-lg font-bold mt-6">Data Minimisation</h2>
        <p>
          The platform collects only the information necessary for the organ
          donation and transplant workflow. Clinical data is stored separately
          from general account information.
        </p>
        <h2 className="text-lg font-bold mt-6">Field-Level Access Control</h2>
        <p>
          Donor and recipient personal details are never exposed through public
          APIs. Recipients cannot see donor identities, contact details, or
          medical records. Donors cannot see recipient identities. Hospital
          staff access only the information authorised for their institution
          and role.
        </p>
        <h2 className="text-lg font-bold mt-6">Document Storage</h2>
        <p>
          Uploaded documents are stored in a private directory that is never
          served statically by the frontend. Downloads are gated by an
          authenticated, authorised route and every access is recorded in an
          audit trail.
        </p>
        <h2 className="text-lg font-bold mt-6">Audit Logging</h2>
        <p>
          Sensitive operations — login attempts, role changes, document access,
          consent updates, allocation decisions, and transplant status changes —
          are recorded in a permanent, append-only audit log.
        </p>
        <h2 className="text-lg font-bold mt-6">Account Deactivation</h2>
        <p>
          Users may request account deactivation. Medical records are retained
          according to applicable legal retention requirements.
        </p>
        <h2 className="text-lg font-bold mt-6">Breach Reporting</h2>
        <p>
          Suspected privacy breaches can be reported through the Grievance
          module and are escalated to the appropriate authorised authority.
        </p>
      </div>
    </div>
  );
}
