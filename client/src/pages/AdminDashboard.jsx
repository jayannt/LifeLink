import { useEffect, useState } from "react";
import api from "../lib/api";
import { STATUS_STYLES } from "../lib/constants";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [donations, setDonations] = useState([]);

  const load = async () => {
    const [s, u, d] = await Promise.all([
      api.get("/admin/stats"),
      api.get("/admin/users"),
      api.get("/admin/donations"),
    ]);
    setStats(s.data);
    setUsers(u.data);
    setDonations(d.data);
  };

  useEffect(() => {
    load();
  }, []);

  const deleteUser = async (id) => {
    if (!window.confirm("Delete this user and all their records?")) return;
    await api.delete(`/admin/users/${id}`);
    load();
  };

  const changeStatus = async (id, status) => {
    await api.put(`/admin/donations/${id}/status`, { status });
    load();
  };

  const deleteDonation = async (id) => {
    if (!window.confirm("Delete this donation?")) return;
    await api.delete(`/admin/donations/${id}`);
    load();
  };

  const statCards = [
    { label: "Total Users", value: stats?.totalUsers, emoji: "👥" },
    { label: "Donors", value: stats?.donors, emoji: "💚" },
    { label: "Receivers", value: stats?.receivers, emoji: "🏥" },
    { label: "Total Donations", value: stats?.donations, emoji: "🫀" },
    { label: "Available", value: stats?.available, emoji: "✅" },
    { label: "Matched", value: stats?.matched, emoji: "🤝" },
    { label: "Completed", value: stats?.completed, emoji: "🏆" },
    { label: "Requests", value: stats?.requests, emoji: "📩" },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold">Admin Panel 🛡️</h1>
      <p className="text-slate-500 mt-1">
        Monitor users, donations and platform activity.
      </p>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <div key={s.label} className="card p-5">
            <p className="text-xl">{s.emoji}</p>
            <p className="mt-1 text-2xl font-extrabold">{s.value ?? "—"}</p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Donations table */}
      <h2 className="mt-10 text-xl font-extrabold">All Donations</h2>
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className="px-4 py-3">Donor</th>
              <th className="px-4 py-3">Organ</th>
              <th className="px-4 py-3">Blood</th>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Hospital</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {donations.map((d) => (
              <tr key={d._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">
                  {d.donor?.name || "—"}
                </td>
                <td className="px-4 py-3">{d.organ}</td>
                <td className="px-4 py-3 font-bold text-rose-600">
                  {d.bloodGroup}
                </td>
                <td className="px-4 py-3">{d.city}</td>
                <td className="px-4 py-3">{d.hospital}</td>
                <td className="px-4 py-3">
                  <select
                    value={d.status}
                    onChange={(e) => changeStatus(d._id, e.target.value)}
                    className={`text-xs font-bold rounded-full px-2 py-1 capitalize border-0 cursor-pointer ${STATUS_STYLES[d.status]}`}
                  >
                    <option value="available">available</option>
                    <option value="matched">matched</option>
                    <option value="completed">completed</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => deleteDonation(d._id)}
                    className="text-rose-600 font-semibold hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {donations.length === 0 && (
              <tr>
                <td
                  colSpan="7"
                  className="px-4 py-8 text-center text-slate-400"
                >
                  No donations yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Users table */}
      <h2 className="mt-10 text-xl font-extrabold">All Users</h2>
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Blood</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{u.name}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-1 rounded-full ${
                      u.role === "admin"
                        ? "bg-purple-100 text-purple-700"
                        : u.role === "donor"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-sky-100 text-sky-700"
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3">{u.city || "—"}</td>
                <td className="px-4 py-3">{u.bloodGroup || "—"}</td>
                <td className="px-4 py-3">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  {u.role !== "admin" && (
                    <button
                      onClick={() => deleteUser(u._id)}
                      className="text-rose-600 font-semibold hover:underline"
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
