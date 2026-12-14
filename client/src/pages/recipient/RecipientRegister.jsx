import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import EmptyState from "../../components/EmptyState";
import { Loading, ErrorBox } from "../../components/Loading";
import { ORGAN_STYLES } from "../../lib/constants";

// RecipientRegister — submit a transplant registration. The backend creates a
// WaitingListEntry from the recipient's profile data, so no organ/hospital
// fields are required here — only an optional clinicalNotes textarea and a
// declaration. We first check that the profile is complete (preferredHospital
// and requiredOrgan set); if not, we block the form and link to the profile.
export default function RecipientRegister() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [profile, setProfile] = useState(null);
  const [success, setSuccess] = useState(null); // { registrationNumber, organ, hospital }

  const [clinicalNotes, setClinicalNotes] = useState("");
  const [declaration, setDeclaration] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/recipients/profile");
        if (cancelled) return;
        setProfile(data);
      } catch (err) {
        if (!cancelled) {
          if (err.response?.status === 404) {
            // Profile not yet created — treat as incomplete.
            setProfile(null);
          } else {
            setError(err.response?.data?.message || "Failed to load profile");
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const profileComplete =
    profile && profile.preferredHospital && profile.requiredOrgan;

  const hospitalName =
    profile?.preferredHospital?.name ||
    (profile?.preferredHospital ? "Selected hospital" : "—");

  const submit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!declaration) {
      setFormError("You must accept the declaration to submit your registration.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {};
      if (clinicalNotes.trim()) payload.clinicalNotes = clinicalNotes.trim();
      const { data } = await api.post("/recipients/register", payload);
      setSuccess({
        registrationNumber: data.registrationNumber,
        organ: data.organ || profile?.requiredOrgan,
        hospital: data.hospital?.name || hospitalName,
      });
      // Reset form for any future submissions.
      setClinicalNotes("");
      setDeclaration(false);
    } catch (err) {
      setFormError(err.response?.data?.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return (
      <DashboardLayout
        title="Register for Transplant"
        subtitle="Submit a transplant registration to your preferred hospital"
      >
        <Loading label="Loading form..." />
      </DashboardLayout>
    );
  if (error)
    return (
      <DashboardLayout
        title="Register for Transplant"
        subtitle="Submit a transplant registration to your preferred hospital"
      >
        <ErrorBox message={error} />
      </DashboardLayout>
    );

  // Profile incomplete warning — block submission until profile is updated.
  if (!profileComplete) {
    return (
      <DashboardLayout
        title="Register for Transplant"
        subtitle="Submit a transplant registration to your preferred hospital"
        actions={
          <Link to="/recipient/waiting-list" className="btn-secondary">
            View Waiting-list
          </Link>
        }
      >
        <div className="card p-6 bg-gradient-to-br from-amber-50 to-orange-50 border-amber-100">
          <div className="flex items-start gap-3">
            <p className="text-2xl">⚠️</p>
            <div className="text-sm">
              <p className="font-bold text-amber-900">
                Complete your patient profile first
              </p>
              <p className="text-amber-800 mt-1">
                Before you can register for a transplant, your patient profile
                must include your <strong>required organ</strong> and your{" "}
                <strong>preferred hospital</strong>. These are used to create
                your waiting-list entry.
              </p>
              <Link to="/recipient/profile" className="btn-primary mt-4 inline-flex">
                Complete Patient Profile →
              </Link>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const style = ORGAN_STYLES[profile.requiredOrgan] || {
    emoji: "🩺",
    color: "from-slate-400 to-slate-500",
  };

  return (
    <DashboardLayout
      title="Register for Transplant"
      subtitle="Submit a transplant registration to your preferred hospital"
      actions={
        <Link to="/recipient/waiting-list" className="btn-secondary">
          View Waiting-list
        </Link>
      }
    >
      {/* Important eligibility notice */}
      <div className="card p-5 mb-6 bg-gradient-to-br from-amber-50 to-orange-50 border-amber-100">
        <div className="flex items-start gap-3">
          <p className="text-2xl">⚠️</p>
          <div className="text-sm">
            <p className="font-bold text-amber-900">
              Registration does not guarantee a transplant
            </p>
            <p className="text-amber-800 mt-1">
              Submitting a registration does NOT guarantee a transplant or a
              specific waiting-list position. Only authorised professionals can
              update your status. Allocation is based on clinical urgency,
              compatibility and statutory policy.
            </p>
          </div>
        </div>
      </div>

      {/* Success banner */}
      {success && (
        <div className="card p-6 mb-6 bg-emerald-50 border-emerald-100">
          <div className="flex items-start gap-3">
            <p className="text-3xl">✅</p>
            <div className="text-sm">
              <p className="font-bold text-emerald-900">
                Registration submitted successfully!
              </p>
              <p className="text-emerald-800 mt-1">
                Your <strong>{success.organ}</strong> transplant registration
                has been submitted to{" "}
                <strong>{success.hospital}</strong> with registration number{" "}
                <span className="font-mono font-bold">
                  {success.registrationNumber}
                </span>
                . Please keep this reference for future correspondence. The
                hospital will review your case and update your status.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/recipient/waiting-list" className="btn-primary">
                  View Waiting-list Status
                </Link>
                <Link to="/recipient/documents" className="btn-secondary">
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

      {formError && (
        <div className="card p-4 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {formError}
        </div>
      )}

      <form onSubmit={submit} className="space-y-6">
        {/* Read-only confirmation of profile details */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            Confirm Registration Details
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            These details are taken from your patient profile. To change them,
            update your profile first.
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-400 uppercase font-semibold">
                Required organ
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span
                  className={`w-9 h-9 rounded-lg bg-gradient-to-br ${style.color} flex items-center justify-center text-lg`}
                >
                  {style.emoji}
                </span>
                <p className="font-bold text-slate-900">
                  {profile.requiredOrgan}
                </p>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-400 uppercase font-semibold">
                Preferred hospital
              </p>
              <p className="font-bold text-slate-900 mt-2">{hospitalName}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {profile.preferredHospital?.city}
                {profile.preferredHospital?.city && profile.preferredHospital?.state ? ", " : ""}
                {profile.preferredHospital?.state}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-400 uppercase font-semibold">
                Blood group
              </p>
              <p className="font-bold text-rose-600 mt-2">
                {profile.bloodGroup || "—"}
              </p>
            </div>
          </div>
        </section>

        {/* Clinical notes */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Clinical Notes (optional)
          </h2>
          <label className="label">
            Anything the transplant team should know right now
          </label>
          <textarea
            className="input"
            rows={4}
            value={clinicalNotes}
            onChange={(e) => setClinicalNotes(e.target.value)}
            placeholder="e.g. Recent change in condition, current medications, scheduling constraints"
          />
          <p className="text-xs text-slate-400 mt-1">
            These notes are visible to the hospital team reviewing your case.
            You can also upload supporting documents separately.
          </p>
        </section>

        {/* Declaration */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Declaration
          </h2>
          <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1 w-4 h-4 accent-teal-600"
              checked={declaration}
              onChange={(e) => setDeclaration(e.target.checked)}
            />
            <span className="text-sm text-slate-700">
              I understand that submitting this registration is a request to be
              evaluated for transplant listing at the selected hospital. It does
              not guarantee that I will be listed, that an organ will be
              allocated to me, or that a transplant will take place. I will not
              attempt to contact donors directly or influence allocation. My
              waiting-list priority will be determined solely by authorised
              medical professionals.
            </span>
          </label>
          {!declaration && (
            <p className="text-xs text-amber-700 mt-3">
              You must accept the declaration to submit your registration.
            </p>
          )}
        </section>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting || !declaration}
            className="btn-primary disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Submit Registration"}
          </button>
          <Link to="/recipient" className="btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </DashboardLayout>
  );
}
