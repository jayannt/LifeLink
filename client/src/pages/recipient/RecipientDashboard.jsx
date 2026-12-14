import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import EmptyState from "../../components/EmptyState";
import ProgressBar from "../../components/ProgressBar";
import { Loading, ErrorBox } from "../../components/Loading";
import { ORGAN_STYLES } from "../../lib/constants";

// Inline waiting-list stage tracker. WAITING_LIST_STAGES is intentionally not
// exported from constants, so we define it locally for the dashboard progress
// preview (the same array is reused on the Waiting-list page).
const WAITING_LIST_STAGES = [
  { key: "application_submitted", label: "Submitted" },
  { key: "hospital_verification", label: "Verification" },
  { key: "medical_review", label: "Medical Review" },
  { key: "eligible_for_listing", label: "Eligible" },
  { key: "listed", label: "Listed" },
  { key: "transplant_offer_under_review", label: "Offer Review" },
  { key: "transplanted", label: "Transplanted" },
];

// Statuses that mean the recipient is actively on the waiting list right now.
const ACTIVE_LIST_STATUSES = [
  "eligible_for_listing",
  "listed",
  "transplant_offer_under_review",
  "temporarily_inactive",
];

// RecipientDashboard — overview shown at /recipient. Pulls the recipient's
// registrations, transplant-cases summary, and notifications in parallel, then
// surfaces a quick progress preview of their most recent active registration.
export default function RecipientDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registrations, setRegistrations] = useState([]);
  const [caseCount, setCaseCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        // Three independent reads — fire them all in parallel.
        const [regRes, casesRes, notifRes] = await Promise.all([
          api.get("/recipients/registrations/mine"),
          api.get("/transplant-cases", { params: { limit: 1 } }),
          api.get("/notifications", { params: { limit: 1 } }),
        ]);
        if (cancelled) return;
        setRegistrations(regRes.data || []);
        setCaseCount(casesRes.data?.pagination?.total || 0);
        setUnreadCount(notifRes.data?.unread || 0);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load dashboard data");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading)
    return (
      <DashboardLayout title="Recipient Dashboard">
        <Loading label="Loading your dashboard..." />
      </DashboardLayout>
    );
  if (error)
    return (
      <DashboardLayout title="Recipient Dashboard">
        <ErrorBox message={error} />
      </DashboardLayout>
    );

  const activeOnList = registrations.filter((r) =>
    ACTIVE_LIST_STATUSES.includes(r.status),
  ).length;

  const mostRecentActive = registrations.find((r) =>
    ACTIVE_LIST_STATUSES.includes(r.status),
  );

  const stats = [
    { label: "My Registrations", value: registrations.length, emoji: "📝", accent: "sky" },
    { label: "Active on Waiting List", value: activeOnList, emoji: "📋", accent: "teal" },
    { label: "Transplant Cases", value: caseCount, emoji: "🏥", accent: "teal" },
    { label: "Unread Notifications", value: unreadCount, emoji: "🔔", accent: "rose" },
  ];

  return (
    <DashboardLayout
      title="Recipient Dashboard"
      subtitle={`Welcome back, ${user?.name?.split(" ")[0] || "patient"} — here is your transplant journey overview.`}
      actions={
        <>
          <Link to="/recipient/register" className="btn-primary">
            + Register for Transplant
          </Link>
          <Link to="/recipient/waiting-list" className="btn-secondary">
            Waiting-list Status
          </Link>
        </>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <StatCard
            key={s.label}
            label={s.label}
            value={s.value}
            emoji={s.emoji}
            accent={s.accent}
          />
        ))}
      </div>

      {/* Privacy notice */}
      <div className="mt-6 card p-5 bg-gradient-to-br from-sky-50 to-teal-50 border-sky-100">
        <div className="flex items-start gap-3">
          <p className="text-2xl">🔒</p>
          <div className="text-sm">
            <p className="font-bold text-sky-900">Privacy & allocation</p>
            <p className="text-sky-800 mt-1">
              You will never see donor identities or contact donors directly.
              Organ allocation is handled by authorised medical professionals
              based on clinical urgency, compatibility and policy — never by the
              recipient. Your waiting-list priority is set by the transplant
              team and cannot be changed by you.
            </p>
          </div>
        </div>
      </div>

      {/* Most recent active registration */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-slate-900">My Waiting-list Status</h2>
          <Link
            to="/recipient/waiting-list"
            className="text-sm font-semibold text-teal-700 hover:underline"
          >
            View all →
          </Link>
        </div>

        {!mostRecentActive ? (
          <EmptyState
            emoji="📋"
            title="No active registration"
            subtitle="Submit a transplant registration to begin your waiting-list journey. You'll be guided through profile setup first."
            action={
              <Link to="/recipient/register" className="btn-primary">
                + Register for Transplant
              </Link>
            }
          />
        ) : (
          <div className="card p-6">
            {(() => {
              const style = ORGAN_STYLES[mostRecentActive.organ] || {
                emoji: "🩺",
                color: "from-slate-400 to-slate-500",
              };
              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-12 h-12 rounded-xl bg-gradient-to-br ${style.color} flex items-center justify-center text-xl`}
                      >
                        {style.emoji}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">
                          {mostRecentActive.organ} ·{" "}
                          <span className="text-rose-600">
                            {mostRecentActive.bloodGroup}
                          </span>
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {mostRecentActive.hospital?.name || "Hospital"} · Ref{" "}
                          <span className="font-mono">
                            {mostRecentActive.registrationNumber}
                          </span>
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={mostRecentActive.status} />
                  </div>

                  <div className="mt-6">
                    <ProgressBar
                      stages={WAITING_LIST_STAGES}
                      current={mostRecentActive.status}
                    />
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* Quick action links */}
      <div className="mt-8 grid md:grid-cols-3 gap-4">
        <Link
          to="/recipient/profile"
          className="card p-5 hover:shadow-md transition flex items-center gap-3"
        >
          <p className="text-2xl">👤</p>
          <div>
            <p className="font-semibold text-slate-900">Complete Patient Profile</p>
            <p className="text-xs text-slate-500">
              Medical details & emergency contact required before listing.
            </p>
          </div>
        </Link>
        <Link
          to="/recipient/cases"
          className="card p-5 hover:shadow-md transition flex items-center gap-3"
        >
          <p className="text-2xl">🏥</p>
          <div>
            <p className="font-semibold text-slate-900">Transplant Cases</p>
            <p className="text-xs text-slate-500">
              Track active and completed transplant cases.
            </p>
          </div>
        </Link>
        <Link
          to="/recipient/notifications"
          className="card p-5 hover:shadow-md transition flex items-center gap-3"
        >
          <p className="text-2xl">🔔</p>
          <div>
            <p className="font-semibold text-slate-900">
              Notifications {unreadCount > 0 && `(${unreadCount} unread)`}
            </p>
            <p className="text-xs text-slate-500">
              Stay up to date with status updates and document requests.
            </p>
          </div>
        </Link>
      </div>
    </DashboardLayout>
  );
}
