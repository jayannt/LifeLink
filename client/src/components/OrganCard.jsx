import { Link } from "react-router-dom";
import { ORGAN_STYLES, STATUS_STYLES } from "../lib/constants";

export default function OrganCard({ donation }) {
  const style = ORGAN_STYLES[donation.organ] || {
    emoji: "🏥",
    color: "from-slate-400 to-slate-500",
  };
  return (
    <div className="card p-5 hover:shadow-lg hover:-translate-y-0.5 transition">
      <div className="flex items-start justify-between">
        <div
          className={`w-12 h-12 rounded-xl bg-gradient-to-br ${style.color} flex items-center justify-center text-2xl`}
        >
          {style.emoji}
        </div>
        <span
          className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${STATUS_STYLES[donation.status]}`}
        >
          {donation.status}
        </span>
      </div>
      <h3 className="mt-3 text-lg font-bold">{donation.organ}</h3>
      <span className="mt-1 inline-block text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
        {donation.bloodGroup}
      </span>
      <div className="mt-3 space-y-1 text-sm text-slate-600">
        <p>📍 {donation.city}</p>
        <p>🏥 {donation.hospital}</p>
        <p>👤 Donor: {donation.donor?.name || "—"}</p>
      </div>
      <Link
        to={`/organ/${donation._id}`}
        className="mt-4 block text-center text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl py-2.5 transition"
      >
        View & Contact
      </Link>
    </div>
  );
}
