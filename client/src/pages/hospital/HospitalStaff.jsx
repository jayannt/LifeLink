import { useEffect, useState, useCallback } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import DataTable from "../../components/DataTable";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import Pagination from "../../components/Pagination";
import { Loading, ErrorBox } from "../../components/Loading";
import { ROLE_LABELS, ROLE_STYLES, prettify } from "../../lib/constants";

// HospitalStaff — manage the hospital's staff accounts. Lists all staff in a
// DataTable with an active toggle, plus an "Add Staff" modal that creates a
// new account via POST /api/hospital-staff. Newly created credentials (email
// + default password) are surfaced to the admin in a success modal.
const STAFF_ROLES = [
  "transplant_coordinator",
  "medical_officer",
  "verification_officer",
  "allocation_officer",
  "laboratory_officer",
  "medical_auditor",
];

const DEFAULT_PASSWORD = "LifeLink@123";

export default function HospitalStaff() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [staff, setStaff] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [createdCreds, setCreatedCreds] = useState(null);

  const [togglingId, setTogglingId] = useState(null);
  const [toast, setToast] = useState("");

  const emptyForm = {
    name: "",
    email: "",
    phone: "",
    role: "transplant_coordinator",
    designation: "",
    department: "",
    employeeId: "",
    medicalRegistrationNumber: "",
    password: "",
  };
  const [form, setForm] = useState(emptyForm);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const load = useCallback(async (p) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/hospital-staff", {
        params: { page: p, limit: 10 },
      });
      // The endpoint may return an array or a paginated envelope.
      if (Array.isArray(data)) {
        setStaff(data);
        setPagination(null);
      } else {
        setStaff(data?.data || []);
        setPagination(data?.pagination || null);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load staff");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load]);

  const submit = async (e) => {
    e.preventDefault();
    setCreating(true);
    setFormError("");
    try {
      // Send empty password so the backend uses its default.
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      const { data } = await api.post("/hospital-staff", payload);
      setCreatedCreds({
        name: data.name || form.name,
        email: data.email || form.email,
        password: form.password || DEFAULT_PASSWORD,
      });
      setForm(emptyForm);
      setAddOpen(false);
      setPage(1);
      load(1);
      setToast("Staff account created.");
      setTimeout(() => setToast(""), 4000);
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to create staff");
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (s) => {
    setTogglingId(s._id);
    try {
      await api.put(`/hospital-staff/${s._id}`, { active: !s.active });
      setStaff((list) =>
        list.map((x) => (x._id === s._id ? { ...x, active: !s.active } : x)),
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update staff");
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Staff Management"
      subtitle="Create and manage the team members who can act on behalf of your hospital."
      actions={
        <button
          className="btn-primary"
          onClick={() => {
            setForm(emptyForm);
            setFormError("");
            setAddOpen(true);
          }}
        >
          + Add Staff
        </button>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Staff"
          value={pagination?.total ?? staff.length}
          emoji="👥"
          accent="teal"
        />
        <StatCard
          label="Active"
          value={staff.filter((s) => s.active).length}
          emoji="✅"
          accent="teal"
        />
        <StatCard
          label="Inactive"
          value={staff.filter((s) => !s.active).length}
          emoji="⏸️"
          accent="slate"
        />
        <StatCard
          label="Coordinators"
          value={staff.filter((s) => s.role === "transplant_coordinator").length}
          emoji="🧭"
          accent="sky"
        />
      </div>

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

      {loading ? (
        <Loading label="Loading staff..." />
      ) : staff.length === 0 ? (
        <EmptyState
          emoji="👥"
          title="No staff yet"
          subtitle="Add your first team member to start processing donor applications."
          action={
            <button
              className="btn-primary"
              onClick={() => {
                setForm(emptyForm);
                setFormError("");
                setAddOpen(true);
              }}
            >
              + Add Staff
            </button>
          }
        />
      ) : (
        <>
          <DataTable
            columns={[
              { key: "name", label: "Name" },
              { key: "email", label: "Email" },
              { key: "role", label: "Role" },
              { key: "designation", label: "Designation" },
              { key: "active", label: "Active" },
            ]}
            rows={staff}
            renderRow={(s) => (
              <tr key={s._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">
                  {s.name}
                  {s.employeeId && (
                    <span className="block text-[11px] text-slate-400 font-mono">
                      Emp ID: {s.employeeId}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">{s.email}</td>
                <td className="px-4 py-3">
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-1 rounded-full ${
                      ROLE_STYLES[s.role] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {ROLE_LABELS[s.role] || prettify(s.role)}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {s.designation || "—"}
                </td>
                <td className="px-4 py-3">
                  <button
                    disabled={togglingId === s._id}
                    onClick={() => toggleActive(s)}
                    className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full ${
                      s.active
                        ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                        : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                    } disabled:opacity-60`}
                  >
                    {togglingId === s._id
                      ? "..."
                      : s.active
                        ? "Active"
                        : "Inactive"}
                  </button>
                </td>
              </tr>
            )}
          />
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}

      {/* Add staff modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Staff Member"
        footer={
          <>
            <button
              className="btn-secondary"
              onClick={() => setAddOpen(false)}
              disabled={creating}
            >
              Cancel
            </button>
            <button
              className="btn-primary disabled:opacity-60"
              onClick={submit}
              disabled={creating}
            >
              {creating ? "Creating..." : "Create Account"}
            </button>
          </>
        }
      >
        <form onSubmit={submit} className="space-y-3">
          {formError && (
            <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">
              {formError}
            </p>
          )}
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="label">Full name *</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Email *</label>
              <input
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Role *</label>
              <select
                className="input"
                value={form.role}
                onChange={(e) => set("role", e.target.value)}
              >
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r] || prettify(r)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Designation</label>
              <input
                className="input"
                value={form.designation}
                onChange={(e) => set("designation", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Department</label>
              <input
                className="input"
                value={form.department}
                onChange={(e) => set("department", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Employee ID</label>
              <input
                className="input"
                value={form.employeeId}
                onChange={(e) => set("employeeId", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Medical registration no.</label>
              <input
                className="input"
                value={form.medicalRegistrationNumber}
                onChange={(e) =>
                  set("medicalRegistrationNumber", e.target.value)
                }
              />
            </div>
          </div>
          <div>
            <label className="label">Password (optional)</label>
            <input
              className="input"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              placeholder={`Leave blank to use default "${DEFAULT_PASSWORD}"`}
            />
            <p className="text-xs text-slate-400 mt-1">
              The default password is <strong>{DEFAULT_PASSWORD}</strong>. The
              staff member should change it after first login.
            </p>
          </div>
        </form>
      </Modal>

      {/* Created credentials modal */}
      <Modal
        open={!!createdCreds}
        onClose={() => setCreatedCreds(null)}
        title="Staff Account Created"
        footer={
          <button className="btn-primary" onClick={() => setCreatedCreds(null)}>
            Done
          </button>
        }
      >
        <p className="text-sm text-slate-700">
          The account has been created. Please share these credentials securely
          with the staff member:
        </p>
        <div className="mt-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm">
          <p>
            <span className="text-slate-500">Name:</span>{" "}
            <span className="font-semibold text-slate-800">
              {createdCreds?.name}
            </span>
          </p>
          <p className="mt-1">
            <span className="text-slate-500">Email:</span>{" "}
            <span className="font-semibold text-slate-800">
              {createdCreds?.email}
            </span>
          </p>
          <p className="mt-1">
            <span className="text-slate-500">Password:</span>{" "}
            <span className="font-mono font-semibold text-teal-700">
              {createdCreds?.password}
            </span>
          </p>
        </div>
        <p className="text-xs text-slate-400 mt-3">
          Ask the staff member to log in and change the password immediately.
        </p>
      </Modal>
    </DashboardLayout>
  );
}
