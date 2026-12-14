import { useEffect, useState } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatusBadge from "../../components/StatusBadge";
import { Loading, ErrorBox } from "../../components/Loading";
import { useAuth } from "../../context/AuthContext";
import { ORGANS, prettify } from "../../lib/constants";

// HospitalProfile — view & edit the hospital's own profile. The hospital
// status and registration number are read-only (admin-managed); all other
// institutional, contact and registration fields are editable by hospital_admin.
export default function HospitalProfile() {
  const { user } = useAuth();
  const hospitalId = user?.hospital?._id;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [hospital, setHospital] = useState(null);

  const emptyForm = {
    name: "",
    address: "",
    state: "",
    district: "",
    city: "",
    pincode: "",
    officialEmail: "",
    contactNumber: "",
    website: "",
    thotaRegistration: "",
    transplantCentreRegistration: "",
    retrievalCentreDetails: "",
    approvedOrganCategories: [],
    institutionalHeadName: "",
    institutionalHeadDesignation: "",
    authorisedRepresentativeName: "",
    authorisedRepresentativePhone: "",
    registrationExpiry: "",
    renewalDueDate: "",
  };
  const [form, setForm] = useState(emptyForm);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // Convert ISO date string -> yyyy-mm-dd for <input type="date">.
  const toDateInput = (s) =>
    s ? new Date(s).toISOString().slice(0, 10) : "";

  useEffect(() => {
    if (!hospitalId) {
      setError("No hospital is linked to your account.");
      setLoading(false);
      return;
    }
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get(`/hospitals/${hospitalId}`);
        if (cancelled) return;
        setHospital(data);
        setForm({
          name: data.name || "",
          address: data.address || "",
          state: data.state || "",
          district: data.district || "",
          city: data.city || "",
          pincode: data.pincode || "",
          officialEmail: data.officialEmail || "",
          contactNumber: data.contactNumber || "",
          website: data.website || "",
          thotaRegistration:
            typeof data.thotaRegistration === "string"
              ? data.thotaRegistration
              : data.thotaRegistration?.number || "",
          transplantCentreRegistration:
            typeof data.transplantCentreRegistration === "string"
              ? data.transplantCentreRegistration
              : data.transplantCentreRegistration?.number || "",
          retrievalCentreDetails: data.retrievalCentreDetails || "",
          approvedOrganCategories: data.approvedOrganCategories || [],
          institutionalHeadName: data.institutionalHeadName || "",
          institutionalHeadDesignation:
            data.institutionalHeadDesignation || "",
          authorisedRepresentativeName:
            data.authorisedRepresentativeName || "",
          authorisedRepresentativePhone:
            data.authorisedRepresentativePhone || "",
          registrationExpiry: toDateInput(data.registrationExpiry),
          renewalDueDate: toDateInput(data.renewalDueDate),
        });
      } catch (err) {
        if (!cancelled)
          setError(err.response?.data?.message || "Failed to load hospital profile");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [hospitalId]);

  const toggleOrgan = (organ) => {
    setForm((f) => {
      const has = f.approvedOrganCategories.includes(organ);
      return {
        ...f,
        approvedOrganCategories: has
          ? f.approvedOrganCategories.filter((o) => o !== organ)
          : [...f.approvedOrganCategories, organ],
      };
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const { data } = await api.put(`/hospitals/${hospitalId}`, form);
      setHospital(data);
      setSuccess("Hospital profile saved successfully.");
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <DashboardLayout title="Hospital Profile">
        <Loading label="Loading hospital profile..." />
      </DashboardLayout>
    );
  if (error && !hospital)
    return (
      <DashboardLayout title="Hospital Profile">
        <ErrorBox message={error} />
      </DashboardLayout>
    );

  return (
    <DashboardLayout
      title="Hospital Profile"
      subtitle="Maintain your institution's registration, contact and authorisation details. Verification status and registration number are managed by the platform administrator."
    >
      {error && (
        <div className="card p-4 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {error}
        </div>
      )}
      {success && (
        <div className="card p-4 mb-4 bg-emerald-50 border-emerald-100 text-sm text-emerald-700">
          ✅ {success}
        </div>
      )}

      {/* Status banner */}
      {hospital && (
        <div className="card p-5 mb-6 bg-gradient-to-br from-indigo-50 to-teal-50 border-indigo-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-bold text-slate-900 text-lg">
                {hospital.name}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Registration No:{" "}
                <span className="font-mono">
                  {hospital.registrationNumber || "Pending"}
                </span>
              </p>
            </div>
            {hospital.status && <StatusBadge status={hospital.status} />}
          </div>
        </div>
      )}

      <form onSubmit={submit} className="space-y-6">
        {/* Identity & contact */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Institution Identity
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Hospital name *</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Hospital type</label>
              <input
                className="input bg-slate-50"
                value={prettify(hospital?.hospitalType || "transplant_centre")}
                readOnly
              />
              <p className="text-xs text-slate-400 mt-1">
                Managed by the platform administrator.
              </p>
            </div>
            <div className="md:col-span-2">
              <label className="label">Registered address</label>
              <textarea
                className="input"
                rows={2}
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
                placeholder="Full postal address"
              />
            </div>
            <div>
              <label className="label">State</label>
              <input
                className="input"
                value={form.state}
                onChange={(e) => set("state", e.target.value)}
              />
            </div>
            <div>
              <label className="label">District</label>
              <input
                className="input"
                value={form.district}
                onChange={(e) => set("district", e.target.value)}
              />
            </div>
            <div>
              <label className="label">City</label>
              <input
                className="input"
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Pincode</label>
              <input
                className="input"
                value={form.pincode}
                onChange={(e) => set("pincode", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Official email</label>
              <input
                type="email"
                className="input"
                value={form.officialEmail}
                onChange={(e) => set("officialEmail", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Contact number</label>
              <input
                className="input"
                value={form.contactNumber}
                onChange={(e) => set("contactNumber", e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">Website</label>
              <input
                className="input"
                value={form.website}
                onChange={(e) => set("website", e.target.value)}
                placeholder="https://"
              />
            </div>
          </div>
        </section>

        {/* Registrations */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Statutory Registrations
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">THOTA registration</label>
              <input
                className="input"
                value={form.thotaRegistration}
                onChange={(e) => set("thotaRegistration", e.target.value)}
                placeholder="Transplantation of Human Organs Act registration no."
              />
            </div>
            <div>
              <label className="label">Transplant centre registration</label>
              <input
                className="input"
                value={form.transplantCentreRegistration}
                onChange={(e) =>
                  set("transplantCentreRegistration", e.target.value)
                }
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">Retrieval centre details</label>
              <textarea
                className="input"
                rows={2}
                value={form.retrievalCentreDetails}
                onChange={(e) => set("retrievalCentreDetails", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Registration expiry</label>
              <input
                type="date"
                className="input"
                value={form.registrationExpiry}
                onChange={(e) => set("registrationExpiry", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Renewal due date</label>
              <input
                type="date"
                className="input"
                value={form.renewalDueDate}
                onChange={(e) => set("renewalDueDate", e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* Approved organ categories */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Approved Organ Categories
          </h2>
          <p className="text-xs text-slate-500 mb-3">
            Tick the organs your centre is authorised to transplant or retrieve.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {ORGANS.map((organ) => {
              const checked = form.approvedOrganCategories.includes(organ);
              return (
                <label
                  key={organ}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer text-sm ${
                    checked
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOrgan(organ)}
                    className="accent-teal-600"
                  />
                  <span>{organ}</span>
                </label>
              );
            })}
          </div>
        </section>

        {/* Authorised personnel */}
        <section className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Authorised Personnel
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Institutional head — name</label>
              <input
                className="input"
                value={form.institutionalHeadName}
                onChange={(e) => set("institutionalHeadName", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Institutional head — designation</label>
              <input
                className="input"
                value={form.institutionalHeadDesignation}
                onChange={(e) =>
                  set("institutionalHeadDesignation", e.target.value)
                }
              />
            </div>
            <div>
              <label className="label">Authorised representative — name</label>
              <input
                className="input"
                value={form.authorisedRepresentativeName}
                onChange={(e) =>
                  set("authorisedRepresentativeName", e.target.value)
                }
              />
            </div>
            <div>
              <label className="label">Authorised representative — phone</label>
              <input
                className="input"
                value={form.authorisedRepresentativePhone}
                onChange={(e) =>
                  set("authorisedRepresentativePhone", e.target.value)
                }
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
            onClick={() => hospital && setForm((f) => ({ ...emptyForm, ...hospital, registrationExpiry: toDateInput(hospital.registrationExpiry), renewalDueDate: toDateInput(hospital.renewalDueDate) }))}
            className="btn-secondary"
          >
            Reset
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
