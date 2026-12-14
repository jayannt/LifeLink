import { STATUS_BADGE, prettify } from "../lib/constants";

// StatusBadge — small coloured pill for any status enum.
export default function StatusBadge({ status, className = "" }) {
  const cls = STATUS_BADGE[status] || "bg-slate-200 text-slate-700";
  return (
    <span
      className={`inline-block text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${cls} ${className}`}
    >
      {prettify(status)}
    </span>
  );
}
