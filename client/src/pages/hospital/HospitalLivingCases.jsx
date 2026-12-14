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
  LIVING_DONOR_STAGES,
  prettify,
} from "../../lib/constants";

// HospitalLivingCases — manage living donor cases. Each case is created from a
// living-category donor application; the "New Living Donor Case" modal lets
// the coordinator pick the application and optionally link a recipient. The
// detail modal shows the stageHistory timeline, the LIVING_STAGE_LABELS
// progress bar, and an "Advance Stage" action that calls
// PUT /api/living-donor-cases/:id/advance.
const LIVING_STAGE_LABELS = LIVING_DONOR_STAGES.map((k) => ({
  key: k,
  label: k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
}));

export default function HospitalLivingCases() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cases, setCases] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [apps, setApps] = useState([]);

  const emptyForm = {
    application: "",
    linkedRecipient: "",
    linkedRecipientProfile: "",
  };
  const [form, setForm] = useState(emptyForm);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const [selected, setSelected] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [advanceNotes, setAdvanceNotes] = useState("");
  const [advancing, setAdvancing] = useState(false);
  const [advanceError, setAdvanceError] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async (p) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/living-donor-cases", {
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

  // When the create modal opens, fetch living-category donor applications so
  // the coordinator can pick one.
  const openCreate = async () => {
    setForm(emptyForm);
    setFormError("");
    setAddOpen(true);
    try {
      const { data } = await api.get("/donor-applications", {
        params: { category: "living", limit: 50 },
      });
      setApps(data?.data || []);
    } catch {
      setApps([]);
    }
  };

  const submitCreate = async () => {
    setCreating(true);
    setFormError("");
    try {
      if (!form.application) {
        throw {
          response: {
            data: { message: "Please select a donor application." },
          },
        };
      }
      const payload = { application: form.application };
      if (form.linkedRecipient) payload.linkedRecipient = form.linkedRecipient;
      if (form.linkedRecipientProfile)
        payload.linkedRecipientProfile = form.linkedRecipientProfile;
      await api.post("/living-donor-cases", payload);
      setForm(emptyForm);
      setAddOpen(false);
      setToast("Living donor case created.");
      setTimeout(() => setToast(""), 4000);
      setPage(1);
      load(1);
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to create case");
    } finally {
      setCreating(false);
    }
  };

  const openDetail = async (c) => {
    setSelected(c);
    setModalLoading(true);
    setAdvanceNotes("");
    setAdvanceError("");
    try {
      const { data } = await api.get(`/living-donor-cases/${c._id}`);
      setSelected(data);
    } catch {
      /* fall back to summary */
    } finally {
      setModalLoading(false);
    }
  };

  const submitAdvance = async () => {
    if (!selected) return;
    setAdvancing(true);
    setAdvanceError("");
    try {
      const payload = {};
      if (advanceNotes) payload.notes = advanceNotes;
      const { data } = await api.put(
        `/living-donor-cases/${selected._id}/advance`,
        payload,
      );
      setSelected(data);
      setAdvanceNotes("");
      setToast("Case advanced to the next stage.");
      setTimeout(() => setToast(""), 4000);
      load(page);
    } catch (err) {
      setAdvanceError(err.response?.data?.message || "Failed to advance case");
    } finally {
      setAdvancing(false);
    }
  };

  const fmtDate = (s) =>
    s ? new Date(s).toLocaleString() : "—";

  const donorName = (c) =>
    c.donor?.fullName ||
    c.donor?.name ||
    c.application?.donor?.fullName ||
    c.application?.donor?.name ||
    c.application?.applicantName ||
    "—";

  return (
    <DashboardLayout
      title="Living Donor Cases"
      subtitle="Track living donor evaluations from initial screening through post-donation follow-up."
      actions={
        <button className="btn-primary" onClick={openCreate}>
          + New Living Donor Case
        </button>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Cases"
          value={pagination?.total ?? 0}
          emoji="🫀"
          accent="teal"
        />
        <StatCard
          label="In Evaluation"
          value={cases.filter((c) => c.status !== "completed" && c.status !== "cancelled").length}
          emoji="🧪"
          accent="amber"
        />
        <StatCard
          label="Awaiting Surgery"
          value={cases.filter((c) =>
            ["surgery_scheduling", "procedure_completion"].includes(
              c.currentStage,
            ),
          ).length}
          emoji="🏥"
          accent="sky"
        />
        <StatCard
          label="Completed"
          value={cases.filter((c) => c.status === "completed").length}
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

      {loading ? (
        <Loading label="Loading cases..." />
      ) : cases.length === 0 ? (
        <EmptyState
          emoji="🫀"
          title="No living donor cases yet"
          subtitle="Create a case from an approved living-category donor application."
          action={
            <button className="btn-primary" onClick={openCreate}>
              + New Living Donor Case
            </button>
          }
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "caseId", label: "Case ID" },
              { key: "donor", label: "Donor" },
              { key: "organ", label: "Organ" },
              { key: "blood", label: "Blood" },
              { key: "stage", label: "Stage" },
              { key: "status", label: "Status" },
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
                  {donorName(c)}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1">
                    <span>{ORGAN_STYLES[c.organ]?.emoji || "🩺"}</span>
                    {c.organ || "—"}
                  </span>
                </td>
                <td className="px-4 py-3 font-semibold text-rose-600">
                  {c.donorBloodGroup || c.application?.bloodGroup || "—"}
                </td>
                <td className="px-4 py-3 text-slate-700 text-xs">
                  {prettify(c.currentStage)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
              </tr>
            )}
          />
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}

      {/* Create modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="New Living Donor Case"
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
              {creating ? "Creating..." : "Create Case"}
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
          <div>
            <label className="label">Donor application *</label>
            <select
              className="input"
              value={form.application}
              onChange={(e) => set("application", e.target.value)}
            >
              <option value="">Select an application...</option>
              {apps.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.referenceNumber || a._id.slice(-6)} —{" "}
                  {a.donor?.fullName || a.applicantName || "Donor"} —{" "}
                  {a.organ || "Organ"}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-400 mt-1">
              Only living-category donor applications submitted to your hospital
              are listed.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="label">Linked recipient (optional)</label>
              <input
                className="input"
                value={form.linkedRecipient}
                onChange={(e) => set("linkedRecipient", e.target.value)}
                placeholder="Recipient user ID"
              />
            </div>
            <div>
              <label className="label">
                Linked recipient profile (optional)
              </label>
              <input
                className="input"
                value={form.linkedRecipientProfile}
                onChange={(e) =>
                  set("linkedRecipientProfile", e.target.value)
                }
                placeholder="Recipient profile ID"
              />
            </div>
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
                <p className="text-xs text-slate-400">Donor</p>
                <p className="font-semibold text-slate-800">
                  {donorName(selected)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Organ</p>
                <p className="font-semibold text-slate-800">
                  {selected.organ || selected.application?.organ || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Blood group</p>
                <p className="font-semibold text-rose-600">
                  {selected.donorBloodGroup ||
                    selected.application?.bloodGroup ||
                    "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <StatusBadge status={selected.status} />
              </div>
              {selected.linkedRecipient && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Linked recipient</p>
                  <p className="font-semibold text-slate-800">
                    {selected.linkedRecipient?.fullName ||
                      selected.linkedRecipient?.name ||
                      String(selected.linkedRecipient)}
                  </p>
                </div>
              )}
            </div>

            {/* Stage progress */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                Workflow Progress
              </p>
              <div className="max-h-32 overflow-x-auto">
                <ProgressBar
                  stages={LIVING_STAGE_LABELS}
                  current={selected.currentStage}
                />
              </div>
            </div>

            {/* Stage history */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                Stage History
              </p>
              {selected.stageHistory && selected.stageHistory.length > 0 ? (
                <ol className="space-y-2 max-h-48 overflow-y-auto">
                  {selected.stageHistory
                    .slice()
                    .reverse()
                    .map((h, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm">
                        <span className="w-2 h-2 rounded-full bg-teal-500 mt-1.5 shrink-0" />
                        <div>
                          <p className="font-semibold text-slate-800">
                            {prettify(h.stage || h.status)}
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
                <p className="text-sm text-slate-400">No history available.</p>
              )}
            </div>

            {/* Advance control */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-xs font-semibold text-slate-500 uppercase">
                Advance to Next Stage
              </p>
              {advanceError && (
                <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">
                  {advanceError}
                </p>
              )}
              <div>
                <label className="label">Notes</label>
                <textarea
                  className="input"
                  rows={2}
                  value={advanceNotes}
                  onChange={(e) => setAdvanceNotes(e.target.value)}
                  placeholder="Optional notes for this stage transition"
                />
              </div>
              <button
                className="btn-primary disabled:opacity-60"
                onClick={submitAdvance}
                disabled={advancing || selected.status === "completed"}
              >
                {advancing
                  ? "Advancing..."
                  : selected.status === "completed"
                    ? "Case Completed"
                    : "Advance Stage"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
