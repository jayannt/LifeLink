// ProgressBar — visual workflow tracker.
// stages: [{ key, label }], current: current stage key.
export default function ProgressBar({ stages, current }) {
  const currentIdx = Math.max(0, stages.findIndex((s) => s.key === current));
  return (
    <div className="w-full">
      <div className="flex items-center">
        {stages.map((s, i) => {
          const done = i < currentIdx;
          const active = i === currentIdx;
          return (
            <div key={s.key} className="flex-1 flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    done
                      ? "bg-emerald-500 text-white"
                      : active
                        ? "bg-teal-500 text-white ring-4 ring-teal-100"
                        : "bg-slate-200 text-slate-400"
                  }`}
                >
                  {done ? "✓" : i + 1}
                </div>
                <span
                  className={`mt-1 text-[10px] font-medium text-center max-w-[80px] ${
                    active ? "text-teal-700" : done ? "text-slate-600" : "text-slate-400"
                  }`}
                >
                  {s.label}
                </span>
              </div>
              {i < stages.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-1 -mt-4 ${
                    i < currentIdx ? "bg-emerald-400" : "bg-slate-200"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
