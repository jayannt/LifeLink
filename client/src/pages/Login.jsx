import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { HOSPITAL_ROLES } from "../lib/navigation";

const roleHome = (role) => {
  if (role === "donor") return "/donor";
  if (role === "recipient") return "/recipient";
  if (role === "super_admin" || role === "platform_auditor" || role === "medical_auditor")
    return "/admin";
  if (HOSPITAL_ROLES.includes(role)) return "/hospital";
  return "/";
};

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await login(email, password);
      navigate(roleHome(data.role));
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center bg-gradient-to-b from-teal-50 to-white px-4 py-14">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-extrabold text-center">Welcome back</h1>
        <p className="text-sm text-slate-500 text-center mt-1">
          Login to your LifeLink account
        </p>

        {params.get("expired") === "1" && (
          <p className="mt-4 text-sm text-amber-700 bg-amber-50 rounded-xl px-4 py-3">
            Your session has expired. Please login again.
          </p>
        )}
        {error && (
          <p className="mt-4 text-sm text-rose-600 bg-rose-50 rounded-xl px-4 py-3">
            {error}
          </p>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="label">Email</label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <label className="label">Password</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <button
            disabled={loading}
            className="btn-primary w-full disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div className="mt-4 text-right">
          <Link
            to="/forgot-password"
            className="text-xs text-teal-600 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <p className="mt-5 text-sm text-center text-slate-500">
          New here?{" "}
          <Link
            to="/register"
            className="font-semibold text-teal-600 hover:underline"
          >
            Create an account
          </Link>
        </p>

        <div className="mt-4 text-xs text-slate-500 bg-slate-50 rounded-xl px-3 py-3 space-y-1">
          <p className="font-semibold text-slate-600">Demo credentials:</p>
          <p>Admin: admin@lifelink.com / Admin@123</p>
          <p>Donor: ramesh@demo.com / Donor@123</p>
          <p>Recipient: john@demo.com / Patient@123</p>
          <p>Hospital: apollo.admin@demo.com / Hospital@123</p>
        </div>
      </div>
    </div>
  );
}
