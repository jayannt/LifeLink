import { useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "./Sidebar";
import { useAuth } from "../context/AuthContext";

// DashboardLayout — wraps every authenticated dashboard page with the sidebar
// + a slim top bar (the main Navbar is rendered globally in App.jsx).
export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Mobile sidebar toggle */}
      <div className="md:hidden mb-4">
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="btn-secondary !py-2"
        >
          {mobileOpen ? "✕ Close Menu" : "☰ Menu"}
        </button>
      </div>

      <div className="flex gap-6">
        {/* Sidebar: hidden on mobile unless toggled */}
        <div className={`${mobileOpen ? "block" : "hidden"} md:block w-full md:w-64 shrink-0`}>
          <Sidebar onNavigate={() => setMobileOpen(false)} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
                {title}
              </h1>
              {subtitle && (
                <p className="text-slate-500 text-sm mt-1">{subtitle}</p>
              )}
            </div>
            {actions && <div className="flex gap-2">{actions}</div>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
