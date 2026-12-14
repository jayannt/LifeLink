import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../lib/api";
import { ORGANS, BLOOD_GROUPS } from "../lib/constants";

export default function DonationForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    organ: "",
    bloodGroup: "",
    city: "",
    hospital: "",
    note: "",
    status: "available",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      api.get(`/donations/${id}`).then((r) =>
        setForm({
          organ: r.data.organ,
          bloodGroup: r.data.bloodGroup,
          city: r.data.city,
          hospital: r.data.hospital,
          note: r.data.note || "",
          status: r.data.status,
        }),
      );
    }
  }, [id]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isEdit) await api.put(`/donations/${id}`, form);
      else await api.post("/donations", form);
      navigate("/donor");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="card p-8">
        <h1 className="text-2xl font-extrabold">
          {isEdit ? "Edit Donation ✏️" : "Add a Donation 🫀"}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {isEdit
            ? "Update the details of your donation."
            : "Tell receivers what you're donating and where it's available."}
        </p>

        {error && (
          <p className="mt-4 text-sm text-rose-600 bg-rose-50 rounded-xl px-4 py-3">
            {error}
          </p>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Organ *</label>
              <select
                className="input"
                value={form.organ}
                onChange={set("organ")}
                required
              >
                <option value="">Select organ</option>
                {ORGANS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Blood Group *</label>
              <select
                className="input"
                value={form.bloodGroup}
                onChange={set("bloodGroup")}
                required
              >
                <option value="">Select blood group</option>
                {BLOOD_GROUPS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">City *</label>
              <input
                className="input"
                value={form.city}
                onChange={set("city")}
                placeholder="Mumbai"
                required
              />
            </div>
            <div>
              <label className="label">Hospital where it's available *</label>
              <input
                className="input"
                value={form.hospital}
                onChange={set("hospital")}
                placeholder="Apollo Hospital"
                required
              />
            </div>
          </div>
          <div>
            <label className="label">Note (optional)</label>
            <textarea
              className="input"
              rows="3"
              value={form.note}
              onChange={set("note")}
              placeholder="e.g. Medically screened, available immediately..."
            />
          </div>

          {isEdit && (
            <div>
              <label className="label">Status</label>
              <select
                className="input"
                value={form.status}
                onChange={set("status")}
              >
                <option value="available">Available</option>
                <option value="matched">Matched</option>
                <option value="completed">Completed (Transplanted)</option>
              </select>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              disabled={loading}
              className="btn-primary flex-1 disabled:opacity-60"
            >
              {loading
                ? "Saving..."
                : isEdit
                  ? "Update Donation"
                  : "Add Donation"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/donor")}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
