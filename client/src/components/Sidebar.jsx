import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { navFor } from "../lib/navigation";
import { ROLE_LABELS, ROLE_STYLES } from "../lib/constants";

// Sidebar — role-aware navigation for all dashboards.
export default function Sidebar({ onNavigate }) {
  const { user } = useAuth();
  if (!user) return null;
  const items = navFor(user.role);

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
      isActive
        ? "bg-teal-50 text-teal-700"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
    }`;

  return (
    <aside className="w-full md:w-64 md:min-h-[calc(100vh-4rem)] bg-white border-r border-slate-100 md:sticky md:top-16 md:self-start">
      <div className="p-4 hidden md:block">
        <div className="text-xs text-slate-400 uppercase font-bold">
          Signed in as
        </div>
        <div className="mt-1 font-bold text-slate-800 text-sm truncate">
          {user.name}
        </div>
        <span
          className={`mt-1 inline-block text-[10px] uppercase font-bold px-2 py-1 rounded-full ${ROLE_STYLES[user.role]}`}
        >
          {ROLE_LABELS[user.role]}
        </span>
        {user.hospital && (
          <div className="mt-2 text-xs text-slate-500 truncate">
            🏥 {user.hospital.name}
          </div>
        )}
      </div>
      <nav className="p-2 space-y-1" onClick={() => onNavigate?.()}>
        {items.map((it) => (
          <NavLink key={it.to} to={it.to} className={linkClass}>
            <span className="text-base">{it.icon}</span>
            <span>{it.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
