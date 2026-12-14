import { useEffect, useState, useCallback } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import DataTable from "../../components/DataTable";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import Pagination from "../../components/Pagination";
import ProgressBar from "../../components/ProgressBar";
import { Loading, ErrorBox } from "../../components/Loading";
import {
  ORGANS,
  ORGAN_STYLES,
  prettify,
  DONOR_STAGES,
} from "../../lib/constants";

// HospitalDonorApplications — paginated list of donor applications scoped to
// the hospital. Filters by status / category / organ. Click a row to open a
// detail modal with donor info, declarations, a status-history timeline and a
// status change control that calls PUT /api/donor-applications/:id/status.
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

export default function HospitalDonorApplications() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState({
    status: "",
    category: "",
    organ: "",
  });

  const [selected, setSelected] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Status-change form state
  const [statusForm, setStatusForm] = useState({
    status: "",
    reason: "",
    notes: "",
  });
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async (p, f) => {
    setLoading(true);
    setError("");
    try {
      const params = { page: p, limit: 10 };
      if (f.status) params.status = f.status;
      if (f.category) params.category = f.category;
      if (f.organ) params.organ = f.organ;
      const { data } = await api.get("/donor-applications", { params });
      setApplications(data?.data || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load applications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page, filters);
  }, [page, filters, load]);

  const openDetail = async (app) => {
    setSelected(app);
    setModalLoading(true);
    setStatusForm({ status: "", reason: "", notes: "" });
    setStatusError("");
    try {
      const { data } = await api.get(`/donor-applications/${app._id}`);
      setSelected(data);
    } catch {
      // fall back to summary already in state
    } finally {
      setModalLoading(false);
    }
  };

  const submitStatus = async () => {
    if (!selected || !statusForm.status) {
      setStatusError("Please choose a new status.");
      return;
    }
    setSavingStatus(true);
    setStatusError("");
    try {
      const payload = {
        status: statusForm.status,
        reason: statusForm.reason || undefined,
        notes: statusForm.notes || undefined,
      };
      const { data } = await api.put(
        `/donor-applications/${selected._id}/status`,
        payload,
      );
      setSelected(data);
      setToast("Application status updated.");
      setTimeout(() => setToast(""), 4000);
      load(page, filters);
    } catch (err) {
      setStatusError(err.response?.data?.message || "Failed to update status");
    } finally {
      setSavingStatus(false);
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

  return (
    <DashboardLayout
      title="Donor Applications"
      subtitle="Review and advance donor applications through the verification and medical workflow."
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total"
          value={pagination?.total ?? 0}
          emoji="📁"
          accent="teal"
        />
        <StatCard
          label="Pending Verification"
          value={applications.filter((a) =>
            ["submitted", "verification_pending"].includes(a.status),
          ).length}
          emoji="⏳"
          accent="amber"
        />
        <StatCard
          label="Under Hospital Review"
          value={applications.filter((a) =>
            ["under_hospital_review", "medical_assessment_pending"].includes(
              a.status,
            ),
          ).length}
          emoji="🏥"
          accent="sky"
        />
        <StatCard
          label="Approved"
          value={applications.filter((a) =>
            ["approved_for_next_stage"].includes(a.status),
          ).length}
          emoji="✅"
          accent="teal"
        />
      </div>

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

      {/* Filters */}
      <div className="card p-4 mb-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className="label">Status</label>
          <select
            className="input"
            value={filters.status}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, status: e.target.value }));
            }}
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
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, category: e.target.value }));
            }}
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
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, organ: e.target.value }));
            }}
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
            onClick={() => {
              setPage(1);
              setFilters({ status: "", category: "", organ: "" });
            }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {loading ? (
        <Loading label="Loading applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          emoji="📭"
          title="No donor applications"
          subtitle="Try adjusting the filters above."
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "ref", label: "Reference" },
              { key: "donor", label: "Donor" },
              { key: "category", label: "Category" },
              { key: "organ", label: "Organ" },
              { key: "blood", label: "Blood" },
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
                <td className="px-4 py-3 text-slate-600">
                  {prettify(app.category)}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1">
                    <span>{ORGAN_STYLES[app.organ]?.emoji || "🩺"}</span>
                    {app.organ || "—"}
                  </span>
                </td>
                <td className="px-4 py-3 font-semibold text-rose-600">
                  {app.bloodGroup || "—"}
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
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}

      {/* Detail modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `${selected.organ || "Organ"} — ${prettify(selected.category)}`
            : ""
        }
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
                <p className="font-semibold text-slate-800">
                  {donorName(selected)}
                </p>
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
                <p className="text-xs text-slate-400">Submitted</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.createdAt)}
                </p>
              </div>
              {selected.recipientRelationship && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">
                    Recipient relationship
                  </p>
                  <p className="text-slate-700">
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
                      : JSON.stringify(selected.declarations)}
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

            {/* Progress tracker */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                Workflow Progress
              </p>
              <ProgressBar
                stages={DONOR_STAGES}
                current={selected.status}
              />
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
                            {h.changedAt
                              ? new Date(h.changedAt).toLocaleString()
                              : "—"}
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

            {/* Status change control */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-xs font-semibold text-slate-500 uppercase">
                Change Status
              </p>
              {statusError && (
                <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">
                  {statusError}
                </p>
              )}
              <div>
                <label className="label">New status</label>
                <select
                  className="input"
                  value={statusForm.status}
                  onChange={(e) =>
                    setStatusForm((s) => ({ ...s, status: e.target.value }))
                  }
                >
                  <option value="">Select a status...</option>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {prettify(s)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Reason</label>
                <input
                  className="input"
                  value={statusForm.reason}
                  onChange={(e) =>
                    setStatusForm((s) => ({ ...s, reason: e.target.value }))
                  }
                  placeholder="Short reason for the change"
                />
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea
                  className="input"
                  rows={2}
                  value={statusForm.notes}
                  onChange={(e) =>
                    setStatusForm((s) => ({ ...s, notes: e.target.value }))
                  }
                  placeholder="Optional detailed notes"
                />
              </div>
              <button
                className="btn-primary disabled:opacity-60"
                onClick={submitStatus}
                disabled={savingStatus || !statusForm.status}
              >
                {savingStatus ? "Updating..." : "Update Status"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
