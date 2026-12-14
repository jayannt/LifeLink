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
import { ORGAN_STYLES, prettify, TRANSPLANT_STAGES } from "../../lib/constants";

// AdminCases — cross-platform transplant case ledger for super_admins.
// Filters by status. Click a row to open a detail modal that shows the case
// metadata (recipient, donor, hospital, surgeon), the workflow progress
// tracker, and a full status-history timeline. This view is read-only for
// admins — case advancement is owned by the hospital staff.
const STATUS_OPTIONS = [
  "initiated",
  "under_verification",
  "under_medical_review",
  "awaiting_authorisation",
  "allocation_pending",
  "offer_sent",
  "offer_accepted",
  "logistics_in_progress",
  "scheduled",
  "completed",
  "cancelled",
];

export default function AdminCases() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cases, setCases] = useState([]);
  const [filters, setFilters] = useState({ status: "" });

  const [selected, setSelected] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      const { data } = await api.get("/admin/cases", { params });
      setCases(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load transplant cases");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (c) => {
    setSelected(c);
    setModalLoading(true);
    try {
      const { data } = await api.get(`/cases/${c._id}`);
      setSelected(data);
    } catch {
      // fall back to summary row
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

  const recipientName = (c) =>
    c.recipient?.fullName ||
    c.recipient?.name ||
    c.recipientProfile?.fullName ||
    c.recipient?.user?.name ||
    "—";

  const counts = {
    total: cases.length,
    pending: cases.filter((c) =>
      ["initiated", "under_verification", "under_medical_review", "awaiting_authorisation", "allocation_pending", "offer_sent", "offer_accepted", "logistics_in_progress", "scheduled"].includes(c.status),
    ).length,
    completed: cases.filter((c) => c.status === "completed").length,
    cancelled: cases.filter((c) => c.status === "cancelled").length,
  };

  return (
    <DashboardLayout
      title="All Transplant Cases"
      subtitle="End-to-end view of every transplant case across the platform — from initiation through completion."
    >
      {error && (
        <div className="card p-3 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* KPI summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Cases" value={counts.total} emoji="🩺" accent="teal" />
        <StatCard label="In Progress" value={counts.pending} emoji="🔄" accent="amber" />
        <StatCard label="Completed" value={counts.completed} emoji="🏆" accent="teal" />
        <StatCard label="Cancelled" value={counts.cancelled} emoji="⛔" accent="rose" />
      </div>

      {/* Filters */}
      <div className="card p-4 mb-4 grid grid-cols-2 md:grid-cols-3 gap-3">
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
        <div className="flex items-end">
          <button
            className="btn-secondary w-full"
            onClick={() => setFilters({ status: "" })}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {loading ? (
        <Loading label="Loading transplant cases..." />
      ) : cases.length === 0 ? (
        <EmptyState
          emoji="🩺"
          title="No cases match"
          subtitle="Adjust the filters above to find transplant cases."
        />
      ) : (
        <DataTable
          columns={[
            { key: "caseId", label: "Case ID" },
            { key: "recipient", label: "Recipient" },
            { key: "organ", label: "Organ" },
            { key: "hospital", label: "Hospital" },
            { key: "status", label: "Status" },
            { key: "scheduled", label: "Scheduled" },
            { key: "completed", label: "Completed" },
          ]}
          rows={cases}
          renderRow={(c) => (
            <tr
              key={c._id}
              className="hover:bg-slate-50 cursor-pointer"
              onClick={() => openDetail(c)}
            >
              <td className="px-4 py-3 font-mono text-xs text-slate-600">
                {c.caseId || c.referenceNumber || "—"}
              </td>
              <td className="px-4 py-3 font-medium text-slate-800">
                {recipientName(c)}
              </td>
              <td className="px-4 py-3">
                <span className="inline-flex items-center gap-1">
                  <span>{ORGAN_STYLES[c.organ]?.emoji || "🩺"}</span>
                  {c.organ || "—"}
                </span>
              </td>
              <td className="px-4 py-3 text-slate-700">
                {c.hospital?.name || "—"}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={c.status} />
              </td>
              <td className="px-4 py-3 text-slate-500 text-xs">
                {fmtDate(c.scheduledDate)}
              </td>
              <td className="px-4 py-3 text-slate-500 text-xs">
                {fmtDate(c.completedDate)}
              </td>
            </tr>
          )}
        />
      )}

      {/* Detail modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Case ${selected.caseId || selected.referenceNumber || ""}` : ""}
        footer={
          <button className="btn-secondary" onClick={() => setSelected(null)}>
            Close
          </button>
        }
      >
        {!selected ? (
          <p>No case selected.</p>
        ) : modalLoading ? (
          <p className="text-sm text-slate-500">Loading details...</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Case ID</p>
                <p className="font-mono font-semibold text-slate-800">
                  {selected.caseId || selected.referenceNumber || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <StatusBadge status={selected.status} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Recipient</p>
                <p className="font-semibold text-slate-800">
                  {recipientName(selected)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Organ</p>
                <p className="font-semibold text-slate-800">
                  <span className="inline-flex items-center gap-1">
                    <span>{ORGAN_STYLES[selected.organ]?.emoji || "🩺"}</span>
                    {selected.organ || "—"}
                  </span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Hospital</p>
                <p className="font-semibold text-slate-800">
                  {selected.hospital?.name || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Assigned surgeon</p>
                <p className="font-semibold text-slate-800">
                  {selected.assignedSurgeon?.name ||
                    selected.assignedSurgeon ||
                    "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Scheduled date</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.scheduledDate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Completed date</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.completedDate)}
                </p>
              </div>
              {selected.donor && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Donor</p>
                  <p className="font-semibold text-slate-800">
                    {selected.donor.fullName ||
                      selected.donor.name ||
                      selected.donor.user?.name ||
                      "—"}
                  </p>
                </div>
              )}
              {selected.notes && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Notes</p>
                  <p className="text-slate-700 whitespace-pre-wrap">
                    {selected.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Workflow progress */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                Case Workflow
              </p>
              <ProgressBar stages={TRANSPLANT_STAGES.map((k) => ({ key: k, label: prettify(k) }))} current={selected.status} />
            </div>

            {/* Status history */}
            {selected.statusHistory && selected.statusHistory.length > 0 && (
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                  Status Timeline
                </p>
                <ol className="space-y-2 max-h-56 overflow-y-auto">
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
              </div>
            )}

            <div className="border-t border-slate-100 pt-4 text-xs text-slate-400">
              This is a read-only audit view. Case advancement is performed by
              the hospital staff who own the case.
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
