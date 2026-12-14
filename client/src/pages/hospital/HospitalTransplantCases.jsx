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
  ORGAN_STYLES,
  TRANSPLANT_STAGES,
  prettify,
} from "../../lib/constants";

// HospitalTransplantCases — manage transplant cases. Each case is initiated
// from an accepted organ offer; the "Initiate Case" modal collects the offer
// ID. The detail modal shows the statusHistory timeline, the
// TRANSPLANT_STAGE_LABELS progress bar, the assigned surgeon, and a status
// change control that calls PUT /api/transplant-cases/:id/status.
const TRANSPLANT_STAGE_LABELS = TRANSPLANT_STAGES.map((k) => ({
  key: k,
  label: k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
}));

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

const toDateInput = (s) =>
  s ? new Date(s).toISOString().slice(0, 10) : "";

export default function HospitalTransplantCases() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cases, setCases] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [offerId, setOfferId] = useState("");

  const [selected, setSelected] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [statusForm, setStatusForm] = useState({
    status: "",
    reason: "",
    notes: "",
    scheduledDate: "",
  });
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async (p) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/transplant-cases", {
        params: { page: p, limit: 10 },
      });
      setCases(data?.data || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load cases");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load]);

  const submitCreate = async () => {
    setCreating(true);
    setFormError("");
    try {
      if (!offerId) {
        throw {
          response: {
            data: { message: "Please enter an accepted organ offer ID." },
          },
        };
      }
      await api.post("/transplant-cases", { organOffer: offerId });
      setOfferId("");
      setAddOpen(false);
      setToast("Transplant case initiated.");
      setTimeout(() => setToast(""), 4000);
      setPage(1);
      load(1);
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to initiate case");
    } finally {
      setCreating(false);
    }
  };

  const openDetail = async (c) => {
    setSelected(c);
    setModalLoading(true);
    setStatusForm({ status: "", reason: "", notes: "", scheduledDate: "" });
    setStatusError("");
    try {
      const { data } = await api.get(`/transplant-cases/${c._id}`);
      setSelected(data);
    } catch {
      /* fall back to summary */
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
      const payload = { status: statusForm.status };
      if (statusForm.reason) payload.reason = statusForm.reason;
      if (statusForm.notes) payload.notes = statusForm.notes;
      if (statusForm.status === "scheduled" && statusForm.scheduledDate)
        payload.scheduledDate = statusForm.scheduledDate;
      const { data } = await api.put(
        `/transplant-cases/${selected._id}/status`,
        payload,
      );
      setSelected(data);
      setToast("Transplant case status updated.");
      setTimeout(() => setToast(""), 4000);
      load(page);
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

  const recipientName = (c) =>
    c.recipient?.fullName ||
    c.recipient?.name ||
    c.waitingListEntry?.recipient?.fullName ||
    c.organOffer?.offeredToHospital?.name ||
    "—";

  return (
    <DashboardLayout
      title="Transplant Cases"
      subtitle="Manage end-to-end transplant cases from initiation through scheduling and completion."
      actions={
        <button
          className="btn-primary"
          onClick={() => {
            setOfferId("");
            setFormError("");
            setAddOpen(true);
          }}
        >
          + Initiate Case
        </button>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Cases"
          value={pagination?.total ?? 0}
          emoji="🩺"
          accent="teal"
        />
        <StatCard
          label="In Progress"
          value={cases.filter((c) =>
            !["completed", "cancelled"].includes(c.status),
          ).length}
          emoji="🔄"
          accent="amber"
        />
        <StatCard
          label="Scheduled"
          value={cases.filter((c) => c.status === "scheduled").length}
          emoji="📅"
          accent="sky"
        />
        <StatCard
          label="Completed"
          value={cases.filter((c) => c.status === "completed").length}
          emoji="🏆"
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

      {loading ? (
        <Loading label="Loading cases..." />
      ) : cases.length === 0 ? (
        <EmptyState
          emoji="🩺"
          title="No transplant cases yet"
          subtitle="Initiate a case from an accepted organ offer to begin the transplant workflow."
          action={
            <button
              className="btn-primary"
              onClick={() => {
                setOfferId("");
                setFormError("");
                setAddOpen(true);
              }}
            >
              + Initiate Case
            </button>
          }
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "caseId", label: "Case ID" },
              { key: "recipient", label: "Recipient" },
              { key: "organ", label: "Organ" },
              { key: "status", label: "Status" },
              { key: "scheduled", label: "Scheduled" },
            ]}
            rows={cases}
            renderRow={(c) => (
              <tr
                key={c._id}
                className="hover:bg-slate-50 cursor-pointer"
                onClick={() => openDetail(c)}
              >
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {c.caseId || c._id?.slice(-6)}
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
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
                <td className="px-4 py-3 text-slate-500 text-xs">
                  {fmtDate(c.scheduledDate)}
                </td>
              </tr>
            )}
          />
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}

      {/* Initiate modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Initiate Transplant Case"
        footer={
          <>
            <button
              className="btn-secondary"
              onClick={() => setAddOpen(false)}
              disabled={creating}
            >
              Cancel
            </button>
            <button
              className="btn-primary disabled:opacity-60"
              onClick={submitCreate}
              disabled={creating}
            >
              {creating ? "Initiating..." : "Initiate Case"}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          {formError && (
            <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">
              {formError}
            </p>
          )}
          <div className="rounded-xl bg-sky-50 border border-sky-100 p-3 text-sm text-sky-800">
            The organ offer must be in <strong>accepted</strong> status before
            a transplant case can be initiated.
          </div>
          <div>
            <label className="label">Organ offer ID *</label>
            <input
              className="input"
              value={offerId}
              onChange={(e) => setOfferId(e.target.value)}
              placeholder="Paste the accepted organ offer ID"
            />
          </div>
        </div>
      </Modal>

      {/* Detail modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `Case ${selected.caseId || selected._id?.slice(-6)}`
            : ""
        }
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
                <p className="text-xs text-slate-400">Recipient</p>
                <p className="font-semibold text-slate-800">
                  {recipientName(selected)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Organ</p>
                <p className="font-semibold text-slate-800">
                  {ORGAN_STYLES[selected.organ]?.emoji || "🩺"}{" "}
                  {selected.organ || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <StatusBadge status={selected.status} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Scheduled date</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.scheduledDate)}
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
                <p className="text-xs text-slate-400">Hospital</p>
                <p className="font-semibold text-slate-800">
                  {selected.hospital?.name || "—"}
                </p>
              </div>
            </div>

            {/* Stage progress */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                Workflow Progress
              </p>
              <div className="max-h-32 overflow-x-auto">
                <ProgressBar
                  stages={TRANSPLANT_STAGE_LABELS}
                  current={selected.status}
                />
              </div>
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

            {/* Status change */}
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
                  <option value="">Select...</option>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {prettify(s)}
                    </option>
                  ))}
                </select>
              </div>
              {statusForm.status === "scheduled" && (
                <div>
                  <label className="label">Scheduled date</label>
                  <input
                    type="date"
                    className="input"
                    value={statusForm.scheduledDate}
                    onChange={(e) =>
                      setStatusForm((s) => ({
                        ...s,
                        scheduledDate: e.target.value,
                      }))
                    }
                  />
                </div>
              )}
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
                <label className="label">Notes</label>
                <textarea
                  className="input"
                  rows={2}
                  value={statusForm.notes}
                  onChange={(e) =>
                    setStatusForm((s) => ({ ...s, notes: e.target.value }))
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
