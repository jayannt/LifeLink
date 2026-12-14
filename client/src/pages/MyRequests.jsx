import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api";
import { REQUEST_STATUS_STYLES, STATUS_STYLES } from "../lib/constants";

export default function MyRequests() {
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    api
      .get("/requests/mine")
      .then((r) => setRequests(r.data))
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold">My Requests 📩</h1>
      <p className="text-slate-500 mt-1">
        Track the organ requests you've sent to donors.
      </p>

      {requests.length === 0 ? (
        <div className="card p-10 mt-6 text-center">
          <p className="text-4xl">🔍</p>
          <p className="mt-3 font-semibold">No requests yet</p>
          <p className="text-sm text-slate-500 mt-1">
            Find an available organ and send your first request.
          </p>
          <Link to="/find-organ" className="btn-primary mt-4">
            Find an Organ
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {requests.map((r) => (
            <div key={r._id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold">
                    {r.donation?.organ} ·{" "}
                    <span className="text-rose-600">
                      {r.donation?.bloodGroup}
                    </span>
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    📍 {r.donation?.city} · 🏥 {r.donation?.hospital}
                  </p>
                  <p className="text-sm text-slate-500">
                    Requested on {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${REQUEST_STATUS_STYLES[r.status]}`}
                  >
                    {r.status}
                  </span>
                  {r.donation && (
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${STATUS_STYLES[r.donation.status]}`}
                    >
                      organ: {r.donation.status}
                    </span>
                  )}
                </div>
              </div>

              {r.message && (
                <p className="mt-3 text-sm text-slate-600 italic bg-slate-50 rounded-xl px-4 py-2">
                  "{r.message}"
                </p>
              )}

              {r.donation?.donor && (
                <div className="mt-3 text-sm text-slate-600 border-t border-slate-100 pt-3">
                  <span className="font-semibold">Donor contact:</span>{" "}
                  {r.donation.donor.name} · 📱 {r.donation.donor.phone || "—"} ·
                  ✉️ {r.donation.donor.email}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
