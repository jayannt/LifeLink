// EmptyState — friendly placeholder when a list has no records.
export default function EmptyState({ emoji = "📭", title = "Nothing here yet", subtitle = "", action }) {
  return (
    <div className="card p-12 text-center">
      <p className="text-4xl">{emoji}</p>
      <p className="mt-3 font-semibold text-slate-700">{title}</p>
      {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
