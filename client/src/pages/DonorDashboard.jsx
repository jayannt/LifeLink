import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api";
import {
  ORGAN_STYLES,
  STATUS_STYLES,
  REQUEST_STATUS_STYLES,
} from "../lib/constants";

export default function DonorDashboard() {
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);

  const load = async () => {
    const [d, r] = await Promise.all([
      api.get("/donations/mine"),
      api.get("/requests/received"),
    ]);
    setDonations(d.data);
    setRequests(r.data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this donation?")) return;
    await api.delete(`/donations/${id}`);
    load();
  };

  const handleRequest = async (id, status) => {
    await api.put(`/requests/${id}`, { status });
    load();
  };

  const available = donations.filter((d) => d.status === "available").length;
  const matched = donations.filter((d) => d.status === "matched").length;
  const pending = requests.filter((r) => r.status === "pending").length;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Donor Dashboard 💚</h1>
          <p className="text-slate-500 mt-1">
            Manage your organ donations and receiver requests.
          </p>
        </div>
        <Link to="/donor/new" className="btn-primary">
          + Add Donation
        </Link>
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "My Donations", value: donations.length, emoji: "🫀" },
          { label: "Available", value: available, emoji: "✅" },
          { label: "Matched", value: matched, emoji: "🤝" },
          { label: "Pending Requests", value: pending, emoji: "📩" },
        ].map((s) => (
          <div key={s.label} className="card p-5">
            <p className="text-xl">{s.emoji}</p>
            <p className="mt-1 text-2xl font-extrabold">{s.value}</p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Requests received */}
      <h2 className="mt-10 text-xl font-extrabold">Requests Received</h2>
      {requests.length === 0 ? (
        <div className="card p-8 mt-4 text-center text-slate-500 text-sm">
          No requests yet.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {requests.map((r) => (
            <div
              key={r._id}
              className="card p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-bold">
                  {r.donation?.organ} ({r.donation?.bloodGroup}) — from{" "}
                  {r.receiver?.name}
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  📍 {r.receiver?.city || "—"} · 🩸{" "}
                  {r.receiver?.bloodGroup || "—"} · 📱{" "}
                  {r.receiver?.phone || "—"}
                </p>
                {r.message && (
                  <p className="text-sm text-slate-600 mt-2 italic">
                    "{r.message}"
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${REQUEST_STATUS_STYLES[r.status]}`}
                >
                  {r.status}
                </span>
                {r.status === "pending" && (
                  <>
                    <button
                      onClick={() => handleRequest(r._id, "accepted")}
                      className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleRequest(r._id, "rejected")}
                      className="px-4 py-2 rounded-xl text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* My donations */}
      <h2 className="mt-10 text-xl font-extrabold">My Donations</h2>
      {donations.length === 0 ? (
        <div className="card p-8 mt-4 text-center">
          <p className="text-slate-500 text-sm">
            You haven't added any donations yet.
          </p>
          <Link to="/donor/new" className="btn-primary mt-4">
            + Add Your First Donation
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {donations.map((d) => {
            const s = ORGAN_STYLES[d.organ] || {
              emoji: "🏥",
              color: "from-slate-400 to-slate-500",
            };
            return (
              <div
                key={d._id}
                className="card p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-xl`}
                  >
                    {s.emoji}
                  </div>
                  <div>
                    <p className="font-bold">
                      {d.organ} ·{" "}
                      <span className="text-rose-600">{d.bloodGroup}</span>
                    </p>
                    <p className="text-sm text-slate-500">
                      📍 {d.city} · 🏥 {d.hospital}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${STATUS_STYLES[d.status]}`}
                  >
                    {d.status}
                  </span>
                  <Link
                    to={`/donor/edit/${d._id}`}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDelete(d._id)}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
