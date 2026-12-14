import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import { Loading, ErrorBox } from "../../components/Loading";
import { ORGANS, ORGAN_STYLES, BLOOD_GROUPS } from "../../lib/constants";

// DonorPledge — register intent to donate organs AFTER DEATH.
// Posts to /api/donor-applications with category:"deceased_pledge".
//
// Backend schema: DonorApplication.organ is a single String, and only one
// active deceased_pledge application is permitted per donor. To honour the
// "pledge multiple organs" UX, the donor ticks any number of organs here;
// the first ticked organ becomes the primary `organ`, and the full pledged
// list is preserved in the `recipientRelationship` notes field.
export default function DonorPledge() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [hospitals, setHospitals] = useState([]);
  const [success, setSuccess] = useState(null); // { referenceNumber }

  const [form, setForm] = useState({
    organs: [], // array of selected organ names
    bloodGroup: "",
    hospital: "",
    declarations: {
      voluntary: false,
      noFinancialInducement: false,
      understandsNotGuaranteed: false,
      consentsToMedicalScreening: false,
    },
  });

  const toggleOrgan = (organ) =>
    setForm((f) => {
      const exists = f.organs.includes(organ);
      return {
        ...f,
        organs: exists
          ? f.organs.filter((o) => o !== organ)
          : [...f.organs, organ],
      };
    });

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
  const atLeastOneOrgan = form.organs.length > 0;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!atLeastOneOrgan) {
      setError("Please select at least one organ to pledge.");
      return;
    }
    if (!form.bloodGroup) {
      setError("Please select your blood group.");
      return;
    }
    if (!form.hospital) {
      setError("Please select a preferred hospital.");
      return;
    }
    if (!allDeclarationsChecked) {
      setError("You must tick all four declarations to proceed.");
      return;
    }
    setSubmitting(true);
    try {
      // Primary organ = first selected; remaining organs recorded in the
      // freeform `recipientRelationship` field as additional pledged organs.
      const [primaryOrgan, ...rest] = form.organs;
      const additionalNote =
        rest.length > 0
          ? `Deceased pledge — additional pledged organs: ${rest.join(", ")}`
          : "";
      const payload = {
        category: "deceased_pledge",
        organ: primaryOrgan,
        bloodGroup: form.bloodGroup,
        hospital: form.hospital,
        recipientRelationship: additionalNote,
        declarations: form.declarations,
      };
      const { data } = await api.post("/donor-applications", payload);
      setSuccess({
        referenceNumber: data.referenceNumber,
        organs: form.organs,
      });
      setForm({
        organs: [],
        bloodGroup: "",
        hospital: "",
        declarations: {
          voluntary: false,
          noFinancialInducement: false,
          understandsNotGuaranteed: false,
          consentsToMedicalScreening: false,
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || "Pledge submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return (
      <DashboardLayout
        title="Deceased Donation Pledge"
        subtitle="Register your intent to donate organs after death"
      >
        <Loading label="Loading form..." />
      </DashboardLayout>
    );

  return (
    <DashboardLayout
      title="Deceased Donation Pledge"
      subtitle="Register your intent to donate organs after death"
      actions={
        <Link to="/donor/applications" className="btn-secondary">
          View My Applications
        </Link>
      }
    >
      {/* Big warning box */}
      <div className="card p-5 mb-6 bg-gradient-to-br from-rose-50 to-red-50 border-rose-100">
        <div className="flex items-start gap-3">
          <p className="text-2xl">🚨</p>
          <div className="text-sm">
            <p className="font-bold text-rose-900">
              This pledge is an expression of intent — not an authorisation for
              organ removal.
            </p>
            <p className="text-rose-800 mt-1">
              A deceased donor pledge is an expression of intent, not an
              automatically executable organ removal authorisation. Actual
              organ retrieval requires brain-stem death certification and
              family consent by authorised hospital personnel. Your family /
              next of kin will always be consulted before any organ is
              retrieved, regardless of this pledge.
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
            <p className="text-3xl">🕯️</p>
            <div className="text-sm">
              <p className="font-bold text-emerald-900">
                Pledge registered successfully.
              </p>
              <p className="text-emerald-800 mt-1">
                Thank you for your gift. Your intent to donate{" "}
                <strong>{success.organs.join(", ")}</strong> after death has
                been recorded with reference number{" "}
                <span className="font-mono font-bold">
                  {success.referenceNumber}
                </span>
                . Please inform your family of this pledge so they are aware of
                your wishes. Actual retrieval will still require brain-stem
                death certification and family consent at the relevant time.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/donor/applications" className="btn-primary">
                  Track Pledge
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
        {/* Organ selection */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            Organs to Pledge
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Select all organs you would like to donate after death. The first
            selected becomes the primary recorded organ; the others are
            preserved as additional pledged organs on the application.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {ORGANS.map((organ) => {
              const checked = form.organs.includes(organ);
              const style = ORGAN_STYLES[organ] || {
                emoji: "🩺",
                color: "from-slate-300 to-slate-400",
              };
              return (
                <label
                  key={organ}
                  className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition ${
                    checked
                      ? "border-teal-500 bg-teal-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-teal-600"
                    checked={checked}
                    onChange={() => toggleOrgan(organ)}
                  />
                  <span className="text-lg">{style.emoji}</span>
                  <span className="text-sm font-medium text-slate-800">
                    {organ}
                  </span>
                </label>
              );
            })}
          </div>
          {!atLeastOneOrgan && (
            <p className="text-xs text-amber-700 mt-3">
              Please select at least one organ to pledge.
            </p>
          )}
        </section>

        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Personal Details
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Your blood group *</label>
              <select
                className="input"
                value={form.bloodGroup}
                onChange={(e) =>
                  setForm((f) => ({ ...f, bloodGroup: e.target.value }))
                }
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
            <div>
              <label className="label">Preferred retrieval hospital *</label>
              <select
                className="input"
                value={form.hospital}
                onChange={(e) =>
                  setForm((f) => ({ ...f, hospital: e.target.value }))
                }
                required
              >
                <option value="">Select hospital</option>
                {hospitals.map((h) => (
                  <option key={h._id} value={h._id}>
                    {h.name} — {h.city}, {h.state}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Declarations */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            Declarations
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            These declarations record your intent. They are not a substitute
            for the consent that will be obtained from your family at the
            appropriate time by authorised hospital personnel.
          </p>
          <div className="space-y-3">
            {[
              {
                key: "voluntary",
                label:
                  "I am making this pledge voluntarily, of my own free will, without any coercion.",
              },
              {
                key: "noFinancialInducement",
                label:
                  "No financial payment or other inducement has been offered to me or accepted by me in connection with this pledge.",
              },
              {
                key: "understandsNotGuaranteed",
                label:
                  "I understand that this pledge is an expression of intent only, and that actual organ retrieval will require brain-stem death certification and family consent.",
              },
              {
                key: "consentsToMedicalScreening",
                label:
                  "I consent to my medical history being reviewed for donor suitability assessment in the event of my death.",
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
              All four declarations must be ticked to submit the pledge.
            </p>
          )}
        </section>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting || !allDeclarationsChecked || !atLeastOneOrgan}
            className="btn-primary disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Register Pledge"}
          </button>
          <Link to="/donor" className="btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </DashboardLayout>
  );
}
