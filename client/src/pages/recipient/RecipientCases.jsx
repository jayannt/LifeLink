import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import EmptyState from "../../components/EmptyState";
import Modal from "../../components/Modal";
import ProgressBar from "../../components/ProgressBar";
import { Loading, ErrorBox } from "../../components/Loading";
import {
  ORGAN_STYLES,
  prettify,
  TRANSPLANT_STAGES,
} from "../../lib/constants";

// RecipientCases — list of the recipient's own transplant cases. Recipients
// see a stripped view (caseId, organ, status, statusHistory, scheduledDate,
// hospital name) — detailed clinical information is hidden for privacy.
export default function RecipientCases() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cases, setCases] = useState([]);
  const [selected, setSelected] = useState(null); // case detail
  const [modalLoading, setModalLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/transplant-cases");
      setCases(data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load transplant cases");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Open the detail modal — fetches the full case (with statusHistory etc.).
  const openDetail = async (c) => {
    setSelected(c);
    setModalLoading(true);
    try {
      const { data } = await api.get(`/transplant-cases/${c._id}`);
      setSelected(data);
    } catch {
      // Fallback to the summary already in state.
      setSelected(c);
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

  if (loading)
    return (
      <DashboardLayout title="Transplant Cases">
        <Loading label="Loading transplant cases..." />
      </DashboardLayout>
    );
  if (error)
    return (
      <DashboardLayout title="Transplant Cases">
        <ErrorBox message={error} />
      </DashboardLayout>
    );

  const counts = {
    total: cases.length,
    active: cases.filter((c) =>
      !["completed", "cancelled"].includes(c.status),
    ).length,
    scheduled: cases.filter((c) => c.status === "scheduled").length,
    completed: cases.filter((c) => c.status === "completed").length,
  };

  return (
    <DashboardLayout
      title="Transplant Cases"
      subtitle="Transplant cases you are involved in. Detailed clinical information is kept private."
      actions={
        <Link to="/recipient/waiting-list" className="btn-secondary">
          Waiting-list Status
        </Link>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Cases" value={counts.total} emoji="🏥" accent="sky" />
        <StatCard label="Active" value={counts.active} emoji="🔄" accent="teal" />
        <StatCard label="Scheduled" value={counts.scheduled} emoji="🗓️" accent="teal" />
        <StatCard label="Completed" value={counts.completed} emoji="✅" accent="teal" />
      </div>

      {/* Privacy notice */}
      <div className="card p-5 mb-6 bg-gradient-to-br from-sky-50 to-teal-50 border-sky-100">
        <div className="flex items-start gap-3">
          <p className="text-2xl">🔒</p>
          <div className="text-sm">
            <p className="font-bold text-sky-900">Privacy notice</p>
            <p className="text-sky-800 mt-1">
              For privacy, detailed clinical information is not shown here.
              Donor identities are never disclosed. Contact your hospital for
              medical details about your case.
            </p>
          </div>
        </div>
      </div>

      {cases.length === 0 ? (
        <EmptyState
          emoji="📭"
          title="No transplant cases yet"
          subtitle="When a transplant case is created for you, it will appear here with its current status."
          action={
            <Link to="/recipient/waiting-list" className="btn-secondary">
              ← View Waiting-list
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {cases.map((c) => {
            const style = ORGAN_STYLES[c.organ] || {
              emoji: "🩺",
              color: "from-slate-400 to-slate-500",
            };
            return (
              <button
                key={c._id}
                onClick={() => openDetail(c)}
                className="card p-4 w-full text-left flex flex-wrap items-center justify-between gap-4 hover:shadow-md transition cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${style.color} flex items-center justify-center text-xl`}
                  >
                    {style.emoji}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">
                      {c.organ} · Case{" "}
                      <span className="font-mono">{c.caseId}</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {c.hospital?.name || "Hospital"} · Scheduled{" "}
                      {fmtDate(c.scheduledDate)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={c.status} />
                  <span className="text-xs text-teal-700 font-semibold">
                    View details →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Detail modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.organ} — Case ${selected.caseId}` : ""}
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
            {/* Summary grid */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Case ID</p>
                <p className="font-mono font-semibold text-slate-800">
                  {selected.caseId}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <StatusBadge status={selected.status} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Organ</p>
                <p className="font-semibold text-slate-800">
                  {selected.organ}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Hospital</p>
                <p className="font-semibold text-slate-800">
                  {selected.hospital?.name || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Scheduled date</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.scheduledDate)}
                </p>
              </div>
              {selected.completedDate && (
                <div>
                  <p className="text-xs text-slate-400">Completed date</p>
                  <p className="font-semibold text-slate-800">
                    {fmtDate(selected.completedDate)}
                  </p>
                </div>
              )}
            </div>

            {/* Progress tracker */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                Workflow Progress
              </p>
              <ProgressBar
                stages={TRANSPLANT_STAGES.map((s) => ({
                  key: s,
                  label: prettify(s),
                }))}
                current={selected.status}
              />
            </div>

            {/* Status history timeline */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                Status History
              </p>
              {selected.statusHistory && selected.statusHistory.length > 0 ? (
                <ol className="space-y-2 max-h-60 overflow-y-auto">
                  {selected.statusHistory
                    .slice()
                    .reverse()
                    .map((h, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 text-sm"
                      >
                        <span className="w-2 h-2 rounded-full bg-teal-500 mt-1.5 shrink-0" />
                        <div>
                          <p className="font-semibold text-slate-800">
                            {prettify(h.status)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {h.changedAt
                              ? new Date(h.changedAt).toLocaleString()
                              : "—"}
                            {h.notes ? ` · ${h.notes}` : ""}
                          </p>
                        </div>
                      </li>
                    ))}
                </ol>
              ) : (
                <p className="text-sm text-slate-400">
                  No status history available yet.
                </p>
              )}
            </div>

            {/* Privacy reminder inside modal */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">
                🔒 Donor identities and detailed clinical records are not shown
                here. Please contact your hospital for medical information.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
