import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import DataTable from "../../components/DataTable";
import EmptyState from "../../components/EmptyState";
import { Loading, ErrorBox } from "../../components/Loading";
import { useAuth } from "../../context/AuthContext";
import { prettify, ORGAN_STYLES } from "../../lib/constants";

// HospitalDashboard — overview landing page for hospital staff. Shows the four
// headline KPIs, the hospital name + status banner, and two mini-tables of the
// latest donor applications and the latest transplant cases for quick triage.
export default function HospitalDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState(null);
  const [offerCount, setOfferCount] = useState(0);
  const [recentApps, setRecentApps] = useState([]);
  const [recentCases, setRecentCases] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        // Overview gives donors / recipients / donorApps / waiting / cases /
        // completed counts. Organ offers come from the offers endpoint with
        // limit=1 so we just need the pagination.total value.
        const [ovRes, offRes, appsRes, casesRes] = await Promise.all([
          api.get("/reports/overview"),
          api.get("/organ-offers", { params: { limit: 1 } }),
          api.get("/donor-applications", { params: { limit: 5 } }),
          api.get("/transplant-cases", { params: { limit: 5 } }),
        ]);
        if (cancelled) return;
        setOverview(ovRes.data);
        setOfferCount(offRes.data?.pagination?.total ?? 0);
        setRecentApps(appsRes.data?.data || []);
        setRecentCases(casesRes.data?.data || []);
      } catch (err) {
        if (!cancelled)
          setError(err.response?.data?.message || "Failed to load dashboard");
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
      <DashboardLayout title="Hospital Dashboard">
        <Loading label="Loading dashboard..." />
      </DashboardLayout>
    );
  if (error)
    return (
      <DashboardLayout title="Hospital Dashboard">
        <ErrorBox message={error} />
      </DashboardLayout>
    );

  const hospital = user?.hospital;

  return (
    <DashboardLayout
      title="Hospital Dashboard"
      subtitle="Overview of donor applications, waiting-list entries and active transplant cases for your hospital."
      actions={
        <Link to="/hospital/reports" className="btn-secondary">
          View Reports
        </Link>
      }
    >
      {/* Hospital banner */}
      {hospital && (
        <div className="card p-5 mb-6 bg-gradient-to-br from-indigo-50 to-teal-50 border-indigo-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <p className="text-2xl">🏥</p>
              <div>
                <p className="font-bold text-slate-900 text-lg">
                  {hospital.name || "Hospital"}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {[hospital.city, hospital.state].filter(Boolean).join(", ") ||
                    "Location on file"}
                </p>
              </div>
            </div>
            {hospital.status && (
              <StatusBadge status={hospital.status} className="text-xs" />
            )}
          </div>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Donor Applications"
          value={overview?.donorApps ?? 0}
          emoji="📁"
          accent="teal"
        />
        <StatCard
          label="Waiting-list Entries"
          value={overview?.waiting ?? 0}
          emoji="📋"
          accent="sky"
        />
        <StatCard
          label="Active Transplant Cases"
          value={overview?.cases ?? 0}
          emoji="🩺"
          accent="amber"
        />
        <StatCard
          label="Organ Offers"
          value={offerCount}
          emoji="🎁"
          accent="slate"
        />
      </div>

      {/* Recent donor applications */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900">
            Recent Donor Applications
          </h2>
          <Link
            to="/hospital/donor-applications"
            className="text-sm font-semibold text-teal-700 hover:underline"
          >
            View all →
          </Link>
        </div>
        {recentApps.length === 0 ? (
          <EmptyState
            emoji="📭"
            title="No donor applications yet"
            subtitle="New donor applications will appear here once submitted."
          />
        ) : (
          <DataTable
            columns={[
              { key: "ref", label: "Reference" },
              { key: "donor", label: "Donor" },
              { key: "organ", label: "Organ" },
              { key: "blood", label: "Blood" },
              { key: "status", label: "Status" },
            ]}
            rows={recentApps}
            renderRow={(app) => (
              <tr key={app._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {app.referenceNumber || "—"}
                </td>
                <td className="px-4 py-3 font-medium text-slate-800">
                  {app.donor?.fullName ||
                    app.donor?.name ||
                    app.applicantName ||
                    "—"}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1">
                    <span>
                      {ORGAN_STYLES[app.organ]?.emoji || "🩺"}
                    </span>
                    {app.organ || "—"}
                  </span>
                </td>
                <td className="px-4 py-3 font-semibold text-rose-600">
                  {app.bloodGroup || "—"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={app.status} />
                </td>
              </tr>
            )}
          />
        )}
      </section>

      {/* Recent transplant cases */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900">
            Recent Transplant Cases
          </h2>
          <Link
            to="/hospital/transplant-cases"
            className="text-sm font-semibold text-teal-700 hover:underline"
          >
            View all →
          </Link>
        </div>
        {recentCases.length === 0 ? (
          <EmptyState
            emoji="🩺"
            title="No transplant cases yet"
            subtitle="Transplant cases initiated from accepted organ offers will appear here."
          />
        ) : (
          <DataTable
            columns={[
              { key: "caseId", label: "Case ID" },
              { key: "recipient", label: "Recipient" },
              { key: "organ", label: "Organ" },
              { key: "scheduled", label: "Scheduled" },
              { key: "status", label: "Status" },
            ]}
            rows={recentCases}
            renderRow={(c) => (
              <tr key={c._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {c.caseId || c._id?.slice(-6) || "—"}
                </td>
                <td className="px-4 py-3 font-medium text-slate-800">
                  {c.recipient?.fullName ||
                    c.recipient?.name ||
                    c.waitingListEntry?.recipient?.fullName ||
                    "—"}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1">
                    <span>{ORGAN_STYLES[c.organ]?.emoji || "🩺"}</span>
                    {c.organ || "—"}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {c.scheduledDate
                    ? new Date(c.scheduledDate).toLocaleDateString()
                    : "—"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
              </tr>
            )}
          />
        )}
      </section>
    </DashboardLayout>
  );
}
