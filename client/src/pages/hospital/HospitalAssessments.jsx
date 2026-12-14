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
import { prettify } from "../../lib/constants";

// HospitalAssessments — record and browse medical assessments. The "Record
// Assessment" modal collects the assessment type, the related entity IDs (at
// least one should be provided), clinical notes, findings, recommendation,
// suitability and decision. The DataTable summarises all assessments; the
// detail modal shows the full record.
const ASSESSMENT_TYPES = [
  "donor_initial_screening",
  "donor_detailed_medical",
  "donor_psychological",
  "donor_suitability",
  "recipient_readiness",
  "recipient_eligibility",
  "deceased_donor_suitability",
  "organ_specific",
  "follow_up",
];

const SUITABILITY_OPTIONS = [
  "suitable",
  "unsuitable",
  "conditionally_suitable",
  "pending",
];

const DECISION_OPTIONS = ["approved", "rejected", "on_hold", "pending"];

export default function HospitalAssessments() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [assessments, setAssessments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const emptyForm = {
    assessmentType: "donor_initial_screening",
    donorApplication: "",
    livingDonorCase: "",
    deceasedDonorCase: "",
    waitingListEntry: "",
    clinicalNotes: "",
    findings: "",
    recommendation: "",
    suitability: "pending",
    decision: "pending",
    decisionReason: "",
  };
  const [form, setForm] = useState(emptyForm);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState("");

  const load = useCallback(async (p) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/medical-assessments", {
        params: { page: p, limit: 10 },
      });
      setAssessments(data?.data || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load assessments");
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
      const payload = { ...form };
      // Strip empty optional references.
      ["donorApplication", "livingDonorCase", "deceasedDonorCase", "waitingListEntry"].forEach(
        (k) => {
          if (!payload[k]) delete payload[k];
        },
      );
      await api.post("/medical-assessments", payload);
      setForm(emptyForm);
      setAddOpen(false);
      setToast("Assessment recorded.");
      setTimeout(() => setToast(""), 4000);
      setPage(1);
      load(1);
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to record assessment");
    } finally {
      setCreating(false);
    }
  };

  const openDetail = (a) => setSelected(a);

  const fmtDate = (s) =>
    s ? new Date(s).toLocaleString() : "—";

  const performerName = (a) =>
    a.performedBy?.name ||
    a.performedBy?.fullName ||
    (typeof a.performedBy === "string" ? a.performedBy : "—");

  return (
    <DashboardLayout
      title="Medical Assessments"
      subtitle="Record and audit the clinical assessments that drive donor and recipient eligibility decisions."
      actions={
        <button
          className="btn-primary"
          onClick={() => {
            setForm(emptyForm);
            setFormError("");
            setAddOpen(true);
          }}
        >
          + Record Assessment
        </button>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Assessments"
          value={pagination?.total ?? 0}
          emoji="🧪"
          accent="teal"
        />
        <StatCard
          label="Suitable"
          value={assessments.filter((a) => a.suitability === "suitable").length}
          emoji="✅"
          accent="teal"
        />
        <StatCard
          label="Approved"
          value={assessments.filter((a) => a.decision === "approved").length}
          emoji="🟢"
          accent="sky"
        />
        <StatCard
          label="On Hold / Pending"
          value={assessments.filter((a) =>
            ["on_hold", "pending"].includes(a.decision),
          ).length}
          emoji="⏳"
          accent="amber"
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
        <Loading label="Loading assessments..." />
      ) : assessments.length === 0 ? (
        <EmptyState
          emoji="🧪"
          title="No assessments yet"
          subtitle="Record your first medical assessment to start building the audit trail."
          action={
            <button
              className="btn-primary"
              onClick={() => {
                setForm(emptyForm);
                setFormError("");
                setAddOpen(true);
              }}
            >
              + Record Assessment
            </button>
          }
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "id", label: "Assessment ID" },
              { key: "type", label: "Type" },
              { key: "performedBy", label: "Performed By" },
              { key: "suitability", label: "Suitability" },
              { key: "decision", label: "Decision" },
              { key: "assessedAt", label: "Assessed" },
            ]}
            rows={assessments}
            renderRow={(a) => (
              <tr
                key={a._id}
                className="hover:bg-slate-50 cursor-pointer"
                onClick={() => openDetail(a)}
              >
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {a.assessmentId || a._id?.slice(-6)}
                </td>
                <td className="px-4 py-3 text-slate-700 text-xs">
                  {prettify(a.assessmentType)}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {performerName(a)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={a.suitability} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={a.decision} />
                </td>
                <td className="px-4 py-3 text-slate-500 text-xs">
                  {fmtDate(a.assessedAt || a.createdAt)}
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
        title="Record Medical Assessment"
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
              {creating ? "Saving..." : "Save Assessment"}
            </button>
          </>
        }
      >
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {formError && (
            <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">
              {formError}
            </p>
          )}
          <div>
            <label className="label">Assessment type *</label>
            <select
              className="input"
              value={form.assessmentType}
              onChange={(e) => set("assessmentType", e.target.value)}
            >
              {ASSESSMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {prettify(t)}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-slate-500 -mt-1">
            Provide at least one related entity ID below.
          </p>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="label">Donor application ID</label>
              <input
                className="input"
                value={form.donorApplication}
                onChange={(e) => set("donorApplication", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Living donor case ID</label>
              <input
                className="input"
                value={form.livingDonorCase}
                onChange={(e) => set("livingDonorCase", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Deceased donor case ID</label>
              <input
                className="input"
                value={form.deceasedDonorCase}
                onChange={(e) => set("deceasedDonorCase", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Waiting-list entry ID</label>
              <input
                className="input"
                value={form.waitingListEntry}
                onChange={(e) => set("waitingListEntry", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="label">Clinical notes</label>
            <textarea
              className="input"
              rows={2}
              value={form.clinicalNotes}
              onChange={(e) => set("clinicalNotes", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Findings</label>
            <textarea
              className="input"
              rows={2}
              value={form.findings}
              onChange={(e) => set("findings", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Recommendation</label>
            <textarea
              className="input"
              rows={2}
              value={form.recommendation}
              onChange={(e) => set("recommendation", e.target.value)}
            />
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="label">Suitability</label>
              <select
                className="input"
                value={form.suitability}
                onChange={(e) => set("suitability", e.target.value)}
              >
                {SUITABILITY_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {prettify(s)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Decision</label>
              <select
                className="input"
                value={form.decision}
                onChange={(e) => set("decision", e.target.value)}
              >
                {DECISION_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {prettify(d)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Decision reason</label>
            <textarea
              className="input"
              rows={2}
              value={form.decisionReason}
              onChange={(e) => set("decisionReason", e.target.value)}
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
            ? `Assessment ${selected.assessmentId || selected._id?.slice(-6)}`
            : ""
        }
        footer={
          <button className="btn-secondary" onClick={() => setSelected(null)}>
            Close
          </button>
        }
      >
        {!selected ? (
          <p>No assessment selected.</p>
        ) : (
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Type</p>
                <p className="font-semibold text-slate-800">
                  {prettify(selected.assessmentType)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Assessed</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.assessedAt || selected.createdAt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Performed by</p>
                <p className="font-semibold text-slate-800">
                  {performerName(selected)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Suitability</p>
                <StatusBadge status={selected.suitability} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Decision</p>
                <StatusBadge status={selected.decision} />
              </div>
              {selected.donorApplication && (
                <div>
                  <p className="text-xs text-slate-400">Donor application</p>
                  <p className="font-mono text-xs text-slate-700">
                    {String(selected.donorApplication)}
                  </p>
                </div>
              )}
              {selected.livingDonorCase && (
                <div>
                  <p className="text-xs text-slate-400">Living donor case</p>
                  <p className="font-mono text-xs text-slate-700">
                    {String(selected.livingDonorCase)}
                  </p>
                </div>
              )}
              {selected.deceasedDonorCase && (
                <div>
                  <p className="text-xs text-slate-400">Deceased donor case</p>
                  <p className="font-mono text-xs text-slate-700">
                    {String(selected.deceasedDonorCase)}
                  </p>
                </div>
              )}
              {selected.waitingListEntry && (
                <div>
                  <p className="text-xs text-slate-400">Waiting-list entry</p>
                  <p className="font-mono text-xs text-slate-700">
                    {String(selected.waitingListEntry)}
                  </p>
                </div>
              )}
            </div>
            {selected.clinicalNotes && (
              <div>
                <p className="text-xs text-slate-400">Clinical notes</p>
                <p className="text-slate-700 whitespace-pre-wrap">
                  {selected.clinicalNotes}
                </p>
              </div>
            )}
            {selected.findings && (
              <div>
                <p className="text-xs text-slate-400">Findings</p>
                <p className="text-slate-700 whitespace-pre-wrap">
                  {selected.findings}
                </p>
              </div>
            )}
            {selected.recommendation && (
              <div>
                <p className="text-xs text-slate-400">Recommendation</p>
                <p className="text-slate-700 whitespace-pre-wrap">
                  {selected.recommendation}
                </p>
              </div>
            )}
            {selected.decisionReason && (
              <div>
                <p className="text-xs text-slate-400">Decision reason</p>
                <p className="text-slate-700 whitespace-pre-wrap">
                  {selected.decisionReason}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
