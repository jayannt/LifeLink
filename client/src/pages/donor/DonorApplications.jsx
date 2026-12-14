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
  DONOR_STAGES,
} from "../../lib/constants";

// DonorApplications — list of the donor's own applications with a detail
// modal containing the status-history timeline, the DONOR_STAGES progress
// tracker, and a "Withdraw" action (the only status change a donor can make).
export default function DonorApplications() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applications, setApplications] = useState([]);
  const [selected, setSelected] = useState(null); // application detail
  const [modalLoading, setModalLoading] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/donor-applications/mine");
      setApplications(data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load applications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Open the detail modal — fetches the full application (with statusHistory etc.)
  const openDetail = async (app) => {
    setSelected(app);
    setModalLoading(true);
    try {
      const { data } = await api.get(`/donor-applications/${app._id}`);
      setSelected(data);
    } catch (err) {
      // Fallback to the summary already in state.
      setSelected(app);
    } finally {
      setModalLoading(false);
    }
  };

  const confirmWithdraw = async () => {
    if (!selected) return;
    setWithdrawing(true);
    setWithdrawError("");
    try {
      await api.put(`/donor-applications/${selected._id}/status`, {
        status: "withdrawn",
        reason: "Donor withdrew via dashboard",
      });
      setWithdrawOpen(false);
      setSelected(null);
      load();
    } catch (err) {
      setWithdrawError(
        err.response?.data?.message || "Withdrawal failed",
      );
    } finally {
      setWithdrawing(false);
    }
  };

  const canWithdraw = (status) =>
    !["withdrawn", "rejected", "closed", "approved_for_next_stage"].includes(
      status,
    );

  if (loading)
    return (
      <DashboardLayout title="My Applications">
        <Loading label="Loading applications..." />
      </DashboardLayout>
    );
  if (error)
    return (
      <DashboardLayout title="My Applications">
        <ErrorBox message={error} />
      </DashboardLayout>
    );

  const counts = {
    total: applications.length,
    active: applications.filter((a) =>
      canWithdraw(a.status),
    ).length,
    withdrawn: applications.filter((a) => a.status === "withdrawn").length,
    approved: applications.filter((a) => a.status === "approved_for_next_stage")
      .length,
  };

  return (
    <DashboardLayout
      title="My Applications"
      subtitle="Track the status of your living donation applications and deceased donor pledges."
      actions={
        <>
          <Link to="/donor/register" className="btn-primary">
            + Living Donation
          </Link>
          <Link to="/donor/pledge" className="btn-secondary">
            + Deceased Pledge
          </Link>
        </>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Applications" value={counts.total} emoji="📁" accent="teal" />
        <StatCard label="Active" value={counts.active} emoji="🔄" accent="teal" />
        <StatCard label="Approved" value={counts.approved} emoji="✅" accent="teal" />
        <StatCard label="Withdrawn" value={counts.withdrawn} emoji="↩️" accent="slate" />
      </div>

      {applications.length === 0 ? (
        <EmptyState
          emoji="📭"
          title="No applications yet"
          subtitle="Submit a living donor application or a deceased donation pledge to see it here."
          action={
            <div className="flex gap-2">
              <Link to="/donor/register" className="btn-primary">
                + Living Donation
              </Link>
              <Link to="/donor/pledge" className="btn-secondary">
                + Deceased Pledge
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-3">
          {applications.map((app) => {
            const style = ORGAN_STYLES[app.organ] || {
              emoji: "🩺",
              color: "from-slate-400 to-slate-500",
            };
            const created = new Date(app.createdAt).toLocaleDateString(
              undefined,
              { year: "numeric", month: "short", day: "numeric" },
            );
            return (
              <button
                key={app._id}
                onClick={() => openDetail(app)}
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
                      {app.organ} ·{" "}
                      <span className="text-rose-600">{app.bloodGroup}</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="font-medium">
                        {prettify(app.category)}
                      </span>{" "}
                      · {app.hospital?.name || "Hospital"} · Submitted {created}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                      Ref: {app.referenceNumber}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={app.status} />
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
        title={
          selected
            ? `${selected.organ} — ${prettify(selected.category)}`
            : ""
        }
        footer={
          selected && canWithdraw(selected.status) ? (
            <>
              <button
                className="btn-secondary"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
              <button
                className="px-5 py-2.5 rounded-xl font-semibold text-white bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700"
                onClick={() => {
                  setWithdrawError("");
                  setWithdrawOpen(true);
                }}
              >
                Withdraw Application
              </button>
            </>
          ) : (
            <button className="btn-secondary" onClick={() => setSelected(null)}>
              Close
            </button>
          )
        }
      >
        {!selected ? (
          <p>No application selected.</p>
        ) : modalLoading ? (
          <p className="text-sm text-slate-500">Loading details...</p>
        ) : (
          <div className="space-y-4">
            {/* Reference + summary */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Reference</p>
                <p className="font-mono font-semibold text-slate-800">
                  {selected.referenceNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <StatusBadge status={selected.status} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Blood group</p>
                <p className="font-semibold text-slate-800">
                  {selected.bloodGroup}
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
                  {new Date(selected.createdAt).toLocaleString()}
                </p>
              </div>
              {selected.recipientRelationship && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Notes</p>
                  <p className="font-semibold text-slate-800">
                    {selected.recipientRelationship}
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
          </div>
        )}
      </Modal>

      {/* Withdraw confirmation modal */}
      <Modal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        title="Withdraw this application?"
        footer={
          <>
            <button
              className="btn-secondary"
              onClick={() => setWithdrawOpen(false)}
              disabled={withdrawing}
            >
              Cancel
            </button>
            <button
              className="px-5 py-2.5 rounded-xl font-semibold text-white bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 disabled:opacity-60"
              onClick={confirmWithdraw}
              disabled={withdrawing}
            >
              {withdrawing ? "Withdrawing..." : "Yes, Withdraw"}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Withdrawing your application is final for this submission. You will
          need to submit a new application if you change your mind. Any
          verification work already performed by the hospital may be lost.
        </p>
        {withdrawError && (
          <p className="mt-3 text-sm text-rose-700 bg-rose-50 rounded-xl px-3 py-2">
            {withdrawError}
          </p>
        )}
      </Modal>
    </DashboardLayout>
  );
}
