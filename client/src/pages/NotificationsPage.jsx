import { useEffect, useState } from "react";
import api from "../lib/api";
import { Loading } from "../components/Loading";
import EmptyState from "../components/EmptyState";
import { prettify } from "../lib/constants";

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const load = (p = 1) => {
    setLoading(true);
    api
      .get("/notifications", { params: { page: p, limit: 20 } })
      .then((r) => {
        setItems(r.data.data);
        setPagination(r.data.pagination);
        setPage(p);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(1);
  }, []);

  const markRead = async (id) => {
    await api.put(`/notifications/${id}/read`);
    load(page);
  };
  const markAll = async () => {
    await api.put("/notifications/read-all/read");
    load(page);
  };

  if (loading) return <Loading />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Notifications</h1>
        <button onClick={markAll} className="btn-secondary !py-2">
          Mark all as read
        </button>
      </div>
      {items.length === 0 ? (
        <div className="mt-6">
          <EmptyState emoji="🔔" title="No notifications" />
        </div>
      ) : (
        <div className="mt-6 space-y-2">
          {items.map((n) => (
            <div
              key={n._id}
              className={`card p-4 flex items-start gap-3 ${n.read ? "" : "border-l-4 border-l-teal-500"}`}
            >
              <span className="text-xl mt-0.5">
                {n.read ? "📩" : "🔔"}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-800 text-sm">{n.title}</p>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                <div className="mt-2 flex items-center gap-3">
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {prettify(n.type)}
                  </span>
                  {!n.read && (
                    <button
                      onClick={() => markRead(n._id)}
                      className="text-xs text-teal-600 font-semibold hover:underline"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
