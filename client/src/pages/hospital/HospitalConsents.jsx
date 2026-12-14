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

// HospitalConsents — record and audit consent records. Authorised hospital
// staff create a consent entry with the consent type, subject identity and
// the related workflow entity (donor application / case / waiting-list entry /
// transplant case). The detail modal lets the same officer withdraw a consent
// (PUT /api/consents/:id/withdraw) with a reason.
const CONSENT_TYPES = [
  "living_donor_consent",
  "deceased_donor_pledge",
  "family_near_relative",
  "recipient_consent",
  "medical_procedure_consent",
  "withdrawal_of_consent",
];

export default function HospitalConsents() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [consents, setConsents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const emptyForm = {
    consentType: "living_donor_consent",
    subjectUser: "",
    subjectName: "",
    donorApplication: "",
    livingDonorCase: "",
    deceasedDonorCase: "",
    waitingListEntry: "",
    transplantCase: "",
    consentTextVersion: "v1.0",
    supportingDocument: "",
  };
  const [form, setForm] = useState(emptyForm);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const [selected, setSelected] = useState(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawReason, setWithdrawReason] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async (p) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/consents", {
        params: { page: p, limit: 10 },
      });
      setConsents(data?.data || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load consent records");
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
      [
        "subjectUser",
        "donorApplication",
        "livingDonorCase",
        "deceasedDonorCase",
        "waitingListEntry",
        "transplantCase",
        "supportingDocument",
      ].forEach((k) => {
        if (!payload[k]) delete payload[k];
      });
      await api.post("/consents", payload);
      setForm(emptyForm);
      setAddOpen(false);
      setToast("Consent record saved.");
      setTimeout(() => setToast(""), 4000);
      setPage(1);
      load(1);
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to record consent");
    } finally {
      setCreating(false);
    }
  };

  const openDetail = (c) => {
    setSelected(c);
    setWithdrawReason("");
    setWithdrawError("");
  };

  const submitWithdraw = async () => {
    if (!selected) return;
    setWithdrawing(true);
    setWithdrawError("");
    try {
      const payload = { reason: withdrawReason || undefined };
      const { data } = await api.put(
        `/consents/${selected._id}/withdraw`,
        payload,
      );
      setSelected(data);
      setWithdrawOpen(false);
      setToast("Consent withdrawn.");
      setTimeout(() => setToast(""), 4000);
      load(page);
    } catch (err) {
      setWithdrawError(err.response?.data?.message || "Failed to withdraw consent");
    } finally {
      setWithdrawing(false);
    }
  };

  const fmtDate = (s) =>
    s ? new Date(s).toLocaleString() : "—";

  const recorderName = (c) =>
    c.recordedBy?.name ||
    c.recordedBy?.fullName ||
    (typeof c.recordedBy === "string" ? c.recordedBy : "—");

  return (
    <DashboardLayout
      title="Consent Records"
      subtitle="A formal audit trail of every consent event recorded by authorised hospital personnel."
      actions={
        <button
          className="btn-primary"
          onClick={() => {
            setForm(emptyForm);
            setFormError("");
            setAddOpen(true);
          }}
        >
          + Record Consent
        </button>
      }
    >
      {/* Info card */}
      <div className="card p-5 mb-6 bg-gradient-to-br from-sky-50 to-teal-50 border-teal-100">
        <div className="flex items-start gap-3">
          <p className="text-2xl">ℹ️</p>
          <div className="text-sm">
            <p className="font-bold text-slate-900">
              About consent records
            </p>
            <p className="text-slate-700 mt-1">
              Consent records are formal audit entries created by authorised
              hospital personnel (transplant coordinators, medical officers or
              hospital admins). Software checkboxes are never a substitute for
              legal consent. Consent types are <strong>not interchangeable</strong> —
              each captures a distinct legal purpose, and a record of one type
              cannot be reused as another.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Consents"
          value={pagination?.total ?? 0}
          emoji="✍️"
          accent="teal"
        />
        <StatCard
          label="Active"
          value={consents.filter((c) => c.status === "recorded").length}
          emoji="✅"
          accent="teal"
        />
        <StatCard
          label="Withdrawn"
          value={consents.filter((c) => c.status === "withdrawn").length}
          emoji="↩️"
          accent="slate"
        />
        <StatCard
          label="Living Donor"
          value={consents.filter((c) =>
            ["living_donor_consent", "family_near_relative"].includes(
              c.consentType,
            ),
          ).length}
          emoji="🫀"
          accent="sky"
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
        <Loading label="Loading consent records..." />
      ) : consents.length === 0 ? (
        <EmptyState
          emoji="✍️"
          title="No consent records yet"
          subtitle="Record your first consent entry to start the audit trail."
          action={
            <button
              className="btn-primary"
              onClick={() => {
                setForm(emptyForm);
                setFormError("");
                setAddOpen(true);
              }}
            >
              + Record Consent
            </button>
          }
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "id", label: "Consent ID" },
              { key: "type", label: "Type" },
              { key: "subject", label: "Subject" },
              { key: "status", label: "Status" },
              { key: "recordedBy", label: "Recorded By" },
              { key: "recordedAt", label: "Recorded" },
            ]}
            rows={consents}
            renderRow={(c) => (
              <tr
                key={c._id}
                className="hover:bg-slate-50 cursor-pointer"
                onClick={() => openDetail(c)}
              >
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {c.consentId || c._id?.slice(-6)}
                </td>
                <td className="px-4 py-3 text-slate-700 text-xs">
                  {prettify(c.consentType)}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {c.subjectName || "—"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {recorderName(c)}
                </td>
                <td className="px-4 py-3 text-slate-500 text-xs">
                  {fmtDate(c.recordedAt || c.createdAt)}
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
        title="Record Consent"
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
              {creating ? "Saving..." : "Save Consent"}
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
            <label className="label">Consent type *</label>
            <select
              className="input"
              value={form.consentType}
              onChange={(e) => set("consentType", e.target.value)}
            >
              {CONSENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {prettify(t)}
                </option>
              ))}
            </select>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="label">Subject user ID</label>
              <input
                className="input"
                value={form.subjectUser}
                onChange={(e) => set("subjectUser", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Subject name</label>
              <input
                className="input"
                value={form.subjectName}
                onChange={(e) => set("subjectName", e.target.value)}
              />
            </div>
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
            <div>
              <label className="label">Transplant case ID</label>
              <input
                className="input"
                value={form.transplantCase}
                onChange={(e) => set("transplantCase", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Supporting document ID</label>
              <input
                className="input"
                value={form.supportingDocument}
                onChange={(e) => set("supportingDocument", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="label">Consent text version</label>
            <input
              className="input"
              value={form.consentTextVersion}
              onChange={(e) => set("consentTextVersion", e.target.value)}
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
            ? `${prettify(selected.consentType)} — ${selected.subjectName || "Subject"}`
            : ""
        }
        footer={
          selected && selected.status !== "withdrawn" ? (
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
                  setWithdrawReason("");
                  setWithdrawError("");
                  setWithdrawOpen(true);
                }}
              >
                Withdraw Consent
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
          <p>No consent selected.</p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Consent ID</p>
                <p className="font-mono font-semibold text-slate-800">
                  {selected.consentId || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <StatusBadge status={selected.status} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Type</p>
                <p className="font-semibold text-slate-800">
                  {prettify(selected.consentType)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Subject</p>
                <p className="font-semibold text-slate-800">
                  {selected.subjectName || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Recorded by</p>
                <p className="font-semibold text-slate-800">
                  {recorderName(selected)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Recorded at</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.recordedAt || selected.createdAt)}
                </p>
              </div>
              {selected.consentTextVersion && (
                <div>
                  <p className="text-xs text-slate-400">Text version</p>
                  <p className="font-semibold text-slate-800">
                    {selected.consentTextVersion}
                  </p>
                </div>
              )}
              {selected.withdrawnAt && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Withdrawn at</p>
                  <p className="text-rose-700">
                    {fmtDate(selected.withdrawnAt)}
                    {selected.withdrawalReason
                      ? ` · ${selected.withdrawalReason}`
                      : ""}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Withdraw modal */}
      <Modal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        title="Withdraw this consent?"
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
              onClick={submitWithdraw}
              disabled={withdrawing}
            >
              {withdrawing ? "Withdrawing..." : "Yes, Withdraw"}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Withdrawing a consent creates a formal audit entry. The original
          record remains on file but is marked as withdrawn.
        </p>
        <div className="mt-3">
          <label className="label">Reason (optional)</label>
          <textarea
            className="input"
            rows={3}
            value={withdrawReason}
            onChange={(e) => setWithdrawReason(e.target.value)}
          />
        </div>
        {withdrawError && (
          <p className="mt-3 text-sm text-rose-700 bg-rose-50 rounded-xl px-3 py-2">
            {withdrawError}
          </p>
        )}
      </Modal>
    </DashboardLayout>
  );
}
