import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import EmptyState from "../../components/EmptyState";
import Pagination from "../../components/Pagination";
import { Loading, ErrorBox } from "../../components/Loading";
import { prettify } from "../../lib/constants";

// AdminNotifications — the admin's OWN notification feed (system alerts
// routed to the super_admin), surfaced in the same pattern as the donor /
// recipient / hospital notification pages. Supports individual mark-as-read
// and bulk "mark all read". Paginated via /api/notifications.
export default function AdminNotifications() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [unread, setUnread] = useState(0);
  const [page, setPage] = useState(1);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState(null);

  const load = useCallback(async (p) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/notifications", {
        params: { page: p, limit: 10 },
      });
      setNotifications(data?.data || []);
      setPagination(data?.pagination || null);
      setUnread(data?.unread || 0);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load]);

  const markRead = async (n) => {
    if (n.read) return;
    setMarkingId(n._id);
    try {
      await api.put(`/notifications/${n._id}/read`);
      setNotifications((list) =>
        list.map((x) => (x._id === n._id ? { ...x, read: true } : x)),
      );
      setUnread((u) => Math.max(0, u - 1));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to mark as read");
    } finally {
      setMarkingId(null);
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    setError("");
    try {
      await api.put("/notifications/read-all/read");
      setNotifications((list) => list.map((x) => ({ ...x, read: true })));
      setUnread(0);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to mark all as read");
    } finally {
      setMarkingAll(false);
    }
  };

  const fmtDate = (s) =>
    s
      ? new Date(s).toLocaleString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";

  return (
    <DashboardLayout
      title="Platform Notifications"
      subtitle="System alerts routed to you as the platform administrator — verification requests, escalations and platform health updates."
      actions={
        unread > 0 && (
          <button
            onClick={markAllRead}
            disabled={markingAll}
            className="btn-secondary disabled:opacity-60"
          >
            {markingAll ? "Marking..." : `Mark all read (${unread})`}
          </button>
        )
      }
    >
      {/* KPI summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total (this page)" value={pagination?.total ?? 0} emoji="🔔" accent="teal" />
        <StatCard label="Unread" value={unread} emoji="📩" accent="amber" />
        <StatCard label="Read" value={notifications.filter((n) => n.read).length} emoji="✅" accent="teal" />
        <StatCard label="Page" value={`${pagination?.page || 1} / ${pagination?.totalPages || 1}`} emoji="📄" accent="sky" />
      </div>

      {error && (
        <div className="card p-3 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loading label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          emoji="🔕"
          title="No notifications yet"
          subtitle="When the platform raises an alert — a hospital pending verification, an unresolved grievance, or an expired document — you'll see it here."
          action={
            <Link to="/admin" className="btn-secondary">
              ← Back to Dashboard
            </Link>
          }
        />
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`card p-4 flex items-start gap-4 transition ${
                n.read ? "bg-white" : "bg-purple-50/40 border-purple-100"
              }`}
            >
              {/* Unread dot */}
              <div className="mt-1 shrink-0">
                {n.read ? (
                  <span className="block w-2 h-2 rounded-full bg-slate-200" />
                ) : (
                  <span className="block w-2 h-2 rounded-full bg-purple-500 ring-4 ring-purple-100" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-slate-900">{n.title}</p>
                  <span className="text-[10px] uppercase font-bold tracking-wide px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {prettify(n.type)}
                  </span>
                </div>
                <p className="text-sm text-slate-700 mt-1">{n.message}</p>
                <p className="text-xs text-slate-400 mt-1">{fmtDate(n.createdAt)}</p>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                {!n.read && (
                  <button
                    onClick={() => markRead(n)}
                    disabled={markingId === n._id}
                    className="text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg disabled:opacity-60"
                  >
                    {markingId === n._id ? "Marking..." : "Mark as read"}
                  </button>
                )}
                {n.link && (
                  <Link
                    to={n.link}
                    className="text-xs font-semibold text-purple-700 hover:underline"
                  >
                    View →
                  </Link>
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
