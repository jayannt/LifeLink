import { useEffect, useState } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import EmptyState from "../../components/EmptyState";
import { Loading, ErrorBox } from "../../components/Loading";
import { ORGAN_STYLES, STATUS_BADGE, prettify } from "../../lib/constants";

// AdminReports — platform-wide analytics dashboard for super_admins and
// platform auditors. Pulls /reports/overview, /reports/organ-distribution,
// /reports/case-status, /reports/monthly and /reports/hospital-performance
// in parallel, then renders KPIs, an organ distribution bar list, case-status
// chips, a merged monthly trend table and a hospital performance table. The
// waiting-list CSV export is fetched as an authenticated blob and downloaded
// client-side. All metrics are aggregated and privacy-safe.
export default function AdminReports() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState(null);
  const [distribution, setDistribution] = useState([]);
  const [caseStatus, setCaseStatus] = useState([]);
  const [monthly, setMonthly] = useState(null);
  const [hospitalPerf, setHospitalPerf] = useState([]);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [ovRes, distRes, caseRes, monthlyRes, hpRes] = await Promise.all([
          api.get("/reports/overview"),
          api.get("/reports/organ-distribution"),
          api.get("/reports/case-status"),
          api.get("/reports/monthly"),
          api.get("/reports/hospital-performance"),
        ]);
        if (cancelled) return;
        setOverview(ovRes.data);
        setDistribution(distRes.data || []);
        setCaseStatus(caseRes.data || []);
        setMonthly(monthlyRes.data || null);
        setHospitalPerf(hpRes.data || []);
      } catch (err) {
        if (!cancelled)
          setError(err.response?.data?.message || "Failed to load reports");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const exportCsv = async () => {
    setExporting(true);
    setExportError("");
    try {
      const res = await api.get("/reports/export/waiting-list", {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "waiting-list.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err.response?.data?.message || "Export failed");
    } finally {
      setExporting(false);
    }
  };

  const maxDist = Math.max(1, ...distribution.map((d) => d.count || 0));

  // Merge donorApps / waiting / cases arrays by month into a single table.
  const buildMonthlyRows = () => {
    if (!monthly) return [];
    const months = new Set();
    ["donorApps", "waiting", "cases"].forEach((k) => {
      (monthly[k] || []).forEach((m) => months.add(m._id));
    });
    const sorted = Array.from(months).sort();
    return sorted.map((m) => {
      const da = monthly.donorApps?.find((x) => x._id === m)?.count || 0;
      const w = monthly.waiting?.find((x) => x._id === m)?.count || 0;
      const c = monthly.cases?.find((x) => x._id === m)?.count || 0;
      return { month: m, donorApps: da, waiting: w, cases: c };
    });
  };

  const monthlyRows = buildMonthlyRows();

  if (loading)
    return (
      <DashboardLayout title="Reports & Analytics">
        <Loading label="Loading platform reports..." />
      </DashboardLayout>
    );
  if (error)
    return (
      <DashboardLayout title="Reports & Analytics">
        <ErrorBox message={error} />
      </DashboardLayout>
    );

  return (
    <DashboardLayout
      title="Reports & Analytics"
      subtitle="Aggregated, privacy-safe metrics spanning every hospital on the LifeLink platform."
      actions={
        <button
          className="btn-primary disabled:opacity-60"
          onClick={exportCsv}
          disabled={exporting}
        >
          {exporting ? "Exporting..." : "⬇ Export Waiting List (CSV)"}
        </button>
      }
    >
      {exportError && (
        <div className="card p-3 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {exportError}
        </div>
      )}

      {/* Overview KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4 mb-6">
        <StatCard label="Donors" value={overview?.donors ?? 0} emoji="💚" accent="teal" />
        <StatCard label="Recipients" value={overview?.recipients ?? 0} emoji="🫀" accent="sky" />
        <StatCard label="Hospitals" value={overview?.hospitals ?? 0} emoji="🏥" accent="amber" />
        <StatCard label="Donor Apps" value={overview?.donorApps ?? 0} emoji="📁" accent="amber" />
        <StatCard label="Waiting" value={overview?.waiting ?? 0} emoji="📋" accent="sky" />
        <StatCard label="Cases" value={overview?.cases ?? 0} emoji="🩺" accent="teal" />
        <StatCard label="Completed" value={overview?.completed ?? 0} emoji="🏆" accent="teal" />
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Organ distribution */}
        <section className="card p-5">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            Organ Distribution
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Waiting-list entries grouped by organ across the platform.
          </p>
          {distribution.length === 0 ? (
            <EmptyState
              emoji="📊"
              title="No data yet"
              subtitle="Distribution appears once waiting-list entries exist."
            />
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {distribution.map((d) => {
                const style = ORGAN_STYLES[d._id] || {
                  emoji: "🩺",
                  color: "from-slate-300 to-slate-400",
                };
                const pct = Math.round(((d.count || 0) / maxDist) * 100);
                return (
                  <div key={d._id} className="flex items-center gap-3">
                    <span className="w-32 text-sm text-slate-700 truncate flex items-center gap-1">
                      <span>{style.emoji}</span>
                      {d._id || "Unknown"}
                    </span>
                    <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full bg-gradient-to-r ${style.color} rounded-full`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-sm font-bold text-slate-800">
                      {d.count || 0}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Case status distribution */}
        <section className="card p-5">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            Case Status Distribution
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Transplant cases grouped by current status across the platform.
          </p>
          {caseStatus.length === 0 ? (
            <EmptyState
              emoji="🩺"
              title="No cases yet"
              subtitle="Status distribution appears once transplant cases exist."
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              {caseStatus.map((c) => {
                const cls =
                  STATUS_BADGE[c._id] || "bg-slate-200 text-slate-700";
                return (
                  <div
                    key={c._id}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold uppercase ${cls}`}
                  >
                    <span>{prettify(c._id)}</span>
                    <span className="bg-white/40 rounded-full px-2 py-0.5">
                      {c.count}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Monthly trend */}
      <section className="card p-5 mb-6">
        <h2 className="text-base font-bold text-slate-900 mb-1">
          Monthly Trend
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          New donor applications, waiting-list entries and cases per month,
          platform-wide.
        </p>
        {monthlyRows.length === 0 ? (
          <EmptyState
            emoji="📈"
            title="No monthly data yet"
            subtitle="Trends appear once the platform has activity across consecutive months."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3">Month</th>
                  <th className="px-4 py-3">Donor Applications</th>
                  <th className="px-4 py-3">Waiting-list Entries</th>
                  <th className="px-4 py-3">Cases</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyRows.map((r) => (
                  <tr key={r.month} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {r.month}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{r.donorApps}</td>
                    <td className="px-4 py-3 text-slate-700">{r.waiting}</td>
                    <td className="px-4 py-3 text-slate-700">{r.cases}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Hospital performance */}
      <section className="card p-5 mb-6">
        <h2 className="text-base font-bold text-slate-900 mb-1">
          Hospital Performance
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Transplant throughput by hospital — total cases vs completed
          transplants.
        </p>
        {hospitalPerf.length === 0 ? (
          <EmptyState
            emoji="🏥"
            title="No hospital data yet"
            subtitle="Hospital performance appears once approved hospitals begin handling cases."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3">Hospital</th>
                  <th className="px-4 py-3">Total Cases</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Completion Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hospitalPerf.map((h) => {
                  const rate =
                    h.total > 0 ? Math.round((h.completed / h.total) * 100) : 0;
                  return (
                    <tr key={h._id || h.name} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        {h.name || "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{h.total || 0}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {h.completed || 0}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-teal-400 to-emerald-500 rounded-full"
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-700">
                            {rate}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Privacy note */}
      <div className="card p-4 bg-slate-50 border-slate-200 text-xs text-slate-500">
        Export is privacy-safe aggregated data. No personally identifiable
        information is exposed in these metrics. Individual donor, recipient
        and case details remain accessible only to authorised personnel with
        appropriate role permissions, and every access is recorded in the
        audit log.
      </div>
    </DashboardLayout>
  );
}
