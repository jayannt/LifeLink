import { useEffect, useState, useCallback } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import DataTable from "../../components/DataTable";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import Pagination from "../../components/Pagination";
import { Loading, ErrorBox } from "../../components/Loading";
import { GRIEVANCE_CATEGORIES, prettify } from "../../lib/constants";

// AdminGrievances — grievance triage console for super_admins and platform
// auditors. Lists every grievance with filters by status and category, and
// exposes a management modal that updates status, priority, assignee,
// resolution and notes via PUT /api/grievances/:id. All actions are recorded
// against the admin's identity in the audit log.
const STATUS_OPTIONS = [
  "submitted",
  "under_review",
  "assigned",
  "additional_information_required",
  "resolved",
  "rejected",
  "closed",
];

const PRIORITY_OPTIONS = ["low", "routine", "urgent", "highly_urgent", "super_urgent"];

const PRIORITY_BADGE = {
  low: "bg-slate-100 text-slate-700",
  routine: "bg-slate-100 text-slate-700",
  urgent: "bg-amber-100 text-amber-700",
  highly_urgent: "bg-orange-100 text-orange-700",
  super_urgent: "bg-rose-100 text-rose-700",
};

export default function AdminGrievances() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [grievances, setGrievances] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ status: "", category: "" });

  const [selected, setSelected] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [form, setForm] = useState({
    status: "",
    priority: "",
    assignedTo: "",
    resolution: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async (p, f) => {
    setLoading(true);
    setError("");
    try {
      const params = { page: p, limit: 10 };
      if (f.status) params.status = f.status;
      if (f.category) params.category = f.category;
      const { data } = await api.get("/grievances", { params });
      setGrievances(data?.data || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load grievances");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page, filters);
  }, [page, filters, load]);

  const openDetail = async (g) => {
    setSelected(g);
    setModalLoading(true);
    setForm({
      status: g.status || "",
      priority: g.priority || "",
      assignedTo: g.assignedTo?.name || g.assignedTo || "",
      resolution: g.resolution || "",
      notes: g.notes || "",
    });
    setFormError("");
    try {
      const { data } = await api.get(`/grievances/${g._id}`);
      setSelected(data);
      setForm({
        status: data.status || "",
        priority: data.priority || "",
        assignedTo: data.assignedTo?.name || data.assignedTo || "",
        resolution: data.resolution || "",
        notes: data.notes || "",
      });
    } catch {
      // fall back to summary row
    } finally {
      setModalLoading(false);
    }
  };

  const submit = async () => {
    if (!selected) return;
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        status: form.status || undefined,
        priority: form.priority || undefined,
        assignedTo: form.assignedTo || undefined,
        resolution: form.resolution || undefined,
        notes: form.notes || undefined,
      };
      const { data } = await api.put(`/grievances/${selected._id}`, payload);
      setSelected(data);
      setToast("Grievance updated.");
      setTimeout(() => setToast(""), 4000);
      load(page, filters);
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to update grievance");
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

  const submitterName = (g) =>
    g.submittedBy?.name ||
    g.submittedBy?.fullName ||
    g.submittedBy?.email ||
    "Anonymous";

  const counts = {
    total: pagination?.total ?? grievances.length,
    open: grievances.filter((g) =>
      ["submitted", "under_review", "assigned", "additional_information_required"].includes(g.status),
    ).length,
    resolved: grievances.filter((g) => g.status === "resolved").length,
    urgent: grievances.filter((g) =>
      ["urgent", "highly_urgent", "super_urgent"].includes(g.priority),
    ).length,
  };

  return (
    <DashboardLayout
      title="Grievance Management"
      subtitle="Triage, assign and resolve every grievance filed on the platform — across all hospitals and user types."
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

      {/* KPI summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total (page count)" value={counts.total} emoji="📣" accent="teal" />
        <StatCard label="Open (this page)" value={counts.open} emoji="🔄" accent="amber" />
        <StatCard label="Resolved (this page)" value={counts.resolved} emoji="✅" accent="teal" />
        <StatCard label="Urgent (this page)" value={counts.urgent} emoji="⚠️" accent="rose" />
      </div>

      {/* Filters */}
      <div className="card p-4 mb-4 grid grid-cols-2 md:grid-cols-3 gap-3">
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
            {GRIEVANCE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {prettify(c)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button
            className="btn-secondary w-full"
            onClick={() => {
              setPage(1);
              setFilters({ status: "", category: "" });
            }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {loading ? (
        <Loading label="Loading grievances..." />
      ) : grievances.length === 0 ? (
        <EmptyState
          emoji="📭"
          title="No grievances match"
          subtitle="Adjust the filters above to find grievances."
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "complaintId", label: "Complaint ID" },
              { key: "submitter", label: "Submitted By" },
              { key: "category", label: "Category" },
              { key: "subject", label: "Subject" },
              { key: "priority", label: "Priority" },
              { key: "status", label: "Status" },
              { key: "created", label: "Filed" },
              { key: "actions", label: "" },
            ]}
            rows={grievances}
            renderRow={(g) => (
              <tr
                key={g._id}
                className="hover:bg-slate-50 cursor-pointer"
                onClick={() => openDetail(g)}
              >
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {g.complaintId || "—"}
                </td>
                <td className="px-4 py-3 font-medium text-slate-800">
                  {submitterName(g)}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {prettify(g.category)}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  <span className="block max-w-xs truncate">{g.subject || "—"}</span>
                </td>
                <td className="px-4 py-3">
                  {g.priority ? (
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-1 rounded-full ${
                        PRIORITY_BADGE[g.priority] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {prettify(g.priority)}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={g.status} />
                </td>
                <td className="px-4 py-3 text-slate-500 text-xs">
                  {fmtDate(g.createdAt)}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    className="text-xs font-semibold text-teal-700 hover:underline"
                    onClick={(e) => {
                      e.stopPropagation();
                      openDetail(g);
                    }}
                  >
                    Manage →
                  </button>
                </td>
              </tr>
            )}
          />
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}

      {/* Detail + management modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Grievance ${selected.complaintId || ""}` : ""}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setSelected(null)}>
              Cancel
            </button>
            <button
              className="btn-primary disabled:opacity-60"
              onClick={submit}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </>
        }
      >
        {!selected ? (
          <p>No grievance selected.</p>
        ) : modalLoading ? (
          <p className="text-sm text-slate-500">Loading details...</p>
        ) : (
          <div className="space-y-4">
            {/* Grievance context */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Complaint ID</p>
                <p className="font-mono font-semibold text-slate-800">
                  {selected.complaintId || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Category</p>
                <p className="font-semibold text-slate-800">
                  {prettify(selected.category)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Submitted By</p>
                <p className="font-semibold text-slate-800">
                  {submitterName(selected)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Filed</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.createdAt)}
                </p>
              </div>
              {selected.againstHospital && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Against Hospital</p>
                  <p className="font-semibold text-slate-800">
                    {selected.againstHospital?.name || selected.againstHospital || "—"}
                  </p>
                </div>
              )}
              <div className="col-span-2">
                <p className="text-xs text-slate-400">Subject</p>
                <p className="font-semibold text-slate-800">{selected.subject}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-400">Description</p>
                <p className="text-slate-700 whitespace-pre-wrap">
                  {selected.description}
                </p>
              </div>
            </div>

            {/* Management form */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-xs font-semibold text-slate-500 uppercase">
                Manage Grievance
              </p>
              {formError && (
                <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">
                  {formError}
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Status</label>
                  <select
                    className="input"
                    value={form.status}
                    onChange={(e) => setForm((s) => ({ ...s, status: e.target.value }))}
                  >
                    <option value="">— No change —</option>
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {prettify(s)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Priority</label>
                  <select
                    className="input"
                    value={form.priority}
                    onChange={(e) => setForm((s) => ({ ...s, priority: e.target.value }))}
                  >
                    <option value="">— No change —</option>
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {prettify(p)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Assigned To</label>
                <input
                  className="input"
                  placeholder="Investigating officer name / email"
                  value={form.assignedTo}
                  onChange={(e) => setForm((s) => ({ ...s, assignedTo: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Resolution</label>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="Final resolution / outcome communicated to the complainant."
                  value={form.resolution}
                  onChange={(e) => setForm((s) => ({ ...s, resolution: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Internal Notes</label>
                <textarea
                  className="input"
                  rows={2}
                  placeholder="Internal investigation notes (not visible to complainant)."
                  value={form.notes}
                  onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))}
                />
              </div>
              <p className="text-xs text-slate-400">
                All changes are recorded in the audit log with your identity
                and the previous grievance state.
              </p>
            </div>

            {/* Status history */}
            {selected.statusHistory && selected.statusHistory.length > 0 && (
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                  Status History
                </p>
                <ol className="space-y-2 max-h-40 overflow-y-auto">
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
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
