import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import EmptyState from "../../components/EmptyState";
import { Loading, ErrorBox } from "../../components/Loading";
import { ORGAN_STYLES, prettify } from "../../lib/constants";

// DonorDashboard — overview page shown at /donor.
// Loads stats from multiple endpoints in parallel and surfaces the donor's
// most recent applications plus an important eligibility reminder card.
export default function DonorDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applications, setApplications] = useState([]);
  const [docCount, setDocCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        // Three independent reads — fire them all in parallel.
        const [appsRes, docsRes, notifRes] = await Promise.all([
          api.get("/donor-applications/mine"),
          api.get("/documents", { params: { limit: 1 } }),
          api.get("/notifications", { params: { limit: 1 } }),
        ]);
        if (cancelled) return;
        setApplications(appsRes.data || []);
        setDocCount(docsRes.data?.pagination?.total || 0);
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

  if (loading) return <DashboardLayout title="Donor Dashboard"><Loading label="Loading your dashboard..." /></DashboardLayout>;
  if (error)
    return (
      <DashboardLayout title="Donor Dashboard">
        <ErrorBox message={error} />
      </DashboardLayout>
    );

  const pendingVerification = applications.filter((a) =>
    ["verification_pending", "document_required", "email_pending"].includes(
      a.status,
    ),
  ).length;

  const recent = applications.slice(0, 3);

  const stats = [
    { label: "My Applications", value: applications.length, emoji: "📁", accent: "teal" },
    { label: "Pending Verification", value: pendingVerification, emoji: "⏳", accent: "amber" },
    { label: "Documents Uploaded", value: docCount, emoji: "📄", accent: "teal" },
    { label: "Unread Notifications", value: unreadCount, emoji: "🔔", accent: "rose" },
  ];

  return (
    <DashboardLayout
      title="Donor Dashboard"
      subtitle={`Welcome back, ${user?.name?.split(" ")[0] || "donor"} — here is your donation overview.`}
      actions={
        <>
          <Link to="/donor/register" className="btn-primary">
            + Living Donation
          </Link>
          <Link to="/donor/pledge" className="btn-secondary">
            Deceased Pledge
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

      {/* Important reminder */}
      <div className="mt-6 card p-5 bg-gradient-to-br from-amber-50 to-orange-50 border-amber-100">
        <div className="flex items-start gap-3">
          <p className="text-2xl">⚠️</p>
          <div className="text-sm">
            <p className="font-bold text-amber-900">Important — Registration is not the same as eligibility</p>
            <p className="text-amber-800 mt-1">
              Submitting a donor application or deceased donation pledge is an
              expression of intent only. It does not guarantee that you will be
              accepted as a donor. Eligibility requires identity verification,
              medical screening, compatibility testing, and (where applicable)
              statutory legal authorisation by an authorised hospital committee.
            </p>
          </div>
        </div>
      </div>

      {/* Recent applications */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-slate-900">Recent Applications</h2>
          <Link
            to="/donor/applications"
            className="text-sm font-semibold text-teal-700 hover:underline"
          >
            View all →
          </Link>
        </div>

        {recent.length === 0 ? (
          <EmptyState
            emoji="📝"
            title="No applications yet"
            subtitle="Submit your first living donation application or a deceased organ pledge to get started."
            action={
              <Link to="/donor/register" className="btn-primary">
                + New Living Donation
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {recent.map((app) => {
              const style = ORGAN_STYLES[app.organ] || {
                emoji: "🩺",
                color: "from-slate-400 to-slate-500",
              };
              return (
                <Link
                  to="/donor/applications"
                  key={app._id}
                  className="card p-4 flex flex-wrap items-center justify-between gap-4 hover:shadow-md transition"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-11 h-11 rounded-xl bg-gradient-to-br ${style.color} flex items-center justify-center text-xl`}
                    >
                      {style.emoji}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">
                        {app.organ} ·{" "}
                        <span className="text-rose-600">{app.bloodGroup}</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {prettify(app.category)} ·{" "}
                        {app.hospital?.name || "Hospital"} · Ref{" "}
                        <span className="font-mono">{app.referenceNumber}</span>
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={app.status} />
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="mt-8 grid md:grid-cols-3 gap-4">
        <Link
          to="/donor/profile"
          className="card p-5 hover:shadow-md transition flex items-center gap-3"
        >
          <p className="text-2xl">👤</p>
          <div>
            <p className="font-semibold text-slate-900">Complete Your Profile</p>
            <p className="text-xs text-slate-500">
              Personal & emergency details required before approval.
            </p>
          </div>
        </Link>
        <Link
          to="/donor/documents"
          className="card p-5 hover:shadow-md transition flex items-center gap-3"
        >
          <p className="text-2xl">📄</p>
          <div>
            <p className="font-semibold text-slate-900">Upload Documents</p>
            <p className="text-xs text-slate-500">
              Identity proof, medical reports and consent documents.
            </p>
          </div>
        </Link>
        <Link
          to="/donor/notifications"
          className="card p-5 hover:shadow-md transition flex items-center gap-3"
        >
          <p className="text-2xl">🔔</p>
          <div>
            <p className="font-semibold text-slate-900">
              Notifications {unreadCount > 0 && `(${unreadCount} unread)`}
            </p>
            <p className="text-xs text-slate-500">
              Stay up to date with status updates and reminders.
            </p>
          </div>
        </Link>
      </div>
    </DashboardLayout>
  );
}
