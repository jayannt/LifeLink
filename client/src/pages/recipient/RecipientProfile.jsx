import { useEffect, useState } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import { Loading, ErrorBox } from "../../components/Loading";
import { BLOOD_GROUPS, ORGANS, ORGAN_STYLES, prettify } from "../../lib/constants";

// RecipientProfile — view & edit the recipient's patient profile.
// Loaded from GET /api/recipients/profile and saved with PUT /api/recipients/profile.
// The preferred hospital dropdown is populated from /api/hospitals/approved.
export default function RecipientProfile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [hospitals, setHospitals] = useState([]);

  const emptyForm = {
    fullName: "",
    dateOfBirth: "",
    gender: "undisclosed",
    bloodGroup: "",
    address: "",
    state: "",
    city: "",
    pincode: "",
    requiredOrgan: "",
    diagnosis: "",
    medicalHistory: "",
    treatingDoctor: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    preferredHospital: "",
  };
  const [form, setForm] = useState(emptyForm);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        // Fetch the profile and the approved hospital list in parallel.
        const [profileRes, hospRes] = await Promise.all([
          api.get("/recipients/profile"),
          api.get("/hospitals/approved"),
        ]);
        if (cancelled) return;
        const p = profileRes.data;
        // Normalise dateOfBirth for <input type="date"> (yyyy-mm-dd).
        const dob = p.dateOfBirth
          ? new Date(p.dateOfBirth).toISOString().slice(0, 10)
          : "";
        setForm({
          fullName: p.fullName || "",
          dateOfBirth: dob,
          gender: p.gender || "undisclosed",
          bloodGroup: p.bloodGroup || "",
          address: p.address || "",
          state: p.state || "",
          city: p.city || "",
          pincode: p.pincode || "",
          requiredOrgan: p.requiredOrgan || "",
          diagnosis: p.diagnosis || "",
          medicalHistory: p.medicalHistory || "",
          treatingDoctor: p.treatingDoctor || "",
          emergencyContactName: p.emergencyContactName || "",
          emergencyContactPhone: p.emergencyContactPhone || "",
          preferredHospital: p.preferredHospital?._id || p.preferredHospital || "",
        });
        setHospitals(hospRes.data || []);
      } catch (err) {
        if (!cancelled) {
          // A 404 means the profile hasn't been created yet — the form will
          // create it via upsert on save. Still need the hospitals list.
          if (err.response?.status === 404) {
            try {
              const hospRes = await api.get("/hospitals/approved");
              if (cancelled) return;
              setHospitals(hospRes.data || []);
            } catch {
              /* ignore */
            }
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

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        ...form,
        // Strip empty preferredHospital so the backend keeps the default null.
        preferredHospital: form.preferredHospital || null,
      };
      const { data } = await api.put("/recipients/profile", payload);
      // Restore preferredHospital display value if backend populates it.
      const ph = data.preferredHospital?._id || data.preferredHospital || "";
      setForm((f) => ({ ...f, preferredHospital: ph }));
      setSuccess("Profile saved successfully.");
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <DashboardLayout title="Patient Profile">
        <Loading label="Loading profile..." />
      </DashboardLayout>
    );
  if (error)
    return (
      <DashboardLayout title="Patient Profile">
        <ErrorBox message={error} />
      </DashboardLayout>
    );

  return (
    <DashboardLayout
      title="Patient Profile"
      subtitle="Keep your personal, medical and emergency contact details up to date — these are required before you can be listed for transplant."
      actions={null}
    >
      {success && (
        <div className="card p-4 mb-4 bg-emerald-50 border-emerald-100 text-sm text-emerald-700">
          ✅ {success}
        </div>
      )}

      <form onSubmit={submit} className="space-y-6">
        {/* Personal details */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Personal Details
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Full name *</label>
              <input
                className="input"
                value={form.fullName}
                onChange={(e) => set("fullName", e.target.value)}
                required
                placeholder="As per government ID"
              />
            </div>
            <div>
              <label className="label">Date of birth *</label>
              <input
                type="date"
                className="input"
                value={form.dateOfBirth}
                onChange={(e) => set("dateOfBirth", e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Gender</label>
              <select
                className="input"
                value={form.gender}
                onChange={(e) => set("gender", e.target.value)}
              >
                {["male", "female", "other", "undisclosed"].map((g) => (
                  <option key={g} value={g}>
                    {prettify(g)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Blood group *</label>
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
              <label className="label">Residential address</label>
              <textarea
                className="input"
                rows={3}
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
                placeholder="House no, street, locality"
              />
            </div>
            <div>
              <label className="label">State</label>
              <input
                className="input"
                value={form.state}
                onChange={(e) => set("state", e.target.value)}
                placeholder="e.g. Tamil Nadu"
              />
            </div>
            <div>
              <label className="label">City</label>
              <input
                className="input"
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
                placeholder="e.g. Chennai"
              />
            </div>
            <div>
              <label className="label">Pincode</label>
              <input
                className="input"
                value={form.pincode}
                onChange={(e) => set("pincode", e.target.value)}
                placeholder="6-digit PIN"
              />
            </div>
          </div>
        </section>

        {/* Medical details */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Medical Details
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Required organ *</label>
              <select
                className="input"
                value={form.requiredOrgan}
                onChange={(e) => set("requiredOrgan", e.target.value)}
                required
              >
                <option value="">Select organ</option>
                {ORGANS.map((o) => (
                  <option key={o} value={o}>
                    {ORGAN_STYLES[o]?.emoji || "🩺"} {o}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-400 mt-1">
                The organ you are being evaluated for. This can only be changed
                by editing your profile.
              </p>
            </div>
            <div>
              <label className="label">Preferred hospital *</label>
              <select
                className="input"
                value={form.preferredHospital}
                onChange={(e) => set("preferredHospital", e.target.value)}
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
                Only approved transplant centres are listed. Your registration
                will be submitted to this hospital.
              </p>
            </div>
            <div className="md:col-span-2">
              <label className="label">Diagnosis</label>
              <textarea
                className="input"
                rows={3}
                value={form.diagnosis}
                onChange={(e) => set("diagnosis", e.target.value)}
                placeholder="Primary diagnosis / condition requiring transplant"
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">Medical history</label>
              <textarea
                className="input"
                rows={4}
                value={form.medicalHistory}
                onChange={(e) => set("medicalHistory", e.target.value)}
                placeholder="Relevant past medical history, treatments, comorbidities"
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">Treating doctor</label>
              <input
                className="input"
                value={form.treatingDoctor}
                onChange={(e) => set("treatingDoctor", e.target.value)}
                placeholder="Name of your primary treating physician / nephrologist / hepatologist"
              />
            </div>
          </div>
        </section>

        {/* Emergency contact */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Emergency Contact
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Contact name</label>
              <input
                className="input"
                value={form.emergencyContactName}
                onChange={(e) => set("emergencyContactName", e.target.value)}
                placeholder="Full name"
              />
            </div>
            <div>
              <label className="label">Contact phone</label>
              <input
                className="input"
                value={form.emergencyContactPhone}
                onChange={(e) => set("emergencyContactPhone", e.target.value)}
                placeholder="10-digit mobile"
              />
            </div>
          </div>
        </section>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">
            {saving ? "Saving..." : "Save Profile"}
          </button>
          <button
            type="button"
            onClick={() => setForm(emptyForm)}
            className="btn-secondary"
          >
            Reset
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
