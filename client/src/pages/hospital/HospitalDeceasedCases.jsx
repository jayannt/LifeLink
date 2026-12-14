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
  BLOOD_GROUPS,
  DECEASED_STAGES,
  prettify,
} from "../../lib/constants";

// HospitalDeceasedCases — manage deceased donor cases. Create a new case from
// the "New Deceased Donor Case" modal, browse the paginated list, then open a
// detail modal showing the stage-history timeline and the ProgressBar built
// from DECEASED_STAGES. The "Advance to Next Stage" action calls
// PUT /api/deceased-donor-cases/:id/advance with notes plus the statutory
// medical board members (required when the next stage is the certification).
const DECEASED_STAGE_LABELS = DECEASED_STAGES.map((k) => ({
  key: k,
  label: k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
}));

// The stage at which the statutory medical board certification is recorded.
const CERTIFICATION_STAGE = "statutory_medical_board_certification";

const AGE_BRACKETS = ["0-17", "18-40", "41-60", "61+"];
const GENDER_OPTIONS = ["male", "female", "other"];

export default function HospitalDeceasedCases() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cases, setCases] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const emptyForm = {
    patientCode: "",
    donorBloodGroup: "",
    ageBracket: "18-40",
    gender: "male",
    organsForDonation: [],
    pledgeApplication: "",
  };
  const [form, setForm] = useState(emptyForm);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const [selected, setSelected] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Advance-stage form
  const [advance, setAdvance] = useState({
    notes: "",
    priorPledgeVerified: false,
    familyConsentObtained: false,
    familyConsentDetails: "",
    medicalBoardMembers: [],
  });
  const [boardMemberDraft, setBoardMemberDraft] = useState({
    name: "",
    designation: "",
    registrationNumber: "",
  });
  const [advancing, setAdvancing] = useState(false);
  const [advanceError, setAdvanceError] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async (p) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/deceased-donor-cases", {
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

  const toggleOrgan = (organ) => {
    setForm((f) => {
      const has = f.organsForDonation.includes(organ);
      return {
        ...f,
        organsForDonation: has
          ? f.organsForDonation.filter((o) => o !== organ)
          : [...f.organsForDonation, organ],
      };
    });
  };

  const submitCreate = async () => {
    setCreating(true);
    setFormError("");
    try {
      const payload = { ...form };
      if (!payload.pledgeApplication) delete payload.pledgeApplication;
      if (payload.organsForDonation.length === 0) {
        throw { response: { data: { message: "Select at least one organ." } } };
      }
      await api.post("/deceased-donor-cases", payload);
      setForm(emptyForm);
      setAddOpen(false);
      setToast("Deceased donor case created.");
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
    setAdvance({
      notes: "",
      priorPledgeVerified: false,
      familyConsentObtained: false,
      familyConsentDetails: "",
      medicalBoardMembers: [],
    });
    setBoardMemberDraft({ name: "", designation: "", registrationNumber: "" });
    setAdvanceError("");
    try {
      const { data } = await api.get(`/deceased-donor-cases/${c._id}`);
      setSelected(data);
    } catch {
      /* fall back to summary */
    } finally {
      setModalLoading(false);
    }
  };

  // Determine if the next stage will be the certification stage so we know to
  // surface the medical-board-member form.
  const nextStageNeedsBoard = () => {
    if (!selected?.currentStage) return false;
    const idx = DECEASED_STAGE_LABELS.findIndex(
      (s) => s.key === selected.currentStage,
    );
    return DECEASED_STAGE_LABELS[idx + 1]?.key === CERTIFICATION_STAGE;
  };

  const addBoardMember = () => {
    if (!boardMemberDraft.name || !boardMemberDraft.designation) {
      setAdvanceError("Board member name and designation are required.");
      return;
    }
    setAdvance((a) => ({
      ...a,
      medicalBoardMembers: [...a.medicalBoardMembers, { ...boardMemberDraft }],
    }));
    setBoardMemberDraft({ name: "", designation: "", registrationNumber: "" });
    setAdvanceError("");
  };

  const removeBoardMember = (i) => {
    setAdvance((a) => ({
      ...a,
      medicalBoardMembers: a.medicalBoardMembers.filter((_, idx) => idx !== i),
    }));
  };

  const submitAdvance = async () => {
    if (!selected) return;
    setAdvancing(true);
    setAdvanceError("");
    try {
      const payload = { notes: advance.notes || undefined };
      if (nextStageNeedsBoard()) {
        if (advance.medicalBoardMembers.length === 0) {
          throw {
            response: {
              data: {
                message:
                  "At least one medical board member is required for statutory certification.",
              },
            },
          };
        }
        payload.medicalBoardMembers = advance.medicalBoardMembers;
        payload.priorPledgeVerified = advance.priorPledgeVerified;
        payload.familyConsentObtained = advance.familyConsentObtained;
        payload.familyConsentDetails = advance.familyConsentDetails || undefined;
      }
      const { data } = await api.put(
        `/deceased-donor-cases/${selected._id}/advance`,
        payload,
      );
      setSelected(data);
      setAdvance({
        notes: "",
        priorPledgeVerified: false,
        familyConsentObtained: false,
        familyConsentDetails: "",
        medicalBoardMembers: [],
      });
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

  const organsList = (arr) =>
    Array.isArray(arr) && arr.length > 0 ? arr.join(", ") : "—";

  return (
    <DashboardLayout
      title="Deceased Donor Cases"
      subtitle="Manage deceased donor cases from identification through organ retrieval and follow-up."
      actions={
        <button
          className="btn-primary"
          onClick={() => {
            setForm(emptyForm);
            setFormError("");
            setAddOpen(true);
          }}
        >
          + New Deceased Donor Case
        </button>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Cases"
          value={pagination?.total ?? 0}
          emoji="🕯️"
          accent="teal"
        />
        <StatCard
          label="Active"
          value={cases.filter((c) => c.status !== "completed" && c.status !== "cancelled").length}
          emoji="🔄"
          accent="amber"
        />
        <StatCard
          label="Awaiting Retrieval"
          value={cases.filter((c) =>
            ["organ_retrieval_authorisation", "organ_retrieval"].includes(
              c.currentStage,
            ),
          ).length}
          emoji="🫀"
          accent="rose"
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
          emoji="🕯️"
          title="No deceased donor cases yet"
          subtitle="Create a new case when a potential deceased donor is identified."
          action={
            <button
              className="btn-primary"
              onClick={() => {
                setForm(emptyForm);
                setFormError("");
                setAddOpen(true);
              }}
            >
              + New Deceased Donor Case
            </button>
          }
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "caseId", label: "Case ID" },
              { key: "patient", label: "Patient Code" },
              { key: "blood", label: "Blood" },
              { key: "organs", label: "Organs" },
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
                  {c.patientCode || "—"}
                </td>
                <td className="px-4 py-3 font-semibold text-rose-600">
                  {c.donorBloodGroup || "—"}
                </td>
                <td className="px-4 py-3 text-slate-600 text-xs">
                  {organsList(c.organsForDonation)}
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

      {/* Create case modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="New Deceased Donor Case"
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
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="label">Patient code *</label>
              <input
                className="input"
                value={form.patientCode}
                onChange={(e) => set("patientCode", e.target.value)}
                placeholder="Hospital patient identifier"
              />
            </div>
            <div>
              <label className="label">Donor blood group *</label>
              <select
                className="input"
                value={form.donorBloodGroup}
                onChange={(e) => set("donorBloodGroup", e.target.value)}
              >
                <option value="">Select...</option>
                {BLOOD_GROUPS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Age bracket</label>
              <select
                className="input"
                value={form.ageBracket}
                onChange={(e) => set("ageBracket", e.target.value)}
              >
                {AGE_BRACKETS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Gender</label>
              <select
                className="input"
                value={form.gender}
                onChange={(e) => set("gender", e.target.value)}
              >
                {GENDER_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {prettify(g)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Organs for donation *</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {ORGANS.map((organ) => {
                const checked = form.organsForDonation.includes(organ);
                return (
                  <label
                    key={organ}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer text-sm ${
                      checked
                        ? "border-teal-500 bg-teal-50 text-teal-800"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleOrgan(organ)}
                      className="accent-teal-600"
                    />
                    <span>
                      {ORGAN_STYLES[organ]?.emoji || "🩺"} {organ}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <div>
            <label className="label">Pledge application ID (optional)</label>
            <input
              className="input"
              value={form.pledgeApplication}
              onChange={(e) => set("pledgeApplication", e.target.value)}
              placeholder="If a prior pledge exists, paste its ID"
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
                <p className="text-xs text-slate-400">Patient code</p>
                <p className="font-semibold text-slate-800">
                  {selected.patientCode || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Blood group</p>
                <p className="font-semibold text-rose-600">
                  {selected.donorBloodGroup || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Age / Gender</p>
                <p className="font-semibold text-slate-800">
                  {selected.ageBracket || "—"} · {prettify(selected.gender || "")}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <StatusBadge status={selected.status} />
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-400">Organs for donation</p>
                <p className="font-semibold text-slate-800">
                  {organsList(selected.organsForDonation)}
                </p>
              </div>
              {selected.brainDeathInfo && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Brain death info</p>
                  <p className="text-slate-700 whitespace-pre-wrap">
                    {typeof selected.brainDeathInfo === "string"
                      ? selected.brainDeathInfo
                      : JSON.stringify(selected.brainDeathInfo)}
                  </p>
                </div>
              )}
              {selected.consentInfo && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Consent info</p>
                  <p className="text-slate-700 whitespace-pre-wrap">
                    {typeof selected.consentInfo === "string"
                      ? selected.consentInfo
                      : JSON.stringify(selected.consentInfo)}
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
                  stages={DECEASED_STAGE_LABELS}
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
                  value={advance.notes}
                  onChange={(e) =>
                    setAdvance((a) => ({ ...a, notes: e.target.value }))
                  }
                  placeholder="Optional notes for this stage transition"
                />
              </div>

              {nextStageNeedsBoard() && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2">
                  <p className="text-xs font-semibold text-amber-800 uppercase">
                    Statutory Medical Board Certification
                  </p>
                  <label className="flex items-center gap-2 text-sm text-amber-900">
                    <input
                      type="checkbox"
                      checked={advance.priorPledgeVerified}
                      onChange={(e) =>
                        setAdvance((a) => ({
                          ...a,
                          priorPledgeVerified: e.target.checked,
                        }))
                      }
                      className="accent-amber-600"
                    />
                    Prior pledge verified
                  </label>
                  <label className="flex items-center gap-2 text-sm text-amber-900">
                    <input
                      type="checkbox"
                      checked={advance.familyConsentObtained}
                      onChange={(e) =>
                        setAdvance((a) => ({
                          ...a,
                          familyConsentObtained: e.target.checked,
                        }))
                      }
                      className="accent-amber-600"
                    />
                    Family consent obtained
                  </label>
                  {advance.familyConsentObtained && (
                    <input
                      className="input"
                      value={advance.familyConsentDetails}
                      onChange={(e) =>
                        setAdvance((a) => ({
                          ...a,
                          familyConsentDetails: e.target.value,
                        }))
                      }
                      placeholder="Family consent details"
                    />
                  )}
                  <div className="grid md:grid-cols-3 gap-2">
                    <input
                      className="input"
                      placeholder="Board member name"
                      value={boardMemberDraft.name}
                      onChange={(e) =>
                        setBoardMemberDraft((b) => ({
                          ...b,
                          name: e.target.value,
                        }))
                      }
                    />
                    <input
                      className="input"
                      placeholder="Designation"
                      value={boardMemberDraft.designation}
                      onChange={(e) =>
                        setBoardMemberDraft((b) => ({
                          ...b,
                          designation: e.target.value,
                        }))
                      }
                    />
                    <input
                      className="input"
                      placeholder="Reg. no."
                      value={boardMemberDraft.registrationNumber}
                      onChange={(e) =>
                        setBoardMemberDraft((b) => ({
                          ...b,
                          registrationNumber: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-secondary !py-2"
                    onClick={addBoardMember}
                  >
                    + Add Board Member
                  </button>
                  {advance.medicalBoardMembers.length > 0 && (
                    <ul className="text-xs text-slate-700 space-y-1">
                      {advance.medicalBoardMembers.map((m, i) => (
                        <li
                          key={i}
                          className="flex items-center justify-between bg-white rounded-lg px-2 py-1 border border-amber-100"
                        >
                          <span>
                            {m.name} ({m.designation}
                            {m.registrationNumber ? `, ${m.registrationNumber}` : ""})
                          </span>
                          <button
                            type="button"
                            className="text-rose-600 hover:underline"
                            onClick={() => removeBoardMember(i)}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <button
                className="btn-primary disabled:opacity-60"
                onClick={submitAdvance}
                disabled={advancing || selected.status === "completed"}
              >
                {advancing
                  ? "Advancing..."
                  : selected.status === "completed"
                    ? "Case Completed"
                    : "Advance to Next Stage"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
