import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { BLOOD_GROUPS } from "../lib/constants";

export default function Register() {
  const [role, setRole] = useState("donor");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    city: "",
    state: "",
    bloodGroup: "",
    age: "",
    dateOfBirth: "",
    gender: "undisclosed",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8)
      return setError("Password must be at least 8 characters with uppercase, lowercase and a number.");
    if (!/[A-Z]/.test(form.password) || !/[a-z]/.test(form.password) || !/[0-9]/.test(form.password))
      return setError("Password must include uppercase, lowercase and a number.");
    setLoading(true);
    try {
      const data = await register({
        ...form,
        age: form.age ? Number(form.age) : undefined,
        role,
      });
      navigate(data.role === "donor" ? "/donor" : "/recipient");
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center bg-gradient-to-b from-teal-50 to-white px-4 py-14">
      <div className="card w-full max-w-lg p-8">
        <h1 className="text-2xl font-extrabold text-center">Join LifeLink</h1>
        <p className="text-sm text-slate-500 text-center mt-1">
          Public registration is for donors and recipients. Hospital staff
          accounts are created by your hospital administrator.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole("donor")}
            className={`rounded-xl border-2 p-4 text-left transition ${role === "donor" ? "border-teal-500 bg-teal-50" : "border-slate-200 hover:border-slate-300"}`}
          >
            <span className="text-xl">💚</span>
            <p className="font-bold text-sm mt-1">I want to Donate</p>
            <p className="text-xs text-slate-500">Register as a donor</p>
          </button>
          <button
            type="button"
            onClick={() => setRole("recipient")}
            className={`rounded-xl border-2 p-4 text-left transition ${role === "recipient" ? "border-teal-500 bg-teal-50" : "border-slate-200 hover:border-slate-300"}`}
          >
            <span className="text-xl">🏥</span>
            <p className="font-bold text-sm mt-1">I need an Organ</p>
            <p className="text-xs text-slate-500">Register as a recipient</p>
          </button>
        </div>

        {error && (
          <p className="mt-4 text-sm text-rose-600 bg-rose-50 rounded-xl px-4 py-3">
            {error}
          </p>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="label">Full Name</label>
            <input
              className="input"
              value={form.name}
              onChange={set("name")}
              required
            />
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                className="input"
                value={form.email}
                onChange={set("email")}
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                className="input"
                value={form.password}
                onChange={set("password")}
                placeholder="Min 8, with Aa1"
                required
              />
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Phone</label>
              <input
                className="input"
                value={form.phone}
                onChange={set("phone")}
                placeholder="9876543210"
              />
            </div>
            <div>
              <label className="label">Date of Birth</label>
              <input
                type="date"
                className="input"
                value={form.dateOfBirth}
                onChange={set("dateOfBirth")}
              />
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">City</label>
              <input
                className="input"
                value={form.city}
                onChange={set("city")}
              />
            </div>
            <div>
              <label className="label">State</label>
              <input
                className="input"
                value={form.state}
                onChange={set("state")}
              />
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="label">Blood Group</label>
              <select
                className="input"
                value={form.bloodGroup}
                onChange={set("bloodGroup")}
              >
                <option value="">Select</option>
                {BLOOD_GROUPS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Age</label>
              <input
                type="number"
                className="input"
                value={form.age}
                onChange={set("age")}
                min={1}
                max={120}
              />
            </div>
            <div>
              <label className="label">Gender</label>
              <select
                className="input"
                value={form.gender}
                onChange={set("gender")}
              >
                <option value="undisclosed">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="card p-4 bg-amber-50 border-amber-100 text-xs text-amber-700">
            Registering a donation interest does NOT guarantee donation
            eligibility or transplantation. All medical and legal decisions are
            made by authorised hospital personnel.
          </div>

          <button
            disabled={loading}
            className="btn-primary w-full disabled:opacity-60"
          >
            {loading
              ? "Creating account..."
              : `Register as ${role === "donor" ? "Donor" : "Recipient"}`}
          </button>
        </form>

        <p className="mt-5 text-sm text-center text-slate-500">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-teal-600 hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
