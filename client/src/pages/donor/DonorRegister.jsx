import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import { Loading, ErrorBox } from "../../components/Loading";
import { ORGANS, BLOOD_GROUPS, ORGAN_STYLES } from "../../lib/constants";

// DonorRegister — form to submit a LIVING donor application.
// Posts to /api/donor-applications with category:"living".
// All four declarations must be checked before the form can be submitted.
export default function DonorRegister() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [hospitals, setHospitals] = useState([]);
  const [success, setSuccess] = useState(null); // { referenceNumber, organ }

  const [form, setForm] = useState({
    organ: "",
    bloodGroup: "",
    hospital: "",
    recipientRelationship: "",
    declarations: {
      voluntary: false,
      noFinancialInducement: false,
      understandsNotGuaranteed: false,
      consentsToMedicalScreening: false,
    },
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleDecl = (k) =>
    setForm((f) => ({
      ...f,
      declarations: { ...f.declarations, [k]: !f.declarations[k] },
    }));

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/hospitals/approved");
        if (cancelled) return;
        setHospitals(data || []);
      } catch (err) {
        if (!cancelled)
          setError(err.response?.data?.message || "Failed to load hospital list");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const allDeclarationsChecked = Object.values(form.declarations).every(Boolean);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.organ || !form.bloodGroup || !form.hospital) {
      setError("Please select organ, blood group and hospital.");
      return;
    }
    if (!allDeclarationsChecked) {
      setError("You must tick all four declarations to proceed.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        category: "living",
        organ: form.organ,
        bloodGroup: form.bloodGroup,
        hospital: form.hospital,
        recipientRelationship: form.recipientRelationship,
        declarations: form.declarations,
      };
      const { data } = await api.post("/donor-applications", payload);
      setSuccess({
        referenceNumber: data.referenceNumber,
        organ: data.organ,
      });
      // Reset form for any future submissions.
      setForm({
        organ: "",
        bloodGroup: "",
        hospital: "",
        recipientRelationship: "",
        declarations: {
          voluntary: false,
          noFinancialInducement: false,
          understandsNotGuaranteed: false,
          consentsToMedicalScreening: false,
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return (
      <DashboardLayout
        title="Donation Registration"
        subtitle="Submit a living donor application"
      >
        <Loading label="Loading form..." />
      </DashboardLayout>
    );

  return (
    <DashboardLayout
      title="Donation Registration"
      subtitle="Submit a living donor application"
      actions={
        <Link to="/donor/applications" className="btn-secondary">
          View My Applications
        </Link>
      }
    >
      {/* Important eligibility notice */}
      <div className="card p-5 mb-6 bg-gradient-to-br from-amber-50 to-orange-50 border-amber-100">
        <div className="flex items-start gap-3">
          <p className="text-2xl">⚠️</p>
          <div className="text-sm">
            <p className="font-bold text-amber-900">
              Registration is not a guarantee of eligibility
            </p>
            <p className="text-amber-800 mt-1">
              Submitting this application expresses your intent to be evaluated
              as a living donor. It does not guarantee that you will be accepted.
              You must still complete identity verification, medical screening,
              psychological assessment, independent donor counselling,
              compatibility testing and statutory authorisation by the hospital
              committee before any procedure is scheduled.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="card p-4 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Success banner */}
      {success && (
        <div className="card p-6 mb-6 bg-emerald-50 border-emerald-100">
          <div className="flex items-start gap-3">
            <p className="text-3xl">✅</p>
            <div className="text-sm">
              <p className="font-bold text-emerald-900">
                Application submitted successfully!
              </p>
              <p className="text-emerald-800 mt-1">
                Your <strong>{success.organ}</strong> living donor application
                has been registered with reference number{" "}
                <span className="font-mono font-bold">
                  {success.referenceNumber}
                </span>
                . Please keep this reference for future correspondence. The
                hospital will contact you for the next steps.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/donor/applications" className="btn-primary">
                  Track Application
                </Link>
                <Link to="/donor/documents" className="btn-secondary">
                  Upload Documents
                </Link>
                <button
                  className="btn-secondary"
                  onClick={() => setSuccess(null)}
                >
                  Submit Another
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={submit} className="space-y-6">
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Donation Details
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Organ to donate *</label>
              <select
                className="input"
                value={form.organ}
                onChange={(e) => set("organ", e.target.value)}
                required
              >
                <option value="">Select organ</option>
                {ORGANS.map((o) => (
                  <option key={o} value={o}>
                    {ORGAN_STYLES[o]?.emoji || "🩺"} {o}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Your blood group *</label>
              <select
                className="input"
                value={form.bloodGroup}
                onChange={(e) => set("bloodGroup", e.target.value)}
                required
              >
                <option value="">Select blood group</option>
                {BLOOD_GROUPS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="label">Preferred transplant hospital *</label>
              <select
                className="input"
                value={form.hospital}
                onChange={(e) => set("hospital", e.target.value)}
                required
              >
                <option value="">Select hospital</option>
                {hospitals.map((h) => (
                  <option key={h._id} value={h._id}>
                    {h.name} — {h.city}, {h.state}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-400 mt-1">
                Only approved transplant centres are listed. If your preferred
                hospital is not shown, it may not yet be verified by LifeLink.
              </p>
            </div>
            <div className="md:col-span-2">
              <label className="label">
                Relationship to intended recipient (optional)
              </label>
              <input
                className="input"
                value={form.recipientRelationship}
                onChange={(e) => set("recipientRelationship", e.target.value)}
                placeholder="e.g. Brother, Spouse — leave blank for altruistic donation"
              />
              <p className="text-xs text-slate-400 mt-1">
                Near-relative donations follow a different statutory path than
                non-directed altruistic donations.
              </p>
            </div>
          </div>
        </section>

        {/* Declarations */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            Declarations
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            These declarations are an expression of your intent and are not a
            substitute for the legally required consent, which will be recorded
            separately by an authorised person at the hospital.
          </p>
          <div className="space-y-3">
            {[
              {
                key: "voluntary",
                label:
                  "I am offering to donate voluntarily, of my own free will, without any coercion or pressure from any person.",
              },
              {
                key: "noFinancialInducement",
                label:
                  "I have not been offered, and I am not accepting, any financial payment or other inducement in exchange for the organ.",
              },
              {
                key: "understandsNotGuaranteed",
                label:
                  "I understand that submitting this application does not guarantee that I will be accepted as a donor or that a transplant will take place.",
              },
              {
                key: "consentsToMedicalScreening",
                label:
                  "I consent to undergo the medical, psychological and laboratory screening required to assess my suitability as a donor.",
              },
            ].map((d) => (
              <label
                key={d.key}
                className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  className="mt-1 w-4 h-4 accent-teal-600"
                  checked={form.declarations[d.key]}
                  onChange={() => toggleDecl(d.key)}
                />
                <span className="text-sm text-slate-700">{d.label}</span>
              </label>
            ))}
          </div>
          {!allDeclarationsChecked && (
            <p className="text-xs text-amber-700 mt-3">
              All four declarations must be ticked to submit the application.
            </p>
          )}
        </section>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting || !allDeclarationsChecked}
            className="btn-primary disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Submit Application"}
          </button>
          <Link to="/donor" className="btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </DashboardLayout>
  );
}
