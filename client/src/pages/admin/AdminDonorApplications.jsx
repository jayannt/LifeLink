import { useEffect, useState, useCallback } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import DataTable from "../../components/DataTable";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import ProgressBar from "../../components/ProgressBar";
import { Loading, ErrorBox } from "../../components/Loading";
import {
  ORGANS,
  ORGAN_STYLES,
  prettify,
  DONOR_STAGES,
} from "../../lib/constants";

// AdminDonorApplications — read-only cross-hospital ledger of every donor
// application on the platform. Filters by status, category and organ. Click a
// row to open a detail modal that surfaces the donor info, declarations, a
// workflow progress tracker and the full status-history timeline. Admins use
// this view to audit what hospitals are doing; status changes are performed by
// the hospital roles from their own dashboard.
const STATUS_OPTIONS = [
  "submitted",
  "verification_pending",
  "under_hospital_review",
  "medical_assessment_pending",
  "document_required",
  "awaiting_legal_authorisation",
  "approved_for_next_stage",
  "rejected",
  "withdrawn",
  "closed",
];

const CATEGORY_OPTIONS = ["living", "deceased"];

export default function AdminDonorApplications() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applications, setApplications] = useState([]);
  const [filters, setFilters] = useState({ status: "", category: "", organ: "" });

  const [selected, setSelected] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      if (filters.organ) params.organ = filters.organ;
      const { data } = await api.get("/admin/donor-applications", { params });
      setApplications(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load donor applications");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (app) => {
    setSelected(app);
    setModalLoading(true);
    try {
      const { data } = await api.get(`/donor-applications/${app._id}`);
      setSelected(data);
    } catch {
      // fall back to summary row already in state
    } finally {
      setModalLoading(false);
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

  const donorName = (app) =>
    app.donor?.fullName ||
    app.donor?.name ||
    app.applicantName ||
    app.donor?.user?.name ||
    "—";

  const counts = {
    total: applications.length,
    pending: applications.filter((a) =>
      ["submitted", "verification_pending", "under_hospital_review", "medical_assessment_pending"].includes(a.status),
    ).length,
    approved: applications.filter((a) => a.status === "approved_for_next_stage").length,
    rejected: applications.filter((a) => ["rejected", "withdrawn", "closed"].includes(a.status)).length,
  };

  return (
    <DashboardLayout
      title="All Donor Applications"
      subtitle="Cross-platform ledger of every donor application — across every hospital, every category and every organ."
    >
      {error && (
        <div className="card p-3 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* KPI summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Applications" value={counts.total} emoji="📁" accent="teal" />
        <StatCard label="In Progress" value={counts.pending} emoji="🔄" accent="amber" />
        <StatCard label="Approved" value={counts.approved} emoji="✅" accent="teal" />
        <StatCard label="Closed / Withdrawn" value={counts.rejected} emoji="📦" accent="slate" />
      </div>

      {/* Filters */}
      <div className="card p-4 mb-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className="label">Status</label>
          <select
            className="input"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {prettify(s)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Category</label>
          <select
            className="input"
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
          >
            <option value="">All categories</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {prettify(c)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Organ</label>
          <select
            className="input"
            value={filters.organ}
            onChange={(e) => setFilters((f) => ({ ...f, organ: e.target.value }))}
          >
            <option value="">All organs</option>
            {ORGANS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button
            className="btn-secondary w-full"
            onClick={() => setFilters({ status: "", category: "", organ: "" })}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {loading ? (
        <Loading label="Loading donor applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          emoji="📭"
          title="No applications match"
          subtitle="Adjust the filters above to find donor applications."
        />
      ) : (
        <DataTable
          columns={[
            { key: "ref", label: "Reference" },
            { key: "donor", label: "Donor" },
            { key: "category", label: "Category" },
            { key: "organ", label: "Organ" },
            { key: "hospital", label: "Hospital" },
            { key: "status", label: "Status" },
            { key: "created", label: "Submitted" },
          ]}
          rows={applications}
          renderRow={(app) => (
            <tr
              key={app._id}
              className="hover:bg-slate-50 cursor-pointer"
              onClick={() => openDetail(app)}
            >
              <td className="px-4 py-3 font-mono text-xs text-slate-600">
                {app.referenceNumber || "—"}
              </td>
              <td className="px-4 py-3 font-medium text-slate-800">
                {donorName(app)}
              </td>
              <td className="px-4 py-3 text-slate-600">{prettify(app.category)}</td>
              <td className="px-4 py-3">
                <span className="inline-flex items-center gap-1">
                  <span>{ORGAN_STYLES[app.organ]?.emoji || "🩺"}</span>
                  {app.organ || "—"}
                </span>
              </td>
              <td className="px-4 py-3 text-slate-700">
                {app.hospital?.name || "—"}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={app.status} />
              </td>
              <td className="px-4 py-3 text-slate-500 text-xs">
                {fmtDate(app.createdAt)}
              </td>
            </tr>
          )}
        />
      )}

      {/* Detail modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.organ || "Organ"} — ${prettify(selected.category)}` : ""}
        footer={
          <button className="btn-secondary" onClick={() => setSelected(null)}>
            Close
          </button>
        }
      >
        {!selected ? (
          <p>No application selected.</p>
        ) : modalLoading ? (
          <p className="text-sm text-slate-500">Loading details...</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Reference</p>
                <p className="font-mono font-semibold text-slate-800">
                  {selected.referenceNumber || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <StatusBadge status={selected.status} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Donor</p>
                <p className="font-semibold text-slate-800">{donorName(selected)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Blood group</p>
                <p className="font-semibold text-rose-600">
                  {selected.bloodGroup || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Category</p>
                <p className="font-semibold text-slate-800">
                  {prettify(selected.category)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Hospital</p>
                <p className="font-semibold text-slate-800">
                  {selected.hospital?.name || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Submitted</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.createdAt)}
                </p>
              </div>
              {selected.recipientRelationship && (
                <div>
                  <p className="text-xs text-slate-400">Recipient relationship</p>
                  <p className="font-semibold text-slate-800">
                    {selected.recipientRelationship}
                  </p>
                </div>
              )}
              {selected.declarations && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Declarations</p>
                  <p className="text-slate-700 text-xs whitespace-pre-wrap">
                    {typeof selected.declarations === "string"
                      ? selected.declarations
                      : JSON.stringify(selected.declarations, null, 2)}
                  </p>
                </div>
              )}
              {selected.rejectionReason && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Rejection reason</p>
                  <p className="text-rose-700">{selected.rejectionReason}</p>
                </div>
              )}
            </div>

            {/* Workflow progress */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                Workflow Progress
              </p>
              <ProgressBar stages={DONOR_STAGES} current={selected.status} />
            </div>

            {/* Status history */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                Status History
              </p>
              {selected.statusHistory && selected.statusHistory.length > 0 ? (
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
                            {h.notes ? ` · ${h.notes}` : ""}
                          </p>
                        </div>
                      </li>
                    ))}
                </ol>
              ) : (
                <p className="text-sm text-slate-400">No history available.</p>
              )}
            </div>

            {/* Admin note */}
            <div className="border-t border-slate-100 pt-4 text-xs text-slate-400">
              This is a read-only audit view. Status changes are performed by
              the hospital staff who own the application; the platform records
              every transition in the audit log.
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
