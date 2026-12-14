import { useEffect, useState, useCallback } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import DataTable from "../../components/DataTable";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import { Loading, ErrorBox } from "../../components/Loading";
import { ORGANS, ORGAN_STYLES, prettify } from "../../lib/constants";

// AdminWaitingList — the national waiting list view for super_admins.
// Combines the waiting-list ledger with a top-of-page organ-distribution
// snapshot pulled from /reports/organ-distribution. Filters by status and
// organ. Click a row to open a read-only detail modal showing the recipient
// profile, priority, clinical notes and the current status.
const STATUS_OPTIONS = [
  "listed",
  "transplant_offer_under_review",
  "eligible_for_listing",
  "temporarily_inactive",
  "temporarily_ineligible",
  "medical_review",
  "awaiting_reports",
  "application_submitted",
  "transplanted",
  "removed_from_list",
];

const PRIORITY_BADGE = {
  routine: "bg-slate-100 text-slate-700",
  urgent: "bg-amber-100 text-amber-700",
  highly_urgent: "bg-orange-100 text-orange-700",
  super_urgent: "bg-rose-100 text-rose-700",
};

export default function AdminWaitingList() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [entries, setEntries] = useState([]);
  const [filters, setFilters] = useState({ status: "", organ: "" });

  const [distribution, setDistribution] = useState([]);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.organ) params.organ = filters.organ;
      const { data } = await api.get("/admin/waiting-list", { params });
      setEntries(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load waiting list");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let cancelled = false;
    const loadDist = async () => {
      try {
        const { data } = await api.get("/reports/organ-distribution");
        if (!cancelled) setDistribution(data || []);
      } catch {
        /* non-fatal */
      }
    };
    loadDist();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const fmtDate = (s) =>
    s
      ? new Date(s).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "—";

  const recipientName = (reg) =>
    reg.recipient?.fullName ||
    reg.recipient?.name ||
    reg.recipientProfile?.fullName ||
    reg.subjectName ||
    "—";

  const maxCount = Math.max(1, ...distribution.map((d) => d.count || 0));

  const counts = {
    total: entries.length,
    listed: entries.filter((r) => r.status === "listed").length,
    offer: entries.filter((r) => r.status === "transplant_offer_under_review").length,
    transplanted: entries.filter((r) => r.status === "transplanted").length,
  };

  return (
    <DashboardLayout
      title="National Waiting List"
      subtitle="Every patient actively awaiting a transplant across all LifeLink-registered hospitals."
    >
      {error && (
        <div className="card p-3 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Organ distribution summary */}
      <section className="card p-5 mb-6">
        <h2 className="text-base font-bold text-slate-900 mb-1">
          Organ Distribution
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Counts of waiting-list registrations grouped by organ across the
          entire platform.
        </p>
        {distribution.length === 0 ? (
          <p className="text-sm text-slate-400">
            No distribution data available yet.
          </p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {distribution.map((d) => {
              const style = ORGAN_STYLES[d._id] || {
                emoji: "🩺",
                color: "from-slate-300 to-slate-400",
              };
              const pct = Math.round(((d.count || 0) / maxCount) * 100);
              return (
                <div key={d._id} className="flex items-center gap-3">
                  <span className="w-32 text-sm text-slate-700 truncate flex items-center gap-1">
                    <span>{style.emoji}</span>
                    {d._id || "Unknown"}
                  </span>
                  <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${style.color} rounded-full`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-sm font-bold text-slate-800">
                    {d.count || 0}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* KPI summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Entries" value={counts.total} emoji="📋" accent="sky" />
        <StatCard label="Actively Listed" value={counts.listed} emoji="✅" accent="teal" />
        <StatCard label="Offer Under Review" value={counts.offer} emoji="🔄" accent="amber" />
        <StatCard label="Transplanted" value={counts.transplanted} emoji="🏆" accent="teal" />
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
            onClick={() => setFilters({ status: "", organ: "" })}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {loading ? (
        <Loading label="Loading waiting list..." />
      ) : entries.length === 0 ? (
        <EmptyState
          emoji="🗂️"
          title="No matching entries"
          subtitle="Adjust the filters above to find waiting-list registrations."
        />
      ) : (
        <DataTable
          columns={[
            { key: "reg", label: "Reg. No" },
            { key: "recipient", label: "Recipient" },
            { key: "hospital", label: "Hospital" },
            { key: "organ", label: "Organ" },
            { key: "blood", label: "Blood" },
            { key: "priority", label: "Priority" },
            { key: "status", label: "Status" },
            { key: "registered", label: "Listed On" },
          ]}
          rows={entries}
          renderRow={(reg) => (
            <tr
              key={reg._id}
              className="hover:bg-slate-50 cursor-pointer"
              onClick={() => setSelected(reg)}
            >
              <td className="px-4 py-3 font-mono text-xs text-slate-600">
                {reg.registrationNumber || "—"}
              </td>
              <td className="px-4 py-3 font-medium text-slate-800">
                {recipientName(reg)}
              </td>
              <td className="px-4 py-3 text-slate-700">
                {reg.hospital?.name || "—"}
              </td>
              <td className="px-4 py-3">
                <span className="inline-flex items-center gap-1">
                  <span>{ORGAN_STYLES[reg.organ]?.emoji || "🩺"}</span>
                  {reg.organ || "—"}
                </span>
              </td>
              <td className="px-4 py-3 font-semibold text-rose-600">
                {reg.bloodGroup || "—"}
              </td>
              <td className="px-4 py-3">
                {reg.medicalPriority ? (
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-1 rounded-full ${
                      PRIORITY_BADGE[reg.medicalPriority] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {prettify(reg.medicalPriority)}
                  </span>
                ) : (
                  "—"
                )}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={reg.status} />
              </td>
              <td className="px-4 py-3 text-slate-500 text-xs">
                {fmtDate(reg.registeredAt || reg.createdAt)}
              </td>
            </tr>
          )}
        />
      )}

      {/* Detail modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.organ || "Organ"} — ${recipientName(selected)}` : ""}
        footer={
          <button className="btn-secondary" onClick={() => setSelected(null)}>
            Close
          </button>
        }
      >
        {!selected ? (
          <p>No entry selected.</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Registration No</p>
                <p className="font-mono font-semibold text-slate-800">
                  {selected.registrationNumber || "—"}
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
                <p className="text-xs text-slate-400">Hospital</p>
                <p className="font-semibold text-slate-800">
                  {selected.hospital?.name || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Blood group</p>
                <p className="font-semibold text-rose-600">
                  {selected.bloodGroup || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Medical priority</p>
                <p className="font-semibold text-slate-800">
                  {selected.medicalPriority ? prettify(selected.medicalPriority) : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Listed on</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.registeredAt || selected.createdAt)}
                </p>
              </div>
              {selected.medicalCondition && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Medical condition</p>
                  <p className="text-slate-700 whitespace-pre-wrap">
                    {selected.medicalCondition}
                  </p>
                </div>
              )}
              {selected.clinicalNotes && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Clinical notes</p>
                  <p className="text-slate-700 whitespace-pre-wrap">
                    {selected.clinicalNotes}
                  </p>
                </div>
              )}
            </div>

            {/* Status history */}
            {selected.statusHistory && selected.statusHistory.length > 0 && (
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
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

            <div className="border-t border-slate-100 pt-4 text-xs text-slate-400">
              This is a read-only audit view. Status changes are performed by
              the hospital staff who manage the patient's registration.
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
