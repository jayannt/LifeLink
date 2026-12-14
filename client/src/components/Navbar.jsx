import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ROLE_LABELS } from "../lib/constants";
import api from "../lib/api";

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const navigate = useNavigate();

  // Load unread notification count when signed in.
  useEffect(() => {
    if (!user) return setUnread(0);
    api
      .get("/notifications", { params: { limit: 1 } })
      .then((r) => setUnread(r.data.unread || 0))
      .catch(() => setUnread(0));
  }, [user]);

  const links = [{ to: "/", label: "Home" }];
  links.push({ to: "/how-it-works", label: "How It Works" });
  links.push({ to: "/awareness", label: "Awareness" });

  // Role-specific dashboard link.
  const dashboardLink = (() => {
    if (!user) return null;
    if (user.role === "donor") return { to: "/donor", label: "My Dashboard" };
    if (user.role === "recipient") return { to: "/recipient", label: "My Dashboard" };
    if (user.role === "super_admin" || user.role === "platform_auditor")
      return { to: "/admin", label: "Admin Panel" };
    // hospital staff
    return { to: "/hospital", label: "Hospital Panel" };
  })();
  if (dashboardLink) links.push(dashboardLink);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/");
  };

  const linkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium ${
      isActive
        ? "text-teal-700 bg-teal-50"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
    }`;

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 flex items-center justify-center text-white text-lg">
            ❤
          </span>
          <span className="text-xl font-extrabold tracking-tight">
            Life<span className="text-teal-600">Link</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
          {user && (
            <NavLink to="/notifications" className={linkClass}>
              <span className="flex items-center gap-1">
                🔔
                {unread > 0 && (
                  <span className="bg-rose-500 text-white text-[9px] font-bold rounded-full px-1.5 py-0.5">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </span>
            </NavLink>
          )}
          {user ? (
            <div className="flex items-center gap-2 ml-3">
              <span className="text-sm text-slate-500">
                Hi,{" "}
                <span className="font-semibold text-slate-800">
                  {user.name.split(" ")[0]}
                </span>
              </span>
              <span className="text-[10px] uppercase font-bold px-2 py-1 rounded-full bg-slate-100 text-slate-600">
                {ROLE_LABELS[user.role] || user.role}
              </span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 ml-3">
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Login
              </Link>
              <Link to="/register" className="btn-primary !px-4 !py-2 text-sm">
                Register
              </Link>
            </div>
          )}
        </nav>

        <button className="md:hidden text-2xl" onClick={() => setOpen(!open)}>
          {open ? "✕" : "☰"}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={linkClass}
              onClick={() => setOpen(false)}
            >
              {l.label}
            </NavLink>
          ))}
          {user ? (
            <button
              onClick={handleLogout}
              className="w-full mt-2 px-4 py-2 rounded-xl text-sm font-semibold text-rose-600 bg-rose-50"
            >
              Logout ({user.name})
            </button>
          ) : (
            <div className="flex gap-2 mt-2">
              <Link
                to="/login"
                className="btn-secondary flex-1"
                onClick={() => setOpen(false)}
              >
                Login
              </Link>
              <Link
                to="/register"
                className="btn-primary flex-1"
                onClick={() => setOpen(false)}
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
