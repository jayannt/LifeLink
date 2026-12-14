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
import {
  ORGANS,
  ORGAN_STYLES,
  BLOOD_GROUPS,
  prettify,
} from "../../lib/constants";

// HospitalOrganOffers — list + generate organ offers. The "Generate Offer"
// modal asks for organ, donor blood group and the source case (deceased or
// living). The backend computes the allocation proposal and returns the
// created offer. The detail modal surfaces the proposal and a status-change
// control that calls PUT /api/organ-offers/:id/status.
const STATUS_OPTIONS = [
  "created",
  "pending_review",
  "offered",
  "accepted",
  "declined",
  "expired",
  "reallocated",
  "cancelled",
];

export default function HospitalOrganOffers() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [offers, setOffers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");

  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const emptyForm = {
    organ: "",
    donorBloodGroup: "",
    deceasedDonorCaseId: "",
    livingDonorCaseId: "",
  };
  const [form, setForm] = useState(emptyForm);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const [selected, setSelected] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [statusForm, setStatusForm] = useState({ status: "", reason: "" });
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async (p, s) => {
    setLoading(true);
    setError("");
    try {
      const params = { page: p, limit: 10 };
      if (s) params.status = s;
      const { data } = await api.get("/organ-offers", { params });
      setOffers(data?.data || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load organ offers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page, statusFilter);
  }, [page, statusFilter, load]);

  const submitCreate = async () => {
    setCreating(true);
    setFormError("");
    try {
      if (!form.organ || !form.donorBloodGroup) {
        throw {
          response: {
            data: { message: "Organ and donor blood group are required." },
          },
        };
      }
      if (!form.deceasedDonorCaseId && !form.livingDonorCaseId) {
        throw {
          response: {
            data: {
              message:
                "Provide either a deceased donor case ID or a living donor case ID.",
            },
          },
        };
      }
      const payload = {
        organ: form.organ,
        donorBloodGroup: form.donorBloodGroup,
      };
      if (form.deceasedDonorCaseId)
        payload.deceasedDonorCaseId = form.deceasedDonorCaseId;
      if (form.livingDonorCaseId)
        payload.livingDonorCaseId = form.livingDonorCaseId;
      const { data } = await api.post("/organ-offers/generate", payload);
      setForm(emptyForm);
      setAddOpen(false);
      setToast("Organ offer generated. An officer must review before sending.");
      setTimeout(() => setToast(""), 5000);
      setPage(1);
      load(1, statusFilter);
      // Open the freshly created offer's detail so the officer can review.
      if (data?._id) {
        setSelected(data);
        setStatusForm({ status: "", reason: "" });
        setStatusError("");
      }
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to generate offer");
    } finally {
      setCreating(false);
    }
  };

  const openDetail = async (o) => {
    setSelected(o);
    setModalLoading(true);
    setStatusForm({ status: "", reason: "" });
    setStatusError("");
    try {
      const { data } = await api.get(`/organ-offers/${o._id}`);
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
      const { data } = await api.put(
        `/organ-offers/${selected._id}/status`,
        payload,
      );
      setSelected(data);
      setToast("Organ offer status updated.");
      setTimeout(() => setToast(""), 4000);
      load(page, statusFilter);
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

  return (
    <DashboardLayout
      title="Organ Offers"
      subtitle="Generate organ offers from active donor cases and manage their allocation lifecycle."
      actions={
        <button
          className="btn-primary"
          onClick={() => {
            setForm(emptyForm);
            setFormError("");
            setAddOpen(true);
          }}
        >
          + Generate Offer
        </button>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Offers"
          value={pagination?.total ?? 0}
          emoji="🎁"
          accent="teal"
        />
        <StatCard
          label="Pending Review"
          value={offers.filter((o) =>
            ["created", "pending_review"].includes(o.status),
          ).length}
          emoji="⏳"
          accent="amber"
        />
        <StatCard
          label="Offered"
          value={offers.filter((o) => o.status === "offered").length}
          emoji="📤"
          accent="sky"
        />
        <StatCard
          label="Accepted"
          value={offers.filter((o) => o.status === "accepted").length}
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

      {/* Status filter */}
      <div className="card p-4 mb-4 grid grid-cols-2 md:grid-cols-2 gap-3">
        <div>
          <label className="label">Status</label>
          <select
            className="input"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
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
        <div className="flex items-end">
          <button
            className="btn-secondary w-full"
            onClick={() => {
              setPage(1);
              setStatusFilter("");
            }}
          >
            Clear Filter
          </button>
        </div>
      </div>

      {loading ? (
        <Loading label="Loading offers..." />
      ) : offers.length === 0 ? (
        <EmptyState
          emoji="🎁"
          title="No organ offers yet"
          subtitle="Generate an offer from an active deceased or living donor case."
          action={
            <button
              className="btn-primary"
              onClick={() => {
                setForm(emptyForm);
                setFormError("");
                setAddOpen(true);
              }}
            >
              + Generate Offer
            </button>
          }
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "offerId", label: "Offer ID" },
              { key: "organ", label: "Organ" },
              { key: "blood", label: "Blood" },
              { key: "from", label: "Source Hospital" },
              { key: "to", label: "Offered To" },
              { key: "status", label: "Status" },
              { key: "created", label: "Created" },
            ]}
            rows={offers}
            renderRow={(o) => (
              <tr
                key={o._id}
                className="hover:bg-slate-50 cursor-pointer"
                onClick={() => openDetail(o)}
              >
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {o.offerId || o._id?.slice(-6)}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1">
                    <span>{ORGAN_STYLES[o.organ]?.emoji || "🩺"}</span>
                    {o.organ || "—"}
                  </span>
                </td>
                <td className="px-4 py-3 font-semibold text-rose-600">
                  {o.donorBloodGroup || "—"}
                </td>
                <td className="px-4 py-3 text-slate-600 text-xs">
                  {o.sourceHospital?.name || "—"}
                </td>
                <td className="px-4 py-3 text-slate-600 text-xs">
                  {o.offeredToHospital?.name || "—"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3 text-slate-500 text-xs">
                  {fmtDate(o.createdAt)}
                </td>
              </tr>
            )}
          />
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}

      {/* Generate modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Generate Organ Offer"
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
              {creating ? "Generating..." : "Generate Offer"}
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
            The system generates a proposal ranked by the allocation policy.
            An authorised officer must review before sending.
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="label">Organ *</label>
              <select
                className="input"
                value={form.organ}
                onChange={(e) => set("organ", e.target.value)}
              >
                <option value="">Select...</option>
                {ORGANS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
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
              <label className="label">Deceased donor case ID (optional)</label>
              <input
                className="input"
                value={form.deceasedDonorCaseId}
                onChange={(e) =>
                  set("deceasedDonorCaseId", e.target.value)
                }
                placeholder="Paste case ID"
              />
            </div>
            <div>
              <label className="label">Living donor case ID (optional)</label>
              <input
                className="input"
                value={form.livingDonorCaseId}
                onChange={(e) => set("livingDonorCaseId", e.target.value)}
                placeholder="Paste case ID"
              />
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Provide exactly one source case ID — either deceased or living.
          </p>
        </div>
      </Modal>

      {/* Detail modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `Offer ${selected.offerId || selected._id?.slice(-6)}`
            : ""
        }
        footer={
          <button className="btn-secondary" onClick={() => setSelected(null)}>
            Close
          </button>
        }
      >
        {!selected ? (
          <p>No offer selected.</p>
        ) : modalLoading ? (
          <p className="text-sm text-slate-500">Loading details...</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Organ</p>
                <p className="font-semibold text-slate-800">
                  {ORGAN_STYLES[selected.organ]?.emoji || "🩺"}{" "}
                  {selected.organ || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Donor blood group</p>
                <p className="font-semibold text-rose-600">
                  {selected.donorBloodGroup || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Source hospital</p>
                <p className="font-semibold text-slate-800">
                  {selected.sourceHospital?.name || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Offered to</p>
                <p className="font-semibold text-slate-800">
                  {selected.offeredToHospital?.name || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <StatusBadge status={selected.status} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Created</p>
                <p className="font-semibold text-slate-800">
                  {fmtDate(selected.createdAt)}
                </p>
              </div>
            </div>

            {/* Allocation proposal */}
            {selected.allocationProposal && (
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                  Allocation Proposal
                </p>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm">
                  <p>
                    <span className="text-slate-500">Ranked recipient:</span>{" "}
                    <span className="font-semibold text-slate-800">
                      {selected.allocationProposal.rankedRecipient?.fullName ||
                        selected.allocationProposal.rankedRecipient?.name ||
                        "—"}
                    </span>
                  </p>
                  {selected.allocationProposal.score != null && (
                    <p className="mt-1">
                      <span className="text-slate-500">Score:</span>{" "}
                      <span className="font-semibold text-slate-800">
                        {selected.allocationProposal.score}
                      </span>
                    </p>
                  )}
                  {selected.allocationProposal.reasoning && (
                    <p className="mt-1 text-xs text-slate-600">
                      {selected.allocationProposal.reasoning}
                    </p>
                  )}
                </div>
              </div>
            )}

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
              <div>
                <label className="label">Reason</label>
                <textarea
                  className="input"
                  rows={2}
                  value={statusForm.reason}
                  onChange={(e) =>
                    setStatusForm((s) => ({ ...s, reason: e.target.value }))
                  }
                  placeholder="Required for declines / cancellations"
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
