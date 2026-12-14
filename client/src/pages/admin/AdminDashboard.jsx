import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import EmptyState from "../../components/EmptyState";
import { Loading, ErrorBox } from "../../components/Loading";
import { ROLE_LABELS, ROLE_STYLES, prettify } from "../../lib/constants";

// AdminDashboard — the super_admin / platform_auditor landing page.
// Pulls /admin/stats for a comprehensive cross-platform snapshot, renders the
// headline KPIs plus a secondary row of pending-action counts, shows the latest
// audit activity (read-only mini-list), and offers quick links to every admin
// sub-page so the operator can dive straight into the area needing attention.
const QUICK_LINKS = [
  {
    to: "/admin/hospitals",
    label: "Hospital Verification",
    emoji: "🏥",
    desc: "Review & approve hospital registrations",
  },
  {
    to: "/admin/users",
    label: "User Management",
    emoji: "👥",
    desc: "Activate, suspend or audit user accounts",
  },
  {
    to: "/admin/donor-applications",
    label: "Donor Applications",
    emoji: "📁",
    desc: "Cross-hospital donor application ledger",
  },
  {
    to: "/admin/waiting-list",
    label: "National Waiting List",
    emoji: "🗓️",
    desc: "All patients awaiting a transplant",
  },
  {
    to: "/admin/cases",
    label: "Transplant Cases",
    emoji: "🩺",
    desc: "End-to-end transplant case tracking",
  },
  {
    to: "/admin/grievances",
    label: "Grievances",
    emoji: "📣",
    desc: "Triage & resolve platform complaints",
  },
  {
    to: "/admin/audit-logs",
    label: "Audit Logs",
    emoji: "📜",
    desc: "Append-only platform activity trail",
  },
  {
    to: "/admin/reports",
    label: "Reports & Analytics",
    emoji: "📈",
    desc: "Aggregated privacy-safe metrics",
  },
];

// Secondary KPI cards shown beneath the headline grid.
const SECONDARY_KPIS = [
  { key: "pendingDonorVerifications", label: "Pending Donor Verifications", emoji: "🔎", accent: "amber" },
  { key: "pendingTransplantCases", label: "Pending Transplant Cases", emoji: "⏳", accent: "amber" },
  { key: "pendingGrievances", label: "Pending Grievances", emoji: "📣", accent: "rose" },
  { key: "openOrganOffers", label: "Open Organ Offers", emoji: "🎁", accent: "sky" },
  { key: "expiredDocuments", label: "Expired Documents", emoji: "📄", accent: "slate" },
  { key: "recipientRegistrations", label: "Recipient Registrations", emoji: "📋", accent: "teal" },
];

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);
  const [audit, setAudit] = useState([]);
  const [auditError, setAuditError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [statsRes, auditRes] = await Promise.all([
          api.get("/admin/stats"),
          api
            .get("/audit-logs", { params: { limit: 8 } })
            .catch(() => null),
        ]);
        if (cancelled) return;
        setStats(statsRes.data);
        if (auditRes) {
          // Audit endpoint may return {data, pagination} or a flat array.
          const payload = auditRes.data;
          setAudit(Array.isArray(payload) ? payload.slice(0, 8) : (payload?.data || []).slice(0, 8));
        } else {
          setAuditError("Audit log feed temporarily unavailable.");
        }
      } catch (err) {
        if (!cancelled)
          setError(err.response?.data?.message || "Failed to load admin stats");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const fmtAuditDate = (s) =>
    s
      ? new Date(s).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";

  if (loading)
    return (
      <DashboardLayout title="Admin Control Centre">
        <Loading label="Loading platform metrics..." />
      </DashboardLayout>
    );
  if (error)
    return (
      <DashboardLayout title="Admin Control Centre">
        <ErrorBox message={error} />
      </DashboardLayout>
    );

  const primary = [
    { key: "totalUsers", label: "Total Users", value: stats?.totalUsers, emoji: "👥", accent: "teal" },
    { key: "donors", label: "Total Donors", value: stats?.donors, emoji: "💚", accent: "teal" },
    { key: "recipients", label: "Total Recipients", value: stats?.recipients, emoji: "🫀", accent: "sky" },
    { key: "totalHospitals", label: "Registered Hospitals", value: stats?.totalHospitals, emoji: "🏥", accent: "amber" },
    { key: "pendingHospitals", label: "Pending Hospital Applications", value: stats?.pendingHospitals, emoji: "⏳", accent: "rose" },
    { key: "donorApplications", label: "Donor Applications", value: stats?.donorApplications, emoji: "📁", accent: "amber" },
    { key: "activeWaitingList", label: "Active Waiting List", value: stats?.activeWaitingList, emoji: "📋", accent: "sky" },
    { key: "completedTransplants", label: "Completed Transplants", value: stats?.completedTransplants, emoji: "🏆", accent: "teal" },
  ];

  return (
    <DashboardLayout
      title="Admin Control Centre"
      subtitle="A consolidated, cross-hospital view of LifeLink platform activity. Use the KPIs below to spot bottlenecks and jump to the area needing attention."
    >
      {/* Banner: privacy note */}
      <div className="card p-4 mb-6 bg-gradient-to-r from-purple-50 to-fuchsia-50 border-purple-100 text-sm text-purple-900">
        <p className="font-semibold">Platform-wide oversight enabled.</p>
        <p className="text-purple-800/80 mt-0.5">
          You are viewing data across every hospital on the platform. All
          actions you take — verifications, status changes, grievance
          resolutions — are recorded in the immutable audit log.
        </p>
      </div>

      {/* Headline KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {primary.map((s) => (
          <StatCard
            key={s.key}
            label={s.label}
            value={s.value ?? 0}
            emoji={s.emoji}
            accent={s.accent}
          />
        ))}
      </div>

      {/* Secondary pending-action KPIs */}
      <section className="mb-6">
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wide mb-3">
          Pending Attention
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {SECONDARY_KPIS.map((s) => (
            <StatCard
              key={s.key}
              label={s.label}
              value={stats?.[s.key] ?? 0}
              emoji={s.emoji}
              accent={s.accent}
            />
          ))}
        </div>
      </section>

      {/* Recent audit + quick links */}
      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        {/* Recent audit activity */}
        <section className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Recent Audit Activity
              </h2>
              <p className="text-xs text-slate-500">
                Append-only record of significant platform events.
              </p>
            </div>
            <Link
              to="/admin/audit-logs"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              View all →
            </Link>
          </div>
          {auditError ? (
            <p className="text-sm text-slate-400">{auditError}</p>
          ) : audit.length === 0 ? (
            <EmptyState
              emoji="📜"
              title="No recent activity"
              subtitle="Audit entries will appear here as soon as platform actions occur."
            />
          ) : (
            <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
              {audit.map((log) => (
                <li key={log._id || `${log.timestamp}-${log.action}`} className="py-2.5 flex items-start gap-3">
                  <span className="mt-1.5 w-2 h-2 rounded-full bg-teal-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-800 truncate">
                      <span className="font-semibold">{log.userEmail || "system"}</span>{" "}
                      <span className="text-slate-500">·</span>{" "}
                      <span className="font-mono text-xs text-purple-700">{log.action}</span>
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {log.description || `on ${log.resourceType || "resource"}`}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {fmtAuditDate(log.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Platform health quick stats */}
        <section className="card p-5">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            Hospital Pipeline
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Verification throughput at a glance.
          </p>
          <div className="space-y-3">
            <PipelineRow
              label="Approved"
              value={stats?.approvedHospitals ?? 0}
              total={stats?.totalHospitals ?? 0}
              color="bg-emerald-500"
            />
            <PipelineRow
              label="Pending"
              value={stats?.pendingHospitals ?? 0}
              total={stats?.totalHospitals ?? 0}
              color="bg-amber-500"
            />
            <PipelineRow
              label="Active Waiting List"
              value={stats?.activeWaitingList ?? 0}
              total={stats?.recipientRegistrations || stats?.activeWaitingList || 0}
              color="bg-sky-500"
            />
            <PipelineRow
              label="Completed Transplants"
              value={stats?.completedTransplants ?? 0}
              total={stats?.totalTransplantCases ?? 0}
              color="bg-teal-500"
            />
          </div>
          <Link
            to="/admin/reports"
            className="btn-secondary w-full mt-5 !py-2"
          >
            View full reports →
          </Link>
        </section>
      </div>

      {/* Quick links grid */}
      <section>
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wide mb-3">
          Quick Links
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {QUICK_LINKS.map((q) => (
            <Link
              key={q.to}
              to={q.to}
              className="card p-4 hover:shadow-md hover:border-teal-200 transition group"
            >
              <div className="text-2xl">{q.emoji}</div>
              <p className="mt-2 font-bold text-slate-900 group-hover:text-teal-700">
                {q.label}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">{q.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
}

// Small inline helper to render a labelled horizontal pipeline bar.
function PipelineRow({ label, value, total, color }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="font-bold text-slate-800">
          {value} <span className="text-slate-400">/ {total}</span>
        </span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
