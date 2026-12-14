// DataTable — responsive table with header + optional empty state.
export default function DataTable({ columns, rows, empty = "No records", renderRow }) {
  if (!rows || rows.length === 0)
    return (
      <div className="card p-10 text-center text-slate-400 text-sm">{empty}</div>
    );
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className="px-4 py-3 whitespace-nowrap">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r) => renderRow(r))}
        </tbody>
      </table>
    </div>
  );
}
