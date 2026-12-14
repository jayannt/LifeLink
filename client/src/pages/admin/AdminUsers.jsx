import { useEffect, useState, useCallback } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import DataTable from "../../components/DataTable";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import { Loading, ErrorBox } from "../../components/Loading";
import { ROLE_LABELS, ROLE_STYLES, prettify } from "../../lib/constants";

// AdminUsers — super_admin's cross-platform user ledger. Lists every account
// with filters by role, account status and free-text search. The "Manage
// Status" modal exposes the account status workflow (active / suspended /
// deactivated / pending_email_verification) via PUT /admin/users/:id/status.
// super_admin accounts are protected: their status cannot be modified from
// this UI (a guard both hides the action button and is enforced server-side).
const ACCOUNT_STATUSES = [
  "active",
  "pending_email_verification",
  "suspended",
  "deactivated",
];

// All roles selectable in the role filter dropdown.
const ROLE_OPTIONS = Object.keys(ROLE_LABELS);

export default function AdminUsers() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ role: "", status: "", q: "" });

  const [selected, setSelected] = useState(null);
  const [statusForm, setStatusForm] = useState({ accountStatus: "", reason: "" });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filters.role) params.role = filters.role;
      if (filters.status) params.status = filters.status;
      if (filters.q) params.q = filters.q;
      const { data } = await api.get("/admin/users", { params });
      setUsers(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const openManage = (u) => {
    setSelected(u);
    setStatusForm({ accountStatus: u.accountStatus || "", reason: "" });
    setFormError("");
  };

  const submitStatus = async () => {
    if (!selected || !statusForm.accountStatus) {
      setFormError("Please choose a new account status.");
      return;
    }
    if (selected.role === "super_admin") {
      setFormError("Super Admin accounts cannot be modified from this UI.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        accountStatus: statusForm.accountStatus,
        reason: statusForm.reason || undefined,
      };
      await api.put(`/admin/users/${selected._id}/status`, payload);
      setToast(`Account status updated to "${prettify(statusForm.accountStatus)}".`);
      setTimeout(() => setToast(""), 4000);
      setSelected(null);
      load();
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to update status");
    } finally {
      setSaving(false);
    }
  };

  const fmtDate = (s) =>
    s
      ? new Date(s).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "—";

  const counts = {
    total: users.length,
    active: users.filter((u) => u.accountStatus === "active").length,
    suspended: users.filter((u) => u.accountStatus === "suspended").length,
    pending: users.filter((u) =>
      ["pending_email_verification", "deactivated"].includes(u.accountStatus),
    ).length,
  };

  const RoleBadge = ({ role }) => (
    <span
      className={`text-[10px] uppercase font-bold px-2 py-1 rounded-full ${ROLE_STYLES[role] || "bg-slate-100 text-slate-700"}`}
    >
      {ROLE_LABELS[role] || role || "—"}
    </span>
  );

  return (
    <DashboardLayout
      title="User Management"
      subtitle="Search, filter and manage account status for every user across the LifeLink platform."
    >
      {toast && (
        <div className="card p-3 mb-4 bg-emerald-50 border-emerald-100 text-sm text-emerald-700">
          ✅ {toast}
        </div>
      )}
      {error && (
        <div className="card p-3 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* KPI summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Users" value={counts.total} emoji="👥" accent="teal" />
        <StatCard label="Active" value={counts.active} emoji="✅" accent="teal" />
        <StatCard label="Suspended" value={counts.suspended} emoji="⛔" accent="rose" />
        <StatCard label="Pending / Deactivated" value={counts.pending} emoji="⏳" accent="amber" />
      </div>

      {/* Filters */}
      <div className="card p-4 mb-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className="label">Role</label>
          <select
            className="input"
            value={filters.role}
            onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value }))}
          >
            <option value="">All roles</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Account Status</label>
          <select
            className="input"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="">All statuses</option>
            {ACCOUNT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {prettify(s)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Search</label>
          <input
            className="input"
            placeholder="Name, email, city..."
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
          />
        </div>
        <div className="flex items-end">
          <button
            className="btn-secondary w-full"
            onClick={() => setFilters({ role: "", status: "", q: "" })}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {loading ? (
        <Loading label="Loading users..." />
      ) : users.length === 0 ? (
        <EmptyState
          emoji="🔍"
          title="No users match"
          subtitle="Adjust the filters above to find users."
        />
      ) : (
        <DataTable
          columns={[
            { key: "name", label: "Name" },
            { key: "email", label: "Email" },
            { key: "role", label: "Role" },
            { key: "status", label: "Account Status" },
            { key: "hospital", label: "Hospital" },
            { key: "created", label: "Joined" },
            { key: "actions", label: "" },
          ]}
          rows={users}
          renderRow={(u) => {
            const isSuperAdmin = u.role === "super_admin";
            return (
              <tr key={u._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">
                  {u.name || "—"}
                </td>
                <td className="px-4 py-3 text-slate-700">{u.email || "—"}</td>
                <td className="px-4 py-3">
                  <RoleBadge role={u.role} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={u.accountStatus} />
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {u.hospital?.name || "—"}
                </td>
                <td className="px-4 py-3 text-slate-500 text-xs">
                  {fmtDate(u.createdAt)}
                </td>
                <td className="px-4 py-3 text-right">
                  {isSuperAdmin ? (
                    <span className="text-[10px] font-semibold text-purple-600 bg-purple-50 px-2 py-1 rounded-full">
                      Protected
                    </span>
                  ) : (
                    <button
                      className="text-xs font-semibold text-teal-700 hover:underline"
                      onClick={() => openManage(u)}
                    >
                      Manage Status →
                    </button>
                  )}
                </td>
              </tr>
            );
          }}
        />
      )}

      {/* Manage status modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Manage: ${selected.name}` : ""}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setSelected(null)}>
              Cancel
            </button>
            <button
              className="btn-primary disabled:opacity-60"
              onClick={submitStatus}
              disabled={saving || !statusForm.accountStatus}
            >
              {saving ? "Updating..." : "Confirm Change"}
            </button>
          </>
        }
      >
        {!selected ? (
          <p>No user selected.</p>
        ) : (
          <div className="space-y-4">
            {/* User context */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Name</p>
                <p className="font-semibold text-slate-800">{selected.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Email</p>
                <p className="font-semibold text-slate-800">{selected.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Role</p>
                <RoleBadge role={selected.role} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Current Status</p>
                <StatusBadge status={selected.accountStatus} />
              </div>
              {selected.hospital && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Hospital</p>
                  <p className="font-semibold text-slate-800">
                    {selected.hospital.name}
                  </p>
                </div>
              )}
            </div>

            {selected.role === "super_admin" && (
              <div className="card p-3 bg-purple-50 border-purple-100 text-sm text-purple-800">
                This is a Super Admin account. Super Admin accounts are
                protected and their status cannot be modified from the user
                management interface.
              </div>
            )}

            {/* Status form */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              {formError && (
                <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">
                  {formError}
                </p>
              )}
              <div>
                <label className="label">New account status</label>
                <select
                  className="input"
                  value={statusForm.accountStatus}
                  onChange={(e) =>
                    setStatusForm((s) => ({ ...s, accountStatus: e.target.value }))
                  }
                  disabled={selected.role === "super_admin"}
                >
                  <option value="">Select status...</option>
                  {ACCOUNT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {prettify(s)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Reason</label>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="Document the reason for this change (e.g. policy violation, KYC clearance)."
                  value={statusForm.reason}
                  onChange={(e) =>
                    setStatusForm((s) => ({ ...s, reason: e.target.value }))
                  }
                  disabled={selected.role === "super_admin"}
                />
              </div>
              <p className="text-xs text-slate-400">
                The change — including the previous status, the new status and
                your reason — is written to the audit log.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
