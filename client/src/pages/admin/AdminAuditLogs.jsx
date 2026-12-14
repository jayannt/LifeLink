import { useEffect, useState, useCallback } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import DataTable from "../../components/DataTable";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import Pagination from "../../components/Pagination";
import { Loading, ErrorBox } from "../../components/Loading";
import { ROLE_LABELS, ROLE_STYLES, prettify } from "../../lib/constants";

// AdminAuditLogs — append-only audit trail browser for super_admins and
// platform / medical auditors. Surfaces a top-actions summary from
// /audit-logs/summary and a paginated filterable table of every log entry.
// Click a row to open a modal showing the previousState and newState as
// pretty-printed JSON. No edit / delete actions exist — audit logs are
// immutable by design.
export default function AdminAuditLogs() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    action: "",
    resourceType: "",
    userId: "",
    from: "",
    to: "",
  });
  const [summary, setSummary] = useState([]);
  const [summaryError, setSummaryError] = useState("");
  const [selected, setSelected] = useState(null);

  const load = useCallback(async (p, f) => {
    setLoading(true);
    setError("");
    try {
      const params = { page: p, limit: 15 };
      if (f.action) params.action = f.action;
      if (f.resourceType) params.resourceType = f.resourceType;
      if (f.userId) params.userId = f.userId;
      if (f.from) params.from = f.from;
      if (f.to) params.to = f.to;
      const { data } = await api.get("/audit-logs", { params });
      setLogs(data?.data || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadSummary = async () => {
      try {
        const { data } = await api.get("/audit-logs/summary");
        if (!cancelled) {
          // Summary is [{ _id: action, count }] — sort by count desc and take top 10.
          const sorted = (Array.isArray(data) ? data : [])
            .slice()
            .sort((a, b) => (b.count || 0) - (a.count || 0))
            .slice(0, 10);
          setSummary(sorted);
        }
      } catch (err) {
        if (!cancelled)
          setSummaryError(err.response?.data?.message || "Failed to load summary");
      }
    };
    loadSummary();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    load(page, filters);
  }, [page, filters, load]);

  const fmtTimestamp = (s) =>
    s
      ? new Date(s).toLocaleString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      : "—";

  const fmtDateInput = (s) => (s ? s.slice(0, 10) : "");

  const maxSummaryCount = Math.max(1, ...summary.map((s) => s.count || 0));

  const RoleBadge = ({ role }) => (
    <span
      className={`text-[10px] uppercase font-bold px-2 py-1 rounded-full ${
        ROLE_STYLES[role] || "bg-slate-100 text-slate-700"
      }`}
    >
      {ROLE_LABELS[role] || role || "—"}
    </span>
  );

  const prettyJson = (val) => {
    if (val === null || val === undefined || val === "") return "";
    if (typeof val === "string") {
      try {
        return JSON.stringify(JSON.parse(val), null, 2);
      } catch {
        return val;
      }
    }
    try {
      return JSON.stringify(val, null, 2);
    } catch {
      return String(val);
    }
  };

  return (
    <DashboardLayout
      title="Audit Logs"
      subtitle="Append-only record of every significant action taken on the LifeLink platform."
    >
      {/* Read-only banner */}
      <div className="card p-4 mb-6 bg-gradient-to-r from-purple-50 to-fuchsia-50 border-purple-100 text-sm text-purple-900">
        <p className="font-semibold">Audit logs are append-only and cannot be modified.</p>
        <p className="text-purple-800/80 mt-0.5">
          Every verification, status change, grievance update and case
          transition is recorded here with the acting user, the previous and
          new state, and a timestamp. Logs can be filtered but never edited
          or deleted.
        </p>
      </div>

      {error && (
        <div className="card p-3 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Top-actions summary */}
      <section className="card p-5 mb-6">
        <h2 className="text-base font-bold text-slate-900 mb-1">
          Top Actions
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Most frequently recorded actions across the entire audit trail.
        </p>
        {summaryError ? (
          <p className="text-sm text-slate-400">{summaryError}</p>
        ) : summary.length === 0 ? (
          <EmptyState
            emoji="📊"
            title="No summary data yet"
            subtitle="The action summary appears once audit entries exist."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
            {summary.map((s) => {
              const pct = Math.round(((s.count || 0) / maxSummaryCount) * 100);
              return (
                <div
                  key={s._id || "unknown"}
                  className="flex items-center gap-3 p-2 rounded-xl bg-slate-50"
                >
                  <span className="flex-1 font-mono text-xs font-semibold text-purple-700 truncate">
                    {s._id || "—"}
                  </span>
                  <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-400 to-fuchsia-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-sm font-bold text-slate-800">
                    {s.count || 0}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Filters */}
      <div className="card p-4 mb-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div>
          <label className="label">Action</label>
          <input
            className="input"
            placeholder="e.g. hospital.verified"
            value={filters.action}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, action: e.target.value }));
            }}
          />
        </div>
        <div>
          <label className="label">Resource Type</label>
          <input
            className="input"
            placeholder="e.g. Hospital"
            value={filters.resourceType}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, resourceType: e.target.value }));
            }}
          />
        </div>
        <div>
          <label className="label">User ID</label>
          <input
            className="input"
            placeholder="Mongo _id"
            value={filters.userId}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, userId: e.target.value }));
            }}
          />
        </div>
        <div>
          <label className="label">From</label>
          <input
            type="date"
            className="input"
            value={filters.from}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, from: e.target.value ? new Date(e.target.value).toISOString() : "" }));
            }}
          />
        </div>
        <div>
          <label className="label">To</label>
          <input
            type="date"
            className="input"
            value={fmtDateInput(filters.to)}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, to: e.target.value ? new Date(e.target.value).toISOString() : "" }));
            }}
          />
        </div>
        <div className="flex items-end">
          <button
            className="btn-secondary w-full"
            onClick={() => {
              setPage(1);
              setFilters({ action: "", resourceType: "", userId: "", from: "", to: "" });
            }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {loading ? (
        <Loading label="Loading audit logs..." />
      ) : logs.length === 0 ? (
        <EmptyState
          emoji="📜"
          title="No audit entries match"
          subtitle="Adjust the filters above to find audit log entries."
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "timestamp", label: "Timestamp" },
              { key: "user", label: "User" },
              { key: "role", label: "Role" },
              { key: "action", label: "Action" },
              { key: "resource", label: "Resource" },
              { key: "description", label: "Description" },
              { key: "reason", label: "Reason" },
            ]}
            rows={logs}
            renderRow={(log) => (
              <tr
                key={log._id}
                className="hover:bg-slate-50 cursor-pointer"
                onClick={() => setSelected(log)}
              >
                <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                  {fmtTimestamp(log.timestamp)}
                </td>
                <td className="px-4 py-3 font-medium text-slate-800">
                  {log.userEmail || log.user?.email || "system"}
                </td>
                <td className="px-4 py-3">
                  {log.userRole ? <RoleBadge role={log.userRole} /> : "—"}
                </td>
                <td className="px-4 py-3">
                  <span className="font-mono text-xs text-purple-700">
                    {log.action || "—"}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-700">
                  <div className="text-xs">
                    <p className="font-semibold">{log.resourceType || "—"}</p>
                    {log.resourceId && (
                      <p className="font-mono text-[10px] text-slate-400 truncate max-w-[120px]">
                        {log.resourceId}
                      </p>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-700">
                  <span className="block max-w-xs truncate">
                    {log.description || "—"}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500 text-xs">
                  {log.reason || "—"}
                </td>
              </tr>
            )}
          />
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}

      {/* Detail modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Audit: ${selected.action}` : ""}
        footer={
          <button className="btn-secondary" onClick={() => setSelected(null)}>
            Close
          </button>
        }
      >
        {!selected ? (
          <p>No audit entry selected.</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Timestamp</p>
                <p className="font-semibold text-slate-800">
                  {fmtTimestamp(selected.timestamp)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Action</p>
                <p className="font-mono text-xs font-semibold text-purple-700">
                  {selected.action || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">User Email</p>
                <p className="font-semibold text-slate-800">
                  {selected.userEmail || "system"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">User Role</p>
                {selected.userRole ? <RoleBadge role={selected.userRole} /> : "—"}
              </div>
              <div>
                <p className="text-xs text-slate-400">Resource Type</p>
                <p className="font-semibold text-slate-800">
                  {selected.resourceType || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Resource ID</p>
                <p className="font-mono text-xs text-slate-700 break-all">
                  {selected.resourceId || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">IP Address</p>
                <p className="font-mono text-xs text-slate-700">
                  {selected.ipAddress || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Reason</p>
                <p className="text-slate-700">{selected.reason || "—"}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-400">Description</p>
                <p className="text-slate-700">{selected.description || "—"}</p>
              </div>
            </div>

            {/* State diff */}
            <div className="border-t border-slate-100 pt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                  Previous State
                </p>
                <pre className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3 overflow-x-auto max-h-56 whitespace-pre-wrap break-words">
                  {prettyJson(selected.previousState) || "(empty)"}
                </pre>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                  New State
                </p>
                <pre className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3 overflow-x-auto max-h-56 whitespace-pre-wrap break-words">
                  {prettyJson(selected.newState) || "(empty)"}
                </pre>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 text-xs text-slate-400">
              This entry is part of the append-only audit trail and cannot be
              edited or deleted.
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
