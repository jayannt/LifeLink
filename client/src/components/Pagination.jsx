// Pagination — simple prev/next + page indicator built from a pagination object.
export default function Pagination({ pagination, onChange }) {
  if (!pagination) return null;
  const { page, totalPages, hasNext, hasPrev } = pagination;
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-4">
      <p className="text-xs text-slate-500">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <button
          disabled={!hasPrev}
          onClick={() => onChange(page - 1)}
          className="px-3 py-1.5 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40"
        >
          ← Prev
        </button>
        <button
          disabled={!hasNext}
          onClick={() => onChange(page + 1)}
          className="px-3 py-1.5 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
