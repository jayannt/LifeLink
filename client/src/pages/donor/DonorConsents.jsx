import { useEffect, useState } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatusBadge from "../../components/StatusBadge";
import EmptyState from "../../components/EmptyState";
import Pagination from "../../components/Pagination";
import { Loading, ErrorBox } from "../../components/Loading";
import { prettify } from "../../lib/constants";

// DonorConsents — read-only list of the consent records that have been
// recorded about this donor (filtered by subjectUser on the backend).
// Donors cannot record clinical consent for themselves — only authorised
// hospital personnel can. The info card makes this distinction clear.
export default function DonorConsents() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [consents, setConsents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/consents", {
          params: { page, limit: 10 },
        });
        if (cancelled) return;
        setConsents(data?.data || []);
        setPagination(data?.pagination || null);
      } catch (err) {
        if (!cancelled)
          setError(err.response?.data?.message || "Failed to load consent records");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [page]);

  const fmtDate = (s) =>
    s ? new Date(s).toLocaleString() : "—";

  return (
    <DashboardLayout
      title="Consent Records"
      subtitle="A historical audit trail of every consent event recorded about you by authorised hospital personnel."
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
              hospital admins). They record the type of consent captured, who
              recorded it, when, and the version of the consent text used.
            </p>
            <p className="text-slate-700 mt-2">
              The checkbox declarations you ticked during donor registration
              express your <strong>intent</strong> only — they are not a
              substitute for the legally required consent. Software checkboxes
              are never a substitute for legal consent. If you wish to
              withdraw a recorded consent, contact the hospital that recorded
              it; withdrawal requests are also tracked in this list.
            </p>
            <p className="text-slate-700 mt-2">
              Common consent types you may see here include:
              <span className="font-medium"> living_donor_consent</span>,
              <span className="font-medium"> deceased_donor_pledge</span>,
              <span className="font-medium"> family_near_relative</span>,
              <span className="font-medium"> recipient_consent</span>,
              <span className="font-medium"> medical_procedure_consent</span>,
              and
              <span className="font-medium"> withdrawal_of_consent</span>.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <Loading label="Loading consent records..." />
      ) : error ? (
        <ErrorBox message={error} />
      ) : consents.length === 0 ? (
        <EmptyState
          emoji="✍️"
          title="No consent records yet"
          subtitle="Consent records will appear here once they are recorded by an authorised hospital professional as part of your donor evaluation."
        />
      ) : (
        <div className="space-y-3">
          {consents.map((c) => (
            <div
              key={c._id}
              className="card p-4 flex flex-wrap items-start justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-teal-100 to-emerald-100 flex items-center justify-center text-xl">
                  ✍️
                </div>
                <div>
                  <p className="font-bold text-slate-900">
                    {prettify(c.consentType)}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Consent ID:{" "}
                    <span className="font-mono">{c.consentId}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Recorded: {fmtDate(c.recordedAt || c.createdAt)}
                    {c.consentTextVersion
                      ? ` · Text version ${c.consentTextVersion}`
                      : ""}
                  </p>
                  {c.subjectName && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      Subject: {c.subjectName}
                    </p>
                  )}
                  {c.withdrawnAt && (
                    <p className="text-xs text-rose-600 mt-0.5">
                      Withdrawn: {fmtDate(c.withdrawnAt)}
                      {c.withdrawalReason ? ` · ${c.withdrawalReason}` : ""}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <StatusBadge status={c.status} />
                {c.recordedBy && (
                  <p className="text-[11px] text-slate-400">
                    By: {String(c.recordedBy)}
                  </p>
                )}
              </div>
            </div>
          ))}
          <Pagination pagination={pagination} onChange={setPage} />
        </div>
      )}
    </DashboardLayout>
  );
}
