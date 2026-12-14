// StatCard — compact KPI card used across dashboards.
export default function StatCard({ label, value, emoji, accent = "teal" }) {
  const accents = {
    teal: "from-teal-50 to-emerald-50",
    rose: "from-rose-50 to-red-50",
    sky: "from-sky-50 to-blue-50",
    amber: "from-amber-50 to-orange-50",
    slate: "from-slate-50 to-slate-100",
  };
  return (
    <div className={`card p-5 bg-gradient-to-br ${accents[accent] || accents.teal}`}>
      <div className="flex items-center justify-between">
        <p className="text-2xl">{emoji}</p>
      </div>
      <p className="mt-2 text-3xl font-extrabold text-slate-900">{value ?? "—"}</p>
      <p className="text-xs font-medium text-slate-500 mt-1">{label}</p>
    </div>
  );
}
