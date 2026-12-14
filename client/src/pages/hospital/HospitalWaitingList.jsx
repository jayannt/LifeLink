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
import { ORGANS, ORGAN_STYLES, prettify } from "../../lib/constants";

// HospitalWaitingList — hospital-side view of the active waiting list. Shows
// an organ-distribution summary at the top (from /reports/organ-distribution),
// then a paginated table of waiting-list entries. Defaults the status filter
// to "listed" so the most actionable patients are surfaced first. The detail
// modal mirrors HospitalRecipients' status-change control.
const STATUS_OPTIONS = [
  "listed",
  "transplant_offer_under_review",
  "eligible_for_listing",
  "temporarily_inactive",
  "temporarily_ineligible",
  "medical_review",
  "awaiting_reports",
  "transplanted",
  "removed_from_list",
];

const PRIORITY_OPTIONS = ["routine", "urgent", "highly_urgent", "super_urgent"];

const PRIORITY_BADGE = {
  routine: "bg-slate-100 text-slate-700",
  urgent: "bg-amber-100 text-amber-700",
  highly_urgent: "bg-orange-100 text-orange-700",
  super_urgent: "bg-rose-100 text-rose-700",
};

// Local waiting-list stage tracker (matches the recipient-facing page).
const WAITING_LIST_STAGES = [
  { key: "application_submitted", label: "Submitted" },
  { key: "medical_review", label: "Medical Review" },
  { key: "eligible_for_listing", label: "Eligible" },
  { key: "listed", label: "Listed" },
  { key: "transplant_offer_under_review", label: "Offer Review" },
  { key: "transplanted", label: "Transplanted" },
];

export default function HospitalWaitingList() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [entries, setEntries] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ status: "listed", organ: "" });

  const [distribution, setDistribution] = useState([]);
  const [selected, setSelected] = useState(null);
  const [statusForm, setStatusForm] = useState({
    status: "",
    medicalPriority: "",
    reason: "",
    clinicalNotes: "",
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
      if (f.organ) params.organ = f.organ;
      const { data } = await api.get("/recipients/registrations", { params });
      setEntries(data?.data || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load waiting list");
    } finally {
      setLoading(false);
    }
  }, []);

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
    load(page, filters);
  }, [page, filters, load]);

  const maxCount = Math.max(1, ...distribution.map((d) => d.count || 0));

  const openDetail = (reg) => {
    setSelected(reg);
    setStatusForm({
      status: "",
      medicalPriority: reg.medicalPriority || "",
      reason: "",
      clinicalNotes: reg.clinicalNotes || "",
    });
    setStatusError("");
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
        clinicalNotes: statusForm.clinicalNotes || undefined,
      };
      if (statusForm.medicalPriority)
        payload.medicalPriority = statusForm.medicalPriority;
      const { data } = await api.put(
        `/recipients/registrations/${selected._id}/status`,
        payload,
      );
      setSelected(data);
      setToast("Waiting-list entry updated.");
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

  const recipientName = (reg) =>
    reg.recipient?.fullName ||
    reg.recipient?.name ||
    reg.recipientProfile?.fullName ||
    reg.subjectName ||
    "—";

  return (
    <DashboardLayout
      title="Waiting List"
      subtitle="The active patients awaiting a transplant at your hospital, with an organ-distribution snapshot."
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

      {/* Organ distribution summary */}
      <section className="card p-5 mb-6">
        <h2 className="text-base font-bold text-slate-900 mb-1">
          Organ Distribution
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Counts of waiting-list registrations grouped by organ across all your
          hospital's entries.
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

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total"
          value={pagination?.total ?? 0}
          emoji="📋"
          accent="sky"
        />
        <StatCard
          label="Listed"
          value={entries.filter((r) => r.status === "listed").length}
          emoji="✅"
          accent="teal"
        />
        <StatCard
          label="Offer Review"
          value={entries.filter(
            (r) => r.status === "transplant_offer_under_review",
          ).length}
          emoji="🔄"
          accent="amber"
        />
        <StatCard
          label="Transplanted"
          value={entries.filter((r) => r.status === "transplanted").length}
          emoji="🏆"
          accent="teal"
        />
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
              setFilters({ status: "", organ: "" });
            }}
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
          subtitle="Adjust the filters above or wait for new registrations to be listed."
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "reg", label: "Reg. No" },
              { key: "recipient", label: "Recipient" },
              { key: "organ", label: "Organ" },
              { key: "blood", label: "Blood" },
              { key: "priority", label: "Priority" },
              { key: "status", label: "Status" },
              { key: "registered", label: "Listed On" },
            ]}
            rows={entries}
            renderRow={(reg) => {
              const highlight =
                reg.status === "listed" ||
                reg.status === "transplant_offer_under_review";
              return (
                <tr
                  key={reg._id}
                  className={`cursor-pointer ${
                    highlight ? "bg-teal-50/40" : ""
                  } hover:bg-slate-50`}
                  onClick={() => openDetail(reg)}
                >
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {reg.registrationNumber || "—"}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {recipientName(reg)}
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
                          PRIORITY_BADGE[reg.medicalPriority] ||
                          "bg-slate-100 text-slate-700"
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
              );
            }}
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
            ? `${selected.organ || "Organ"} — ${recipientName(selected)}`
            : ""
        }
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
                <p className="text-xs text-slate-400">Blood group</p>
                <p className="font-semibold text-rose-600">
                  {selected.bloodGroup || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Medical priority</p>
                <p className="font-semibold text-slate-800">
                  {selected.medicalPriority
                    ? prettify(selected.medicalPriority)
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Listed on</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.registeredAt || selected.createdAt)}
                </p>
              </div>
              {selected.clinicalNotes && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Clinical notes</p>
                  <p className="text-slate-700 whitespace-pre-wrap">
                    {selected.clinicalNotes}
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                Workflow Progress
              </p>
              <ProgressBar
                stages={WAITING_LIST_STAGES}
                current={selected.status}
              />
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-xs font-semibold text-slate-500 uppercase">
                Update Entry
              </p>
              {statusError && (
                <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">
                  {statusError}
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">New status</label>
                  <select
                    className="input"
                    value={statusForm.status}
                    onChange={(e) =>
                      setStatusForm((s) => ({
                        ...s,
                        status: e.target.value,
                      }))
                    }
                  >
                    <option value="">Select...</option>
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {prettify(s)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Medical priority</label>
                  <select
                    className="input"
                    value={statusForm.medicalPriority}
                    onChange={(e) =>
                      setStatusForm((s) => ({
                        ...s,
                        medicalPriority: e.target.value,
                      }))
                    }
                  >
                    <option value="">No change</option>
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {prettify(p)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Reason</label>
                <input
                  className="input"
                  value={statusForm.reason}
                  onChange={(e) =>
                    setStatusForm((s) => ({ ...s, reason: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="label">Clinical notes</label>
                <textarea
                  className="input"
                  rows={3}
                  value={statusForm.clinicalNotes}
                  onChange={(e) =>
                    setStatusForm((s) => ({
                      ...s,
                      clinicalNotes: e.target.value,
                    }))
                  }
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
