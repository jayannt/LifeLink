import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { ORGAN_STYLES, STATUS_STYLES } from "../lib/constants";

export default function OrganDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [donation, setDonation] = useState(null);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/donations/${id}`)
      .then((r) => setDonation(r.data))
      .catch(() => setError("Organ not found"));
  }, [id]);

  const sendRequest = async () => {
    setError("");
    try {
      await api.post("/requests", { donationId: id, message });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    }
  };

  if (!donation)
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-500">
        {error || "Loading..."}
      </div>
    );

  const style = ORGAN_STYLES[donation.organ] || {
    emoji: "🏥",
    color: "from-slate-400 to-slate-500",
  };
  const isAvailable = donation.status === "available";

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <Link
        to="/find-organ"
        className="text-sm text-teal-600 font-semibold hover:underline"
      >
        ← Back to search
      </Link>

      <div className="mt-4 grid md:grid-cols-5 gap-6">
        {/* Left — organ info */}
        <div className="card p-6 md:col-span-3">
          <div className="flex items-center gap-4">
            <div
              className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${style.color} flex items-center justify-center text-3xl`}
            >
              {style.emoji}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold">
                {donation.organ} Donation
              </h1>
              <span
                className={`inline-block mt-1 text-xs font-bold px-2.5 py-1 rounded-full capitalize ${STATUS_STYLES[donation.status]}`}
              >
                {donation.status}
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-slate-500 text-xs">Blood Group</p>
              <p className="font-bold text-rose-600 text-lg">
                {donation.bloodGroup}
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-slate-500 text-xs">City</p>
              <p className="font-bold">📍 {donation.city}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-slate-500 text-xs">Hospital</p>
              <p className="font-bold">🏥 {donation.hospital}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-slate-500 text-xs">Posted On</p>
              <p className="font-bold">
                {new Date(donation.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          {donation.note && (
            <div className="mt-4 bg-teal-50 rounded-xl p-4 text-sm text-teal-800">
              <span className="font-semibold">📝 Note: </span>
              {donation.note}
            </div>
          )}
        </div>

        {/* Right — contact + request */}
        <div className="md:col-span-2 space-y-4">
          <div className="card p-6">
            <h2 className="font-bold">📞 Donor Contact</h2>
            <div className="mt-3 space-y-2 text-sm">
              <p className="font-semibold text-slate-800">
                {donation.donor?.name}
              </p>
              <a
                href={`tel:${donation.donor?.phone}`}
                className="block text-teal-600 hover:underline"
              >
                📱 {donation.donor?.phone || "Not provided"}
              </a>
              <a
                href={`mailto:${donation.donor?.email}`}
                className="block text-teal-600 hover:underline"
              >
                ✉️ {donation.donor?.email}
              </a>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="font-bold">📩 Send a Request</h2>

            {!isAvailable ? (
              <p className="mt-3 text-sm text-amber-700 bg-amber-50 rounded-xl px-4 py-3">
                This organ is already matched / completed. Check other listings.
              </p>
            ) : !user ? (
              <div className="mt-3">
                <p className="text-sm text-slate-500">
                  Login as a receiver to send a request.
                </p>
                <Link to="/login" className="btn-primary w-full mt-3">
                  Login
                </Link>
              </div>
            ) : user.role !== "receiver" ? (
              <p className="mt-3 text-sm text-slate-500 bg-slate-50 rounded-xl px-4 py-3">
                You are logged in as a {user.role}. Receivers can send requests
                here.
              </p>
            ) : success ? (
              <p className="mt-3 text-sm text-emerald-700 bg-emerald-50 rounded-xl px-4 py-3">
                ✅ Request sent! The donor can see it on their dashboard. You
                can also contact them directly above.
              </p>
            ) : (
              <>
                {error && (
                  <p className="mt-3 text-sm text-rose-600 bg-rose-50 rounded-xl px-4 py-3">
                    {error}
                  </p>
                )}
                <textarea
                  className="input mt-3"
                  rows="3"
                  placeholder="Message to donor (optional)..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
                <button
                  onClick={sendRequest}
                  className="btn-primary w-full mt-3"
                >
                  Send Request
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
