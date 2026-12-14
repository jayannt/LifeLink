import { Link } from "react-router-dom";

// Loading spinner.
export function Loading({ label = "Loading..." }) {
  return (
    <div className="min-h-[40vh] flex flex-col items-center justify-center text-slate-400">
      <div className="w-10 h-10 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
      <p className="mt-3 text-sm">{label}</p>
    </div>
  );
}

// Error block.
export function ErrorBox({ message }) {
  return (
    <div className="card p-6 text-center">
      <p className="text-3xl">⚠️</p>
      <p className="mt-2 font-semibold text-rose-600">{message}</p>
      <Link to="/" className="btn-secondary mt-4 inline-flex">
        Go Home
      </Link>
    </div>
  );
}
