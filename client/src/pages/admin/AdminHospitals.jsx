import { useEffect, useState, useCallback } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import DataTable from "../../components/DataTable";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import { Loading, ErrorBox } from "../../components/Loading";
import { prettify } from "../../lib/constants";

// AdminHospitals — full cross-platform hospital management view for
// super_admins. Lists every registered hospital with filters by status and
// state, and exposes a verification workflow modal (PUT /hospitals/:id/verify)
// so admins can advance a hospital from "pending" through "approved",
// "additional_documents_required", "rejected", etc. Approved organ categories
// are surfaced as chips and the full status history is shown in the modal.
const HOSPITAL_STATUSES = [
  "pending",
  "under_verification",
  "additional_documents_required",
  "approved",
  "rejected",
  "suspended",
  "expired",
  "renewal_pending",
];

export default function AdminHospitals() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hospitals, setHospitals] = useState([]);
  const [filters, setFilters] = useState({ status: "", state: "" });

  const [selected, setSelected] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Verification form
  const [verifyForm, setVerifyForm] = useState({ status: "", reason: "" });
  const [saving, setSaving] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.state) params.state = filters.state;
      const { data } = await api.get("/admin/hospitals", { params });
      // Endpoint returns an array.
      setHospitals(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load hospitals");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (h) => {
    setSelected(h);
    setModalLoading(true);
    setVerifyForm({ status: "", reason: "" });
    setVerifyError("");
    try {
      const { data } = await api.get(`/hospitals/${h._id}`);
      setSelected(data);
      setVerifyForm({ status: data.status || "", reason: "" });
    } catch {
      // fall back to summary row already in state
      setVerifyForm({ status: h.status || "", reason: "" });
    } finally {
      setModalLoading(false);
    }
  };

  const submitVerify = async () => {
    if (!selected || !verifyForm.status) {
      setVerifyError("Please choose a verification status.");
      return;
    }
    setSaving(true);
    setVerifyError("");
    try {
      const payload = {
        status: verifyForm.status,
        reason: verifyForm.reason || undefined,
      };
      const { data } = await api.put(`/hospitals/${selected._id}/verify`, payload);
      setSelected(data);
      setToast(`Hospital status updated to "${prettify(data.status)}".`);
      setTimeout(() => setToast(""), 4000);
      load();
    } catch (err) {
      setVerifyError(err.response?.data?.message || "Failed to update status");
    } finally {
      setSaving(false);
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

  // Counts for the summary cards above the table.
  const counts = {
    total: hospitals.length,
    approved: hospitals.filter((h) => h.status === "approved").length,
    pending: hospitals.filter((h) =>
      ["pending", "under_verification", "additional_documents_required", "renewal_pending"].includes(h.status),
    ).length,
    rejected: hospitals.filter((h) => ["rejected", "suspended", "expired"].includes(h.status)).length,
  };

  const submittedByName = (h) =>
    h.submittedBy?.name || h.submittedBy?.fullName || h.submittedBy?.email || "—";
  const verifiedByName = (h) =>
    h.verifiedBy?.name || h.verifiedBy?.fullName || h.verifiedBy?.email || "—";

  return (
    <DashboardLayout
      title="Hospital Management"
      subtitle="Verify, approve, suspend or renew every hospital registered on the LifeLink platform."
    >
      {toast && (
        <div className="card p-3 mb-4 bg-emerald-50 border-emerald-100 text-sm text-emerald-700">
          ✅ {toast}
        </div>
      )}
      {error && (
        <div className="card p-3 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Hospitals" value={counts.total} emoji="🏥" accent="teal" />
        <StatCard label="Approved" value={counts.approved} emoji="✅" accent="teal" />
        <StatCard label="Pending Verification" value={counts.pending} emoji="⏳" accent="amber" />
        <StatCard label="Suspended / Rejected" value={counts.rejected} emoji="⛔" accent="rose" />
      </div>

      {/* Filters */}
      <div className="card p-4 mb-4 grid grid-cols-2 md:grid-cols-3 gap-3">
        <div>
          <label className="label">Verification Status</label>
          <select
            className="input"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="">All statuses</option>
            {HOSPITAL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {prettify(s)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">State</label>
          <input
            className="input"
            placeholder="e.g. Maharashtra"
            value={filters.state}
            onChange={(e) => setFilters((f) => ({ ...f, state: e.target.value }))}
          />
        </div>
        <div className="flex items-end">
          <button
            className="btn-secondary w-full"
            onClick={() => setFilters({ status: "", state: "" })}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {loading ? (
        <Loading label="Loading hospitals..." />
      ) : hospitals.length === 0 ? (
        <EmptyState
          emoji="🏥"
          title="No hospitals match"
          subtitle="Adjust the filters above or wait for new hospital registrations to be submitted."
        />
      ) : (
        <DataTable
          columns={[
            { key: "name", label: "Hospital" },
            { key: "reg", label: "Reg. No" },
            { key: "state", label: "State" },
            { key: "district", label: "District" },
            { key: "status", label: "Status" },
            { key: "verifiedBy", label: "Verified By" },
            { key: "created", label: "Submitted" },
            { key: "actions", label: "" },
          ]}
          rows={hospitals}
          renderRow={(h) => (
            <tr
              key={h._id}
              className="hover:bg-slate-50 cursor-pointer"
              onClick={() => openDetail(h)}
            >
              <td className="px-4 py-3 font-medium text-slate-800">
                {h.name || "—"}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-slate-600">
                {h.registrationNumber || "—"}
              </td>
              <td className="px-4 py-3 text-slate-700">{h.state || "—"}</td>
              <td className="px-4 py-3 text-slate-700">{h.district || "—"}</td>
              <td className="px-4 py-3">
                <StatusBadge status={h.status} />
              </td>
              <td className="px-4 py-3 text-slate-700">{verifiedByName(h)}</td>
              <td className="px-4 py-3 text-slate-500 text-xs">
                {fmtDate(h.createdAt)}
              </td>
              <td className="px-4 py-3 text-right">
                <button
                  className="text-xs font-semibold text-teal-700 hover:underline"
                  onClick={(e) => {
                    e.stopPropagation();
                    openDetail(h);
                  }}
                >
                  Review →
                </button>
              </td>
            </tr>
          )}
        />
      )}

      {/* Detail + verification modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? selected.name || "Hospital Detail" : ""}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setSelected(null)}>
              Close
            </button>
            <button
              className="btn-primary disabled:opacity-60"
              onClick={submitVerify}
              disabled={saving || !verifyForm.status}
            >
              {saving ? "Updating..." : "Update Verification"}
            </button>
          </>
        }
      >
        {!selected ? (
          <p>No hospital selected.</p>
        ) : modalLoading ? (
          <p className="text-sm text-slate-500">Loading details...</p>
        ) : (
          <div className="space-y-4">
            {/* Core fields */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Field label="Registration No" value={selected.registrationNumber} mono />
              <Field label="Status" badge={selected.status} />
              <Field label="State" value={selected.state} />
              <Field label="District" value={selected.district} />
              <Field label="City" value={selected.city} />
              <Field label="Pincode" value={selected.pincode} />
              <Field label="License Type" value={prettify(selected.licenseType)} />
              <Field label="License Expiry" value={fmtDate(selected.licenseExpiry)} />
              <Field label="Contact Phone" value={selected.contactPhone} />
              <Field label="Contact Email" value={selected.contactEmail} />
              <Field label="Submitted By" value={submittedByName(selected)} />
              <Field label="Verified By" value={verifiedByName(selected)} />
              <Field label="Submitted On" value={fmtDate(selected.createdAt)} />
              <Field label="Last Updated" value={fmtDate(selected.updatedAt)} />
            </div>

            {/* Address */}
            {selected.address && (
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-400 uppercase font-semibold mb-1">Address</p>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{selected.address}</p>
              </div>
            )}

            {/* Approved organ categories */}
            {selected.approvedOrganCategories && selected.approvedOrganCategories.length > 0 && (
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-400 uppercase font-semibold mb-2">
                  Approved Organ Categories
                </p>
                <div className="flex flex-wrap gap-2">
                  {selected.approvedOrganCategories.map((o) => (
                    <span
                      key={o}
                      className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100"
                    >
                      {o}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Status history */}
            {selected.statusHistory && selected.statusHistory.length > 0 && (
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-400 uppercase font-semibold mb-2">
                  Status History
                </p>
                <ol className="space-y-2 max-h-48 overflow-y-auto">
                  {selected.statusHistory
                    .slice()
                    .reverse()
                    .map((h, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm">
                        <span className="w-2 h-2 rounded-full bg-teal-500 mt-1.5 shrink-0" />
                        <div>
                          <p className="font-semibold text-slate-800">
                            {prettify(h.status)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {h.changedAt ? new Date(h.changedAt).toLocaleString() : "—"}
                            {h.changedBy?.name ? ` · by ${h.changedBy.name}` : ""}
                            {h.reason ? ` · ${h.reason}` : ""}
                          </p>
                        </div>
                      </li>
                    ))}
                </ol>
              </div>
            )}

            {/* Verification control */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-xs font-semibold text-slate-500 uppercase">
                Verification Action
              </p>
              {verifyError && (
                <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">
                  {verifyError}
                </p>
              )}
              <div>
                <label className="label">New verification status</label>
                <select
                  className="input"
                  value={verifyForm.status}
                  onChange={(e) =>
                    setVerifyForm((f) => ({ ...f, status: e.target.value }))
                  }
                >
                  <option value="">Select status...</option>
                  {HOSPITAL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {prettify(s)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Reason / Notes</label>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="Document the reason for this verification decision (visible in audit trail)."
                  value={verifyForm.reason}
                  onChange={(e) =>
                    setVerifyForm((f) => ({ ...f, reason: e.target.value }))
                  }
                />
              </div>
              <p className="text-xs text-slate-400">
                This action will be recorded in the platform audit log with your
                identity, the previous status and the new status.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}

// Small field helper for the modal grid.
function Field({ label, value, badge, mono }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      {badge ? (
        <StatusBadge status={badge} />
      ) : (
        <p className={`font-semibold text-slate-800 ${mono ? "font-mono" : ""}`}>
          {value || "—"}
        </p>
      )}
    </div>
  );
}
