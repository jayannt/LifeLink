import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import EmptyState from "../../components/EmptyState";
import ProgressBar from "../../components/ProgressBar";
import { Loading, ErrorBox } from "../../components/Loading";
import { ORGAN_STYLES, prettify } from "../../lib/constants";

// Inline waiting-list stage tracker. WAITING_LIST_STAGES is intentionally not
// exported from constants, so we define it locally for both this page and the
// dashboard preview.
const WAITING_LIST_STAGES = [
  { key: "application_submitted", label: "Submitted" },
  { key: "hospital_verification", label: "Verification" },
  { key: "medical_review", label: "Medical Review" },
  { key: "eligible_for_listing", label: "Eligible" },
  { key: "listed", label: "Listed" },
  { key: "transplant_offer_under_review", label: "Offer Review" },
  { key: "transplanted", label: "Transplanted" },
];

const ACTIVE_LIST_STATUSES = [
  "eligible_for_listing",
  "listed",
  "transplant_offer_under_review",
  "temporarily_inactive",
];

// RecipientWaitingList — list of the recipient's waiting-list entries. Each
// card shows the registration number, organ, hospital, blood group, medical
// priority, current status, dates, clinical notes and a stage progress bar.
export default function RecipientWaitingList() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registrations, setRegistrations] = useState([]);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/recipients/registrations/mine");
      setRegistrations(data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load waiting-list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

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
      <DashboardLayout title="Waiting-list Status">
        <Loading label="Loading waiting-list..." />
      </DashboardLayout>
    );
  if (error)
    return (
      <DashboardLayout title="Waiting-list Status">
        <ErrorBox message={error} />
      </DashboardLayout>
    );

  const counts = {
    total: registrations.length,
    active: registrations.filter((r) =>
      ACTIVE_LIST_STATUSES.includes(r.status),
    ).length,
    transplanted: registrations.filter((r) => r.status === "transplanted")
      .length,
    inactive: registrations.filter((r) =>
      ["removed_from_list", "temporarily_ineligible"].includes(r.status),
    ).length,
  };

  return (
    <DashboardLayout
      title="Waiting-list Status"
      subtitle="Track the status of your transplant registrations through the waiting-list workflow."
      actions={
        <Link to="/recipient/register" className="btn-primary">
          + New Registration
        </Link>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Registrations" value={counts.total} emoji="📝" accent="sky" />
        <StatCard label="Active on List" value={counts.active} emoji="📋" accent="teal" />
        <StatCard label="Transplanted" value={counts.transplanted} emoji="✅" accent="teal" />
        <StatCard label="Inactive / Removed" value={counts.inactive} emoji="📦" accent="slate" />
      </div>

      {/* Priority notice */}
      <div className="card p-5 mb-6 bg-gradient-to-br from-sky-50 to-teal-50 border-sky-100">
        <div className="flex items-start gap-3">
          <p className="text-2xl">🔒</p>
          <div className="text-sm">
            <p className="font-bold text-sky-900">
              How waiting-list priority works
            </p>
            <p className="text-sky-800 mt-1">
              Your waiting-list priority is determined by authorised medical
              professionals based on clinical urgency and policy. You cannot
              change your own priority. LifeLink never reveals your exact
              allocation rank or position to anyone outside the authorised
              transplant team.
            </p>
          </div>
        </div>
      </div>

      {registrations.length === 0 ? (
        <EmptyState
          emoji="📭"
          title="No registrations yet"
          subtitle="Submit your first transplant registration to begin the waiting-list process."
          action={
            <Link to="/recipient/register" className="btn-primary">
              + Register for Transplant
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {registrations.map((reg) => {
            const style = ORGAN_STYLES[reg.organ] || {
              emoji: "🩺",
              color: "from-slate-400 to-slate-500",
            };
            return (
              <div key={reg._id} className="card p-6">
                {/* Header row */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br ${style.color} flex items-center justify-center text-xl`}
                    >
                      {style.emoji}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">
                        {reg.organ} ·{" "}
                        <span className="text-rose-600">
                          {reg.bloodGroup}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {reg.hospital?.name || "Hospital"} · Registered{" "}
                        {fmtDate(reg.registeredAt || reg.createdAt)}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                        Reg. No: {reg.registrationNumber}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <StatusBadge status={reg.status} />
                    {reg.medicalPriority && (
                      <span className="text-[10px] uppercase font-bold tracking-wide px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">
                        {prettify(reg.medicalPriority)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Detail grid */}
                <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-slate-400">Registered on</p>
                    <p className="font-semibold text-slate-800">
                      {fmtDate(reg.registeredAt || reg.createdAt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">
                      Next reassessment
                    </p>
                    <p className="font-semibold text-slate-800">
                      {fmtDate(reg.nextReassessmentDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Hospital</p>
                    <p className="font-semibold text-slate-800 truncate">
                      {reg.hospital?.name || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Blood group</p>
                    <p className="font-semibold text-rose-600">
                      {reg.bloodGroup}
                    </p>
                  </div>
                </div>

                {/* Clinical notes */}
                {reg.clinicalNotes && (
                  <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 uppercase">
                      Clinical notes
                    </p>
                    <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">
                      {reg.clinicalNotes}
                    </p>
                  </div>
                )}

                {/* Progress tracker */}
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                    Workflow Progress
                  </p>
                  <ProgressBar
                    stages={WAITING_LIST_STAGES}
                    current={reg.status}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
