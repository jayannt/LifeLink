import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    setToken("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setMsg(data.message);
      if (data.resetToken) setToken(data.resetToken);
    } catch (err) {
      setError(err.response?.data?.message || "Request failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center bg-gradient-to-b from-teal-50 to-white px-4 py-14">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-extrabold text-center">Forgot Password</h1>
        <p className="text-sm text-slate-500 text-center mt-1">
          Enter your email to receive a reset token.
        </p>

        {msg && (
          <p className="mt-4 text-sm text-emerald-700 bg-emerald-50 rounded-xl px-4 py-3">
            {msg}
          </p>
        )}
        {token && (
          <div className="mt-3 text-xs text-slate-600 bg-slate-50 rounded-xl px-4 py-3 break-all">
            <p className="font-semibold">Demo reset token (use within 1 hour):</p>
            <p className="mt-1 font-mono">{token}</p>
            <Link to={`/reset-password?token=${token}`} className="text-teal-600 hover:underline">
              Go to reset page →
            </Link>
          </div>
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
              required
            />
          </div>
          <button disabled={loading} className="btn-primary w-full disabled:opacity-60">
            {loading ? "Sending..." : "Send Reset Token"}
          </button>
        </form>

        <p className="mt-5 text-sm text-center text-slate-500">
          <Link to="/login" className="font-semibold text-teal-600 hover:underline">
            ← Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
