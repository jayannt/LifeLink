import { useEffect, useState } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import EmptyState from "../../components/EmptyState";
import { Loading, ErrorBox } from "../../components/Loading";
import { GRIEVANCE_CATEGORIES, prettify } from "../../lib/constants";

// RecipientGrievances — submit a new grievance / complaint and list grievances
// the recipient has already submitted. The hospital dropdown is optional and is
// populated from the approved hospitals list.
export default function RecipientGrievances() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [hospitals, setHospitals] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    category: "general",
    subject: "",
    description: "",
    againstHospital: "",
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const loadList = async () => {
    try {
      const { data } = await api.get("/grievances/mine");
      setGrievances(data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load grievances");
    }
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [hospRes] = await Promise.all([
          api.get("/hospitals/approved"),
          loadList(),
        ]);
        if (cancelled) return;
        setHospitals(hospRes.data || []);
      } catch (err) {
        if (!cancelled)
          setError(err.response?.data?.message || "Failed to load data");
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
    setFormError("");
    if (!form.category || !form.subject || !form.description) {
      setFormError("Category, subject and description are all required.");
      return;
    }
    if (form.description.length < 20) {
      setFormError("Please provide at least 20 characters in the description.");
      return;
    }
    setSubmitting(true);
    setSuccess("");
    try {
      const payload = {
        category: form.category,
        subject: form.subject,
        description: form.description,
        againstHospital: form.againstHospital || null,
      };
      const { data } = await api.post("/grievances", payload);
      setSuccess(
        `Grievance submitted. Your complaint reference is ${data.complaintId}.`,
      );
      setForm({
        category: "general",
        subject: "",
        description: "",
        againstHospital: "",
      });
      loadList();
      setTimeout(() => setSuccess(""), 6000);
    } catch (err) {
      setFormError(err.response?.data?.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const fmtDate = (s) =>
    s
      ? new Date(s).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "—";

  const counts = {
    total: grievances.length,
    open: grievances.filter((g) =>
      [
        "submitted",
        "under_review",
        "assigned",
        "additional_information_required",
      ].includes(g.status),
    ).length,
    resolved: grievances.filter((g) => g.status === "resolved").length,
    closed: grievances.filter((g) => ["rejected", "closed"].includes(g.status))
      .length,
  };

  return (
    <DashboardLayout
      title="Grievances"
      subtitle="Raise a complaint or concern — about a hospital, the verification process, privacy, suspicious activity, or any other issue."
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total" value={counts.total} emoji="📣" accent="sky" />
        <StatCard label="Open" value={counts.open} emoji="🔄" accent="amber" />
        <StatCard label="Resolved" value={counts.resolved} emoji="✅" accent="teal" />
        <StatCard label="Closed" value={counts.closed} emoji="📦" accent="slate" />
      </div>

      {loading ? (
        <Loading label="Loading grievances..." />
      ) : error ? (
        <ErrorBox message={error} />
      ) : (
        <div className="space-y-6">
          {/* Submit form */}
          <section className="card p-6">
            <h2 className="text-base font-bold text-slate-900 mb-4">
              Submit a New Grievance
            </h2>

            {success && (
              <div className="mb-4 text-sm text-emerald-700 bg-emerald-50 rounded-xl px-4 py-3">
                ✅ {success}
              </div>
            )}
            {formError && (
              <div className="mb-4 text-sm text-rose-700 bg-rose-50 rounded-xl px-4 py-3">
                {formError}
              </div>
            )}

            <form onSubmit={submit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Category *</label>
                  <select
                    className="input"
                    value={form.category}
                    onChange={(e) => set("category", e.target.value)}
                    required
                  >
                    {GRIEVANCE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {prettify(c)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">
                    Against hospital (optional)
                  </label>
                  <select
                    className="input"
                    value={form.againstHospital}
                    onChange={(e) => set("againstHospital", e.target.value)}
                  >
                    <option value="">— Not hospital-specific —</option>
                    {hospitals.map((h) => (
                      <option key={h._id} value={h._id}>
                        {h.name} — {h.city}, {h.state}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Subject *</label>
                <input
                  className="input"
                  value={form.subject}
                  onChange={(e) => set("subject", e.target.value)}
                  placeholder="Brief one-line summary of your complaint"
                  required
                  maxLength={120}
                />
              </div>
              <div>
                <label className="label">Description *</label>
                <textarea
                  className="input"
                  rows={5}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="Describe your concern in detail. Include dates, reference numbers and any other relevant context."
                  required
                  minLength={20}
                />
                <p className="text-xs text-slate-400 mt-1">
                  Minimum 20 characters. Be specific — this helps the
                  investigating officer resolve your grievance faster.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit Grievance"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      category: "general",
                      subject: "",
                      description: "",
                      againstHospital: "",
                    })
                  }
                  className="btn-secondary"
                >
                  Reset
                </button>
              </div>
            </form>
          </section>

          {/* Grievance list */}
          <section>
            <h2 className="text-base font-bold text-slate-900 mb-3">
              My Submitted Grievances
            </h2>
            {grievances.length === 0 ? (
              <EmptyState
                emoji="📭"
                title="No grievances submitted"
                subtitle="Any grievances you submit using the form above will appear here with their tracking status."
              />
            ) : (
              <div className="space-y-3">
                {grievances.map((g) => (
                  <div key={g._id} className="card p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">{g.subject}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          <span className="font-medium">
                            {prettify(g.category)}
                          </span>{" "}
                          · Complaint ID{" "}
                          <span className="font-mono">{g.complaintId}</span>{" "}
                          · Filed {fmtDate(g.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={g.status} />
                    </div>
                    <p className="text-sm text-slate-700 mt-3 whitespace-pre-wrap">
                      {g.description}
                    </p>
                    {g.resolution && (
                      <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                        <p className="text-xs font-bold text-emerald-900 uppercase">
                          Resolution
                        </p>
                        <p className="text-sm text-emerald-800 mt-1">
                          {g.resolution}
                        </p>
                        {g.resolutionDate && (
                          <p className="text-xs text-emerald-700 mt-1">
                            Resolved on {fmtDate(g.resolutionDate)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}
