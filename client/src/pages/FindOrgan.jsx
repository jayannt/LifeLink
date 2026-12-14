import { useEffect, useState } from "react";
import api from "../lib/api";
import OrganCard from "../components/OrganCard";
import { ORGANS, BLOOD_GROUPS } from "../lib/constants";

export default function FindOrgan() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    organ: "",
    bloodGroup: "",
    city: "",
  });

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const params = Object.fromEntries(
          Object.entries(filters).filter(([, v]) => v),
        );
        params.status = "available";
        const { data } = await api.get("/donations", { params });
        setDonations(data);
      } catch (e) {
        console.log(e);
      }
      setLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [filters]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold">Find an Organ 🫀</h1>
        <p className="text-slate-500 mt-2">
          Search currently available organs by organ type, blood group and city.
        </p>
      </div>

      {/* Filters */}
      <div className="card p-4 mt-8 grid md:grid-cols-4 gap-3">
        <select
          className="input"
          value={filters.organ}
          onChange={(e) => setFilters({ ...filters, organ: e.target.value })}
        >
          <option value="">All Organs</option>
          {ORGANS.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <select
          className="input"
          value={filters.bloodGroup}
          onChange={(e) =>
            setFilters({ ...filters, bloodGroup: e.target.value })
          }
        >
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <input
          className="input"
          placeholder="Search by city..."
          value={filters.city}
          onChange={(e) => setFilters({ ...filters, city: e.target.value })}
        />
        <button
          className="btn-secondary"
          onClick={() => setFilters({ organ: "", bloodGroup: "", city: "" })}
        >
          Clear Filters
        </button>
      </div>

      <p className="mt-6 text-sm text-slate-500">
        {loading
          ? "Searching..."
          : `${donations.length} organ${donations.length === 1 ? "" : "s"} available`}
      </p>

      {loading ? (
        <div className="mt-4 grid md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="card p-5 h-64 animate-pulse bg-slate-100"
            ></div>
          ))}
        </div>
      ) : donations.length === 0 ? (
        <div className="card p-12 mt-4 text-center">
          <p className="text-4xl">🔍</p>
          <p className="mt-3 font-semibold">No organs found</p>
          <p className="text-sm text-slate-500 mt-1">
            Try changing your filters, or check back later.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid sm:grid-cols-2 md:grid-cols-3 gap-5">
          {donations.map((d) => (
            <OrganCard key={d._id} donation={d} />
          ))}
        </div>
      )}
    </div>
  );
}
