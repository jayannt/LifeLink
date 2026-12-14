import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api";
import { ORGANS, ORGAN_STYLES } from "../lib/constants";

export default function Home() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api
      .get("/stats")
      .then((r) => setStats(r.data))
      .catch(() => {});
  }, []);

  const statItems = [
    { label: "Registered Donors", value: stats?.donors, emoji: "🧑‍🤝‍🧑" },
    { label: "Registered Recipients", value: stats?.recipients, emoji: "🏥" },
    { label: "Verified Hospitals", value: stats?.hospitals, emoji: "🏥" },
    { label: "Transplants Completed", value: stats?.saved, emoji: "💚" },
  ];

  const steps = [
    {
      n: "1",
      title: "Donor Registers Interest",
      desc: "A donor creates an account and submits a donation application — living or deceased pledge — to their preferred registered hospital.",
    },
    {
      n: "2",
      title: "Hospital Verifies & Assesses",
      desc: "The hospital's transplant coordinator reviews the application, collects documents, and medical officers perform clinical assessment.",
    },
    {
      n: "3",
      title: "Allocation & Transplant",
      desc: "When an organ becomes available, the allocation engine proposes candidates. Authorised officers review, generate an organ offer, and the transplant case proceeds through controlled stages.",
    },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-b from-teal-50 via-white to-white">
        <div className="max-w-6xl mx-auto px-4 pt-16 pb-20 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-600 text-xs font-bold uppercase tracking-wider">
              ❤️ One decision. One life.
            </span>
            <h1 className="mt-4 text-4xl md:text-6xl font-extrabold leading-[1.1] text-slate-900">
              Become the reason{" "}
              <span className="bg-gradient-to-r from-teal-600 to-emerald-500 bg-clip-text text-transparent">
                someone lives
              </span>
              .
            </h1>
            <p className="mt-5 text-lg text-slate-600 leading-relaxed">
              LifeLink is a controlled, hospital-integrated organ donation and
              transplant management system. Donors and recipients never transact
              directly — every donation goes through verified hospitals, medical
              professionals, and authorised allocation.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="btn-primary">
                Register as a Donor
              </Link>
              <Link to="/how-it-works" className="btn-secondary">
                How It Works →
              </Link>
            </div>
          </div>

          <div className="relative hidden md:flex items-center justify-center py-8">
            <div className="absolute -top-2 -left-4 w-40 h-40 bg-teal-100 rounded-full blur-3xl opacity-70"></div>
            <div className="absolute -bottom-2 -right-4 w-40 h-40 bg-rose-100 rounded-full blur-3xl opacity-70"></div>
            <div className="card relative p-6 w-80 rotate-2 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-400 to-red-500 flex items-center justify-center text-2xl">
                  🫘
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
                  Verified
                </span>
              </div>
              <h3 className="mt-3 text-lg font-bold">Kidney Donation</h3>
              <span className="inline-block mt-1 text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                O+
              </span>
              <div className="mt-3 text-sm text-slate-600 space-y-1">
                <p>🏥 Apollo Hospital, Mumbai</p>
                <p>🩺 Under medical review</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-6xl mx-auto px-4 -mt-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statItems.map((s) => (
            <div key={s.label} className="card p-5 text-center">
              <p className="text-2xl">{s.emoji}</p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900">
                {s.value ?? "—"}
              </p>
              <p className="text-xs font-medium text-slate-500 mt-1">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-extrabold text-center">
          How LifeLink Works
        </h2>
        <p className="text-center text-slate-500 mt-2">
          A controlled, verified, multi-stage workflow — never direct donor-to-recipient contact.
        </p>
        <div className="mt-10 grid md:grid-cols-3 gap-6">
          {steps.map((s) => (
            <div key={s.n} className="card p-6">
              <span className="w-10 h-10 rounded-full bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-extrabold flex items-center justify-center">
                {s.n}
              </span>
              <h3 className="mt-4 font-bold text-lg">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Organs */}
      <section className="bg-white border-y border-slate-100">
        <div className="max-w-6xl mx-auto px-4 py-16">
          <h2 className="text-3xl font-extrabold text-center">
            Organs You Can Donate
          </h2>
          <p className="text-center text-slate-500 mt-2">
            One donor can save up to 8 lives.
          </p>
          <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {ORGANS.slice(0, 5).map((o) => {
              const s = ORGAN_STYLES[o];
              return (
                <div
                  key={o}
                  className="card p-4 text-center hover:shadow-md transition"
                >
                  <div
                    className={`w-12 h-12 mx-auto rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-2xl`}
                  >
                    {s.emoji}
                  </div>
                  <p className="mt-2 text-sm font-semibold">{o}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Compliance note */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="card p-8 bg-gradient-to-br from-slate-50 to-slate-100">
          <h2 className="text-xl font-bold text-slate-800">
            Built on legal and ethical foundations
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            LifeLink is designed around the Transplantation of Human Organs and
            Tissues Act (THOTA), 1994 and the 2014 Rules. The system enforces
            hospital verification, consent management, medical assessment by
            authorised professionals, and an auditable allocation workflow.
            Donors and recipients never transact directly — every step is
            controlled and recorded.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Note: LifeLink is an academic decision-support prototype for an MCA
            major project. It is not a government-authorised transplant
            allocation network and does not claim official integration with
            NOTTO, SOTTO, or ROTTO.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="rounded-3xl bg-gradient-to-r from-teal-600 to-emerald-600 px-8 py-12 text-center text-white">
          <h2 className="text-3xl font-extrabold">
            Ready to make a difference?
          </h2>
          <p className="mt-2 text-teal-50">
            Register your donation interest. Your application goes to your
            preferred verified hospital for review.
          </p>
          <div className="mt-6 flex justify-center gap-3 flex-wrap">
            <Link
              to="/register"
              className="px-6 py-3 rounded-xl bg-white text-teal-700 font-bold hover:bg-teal-50 transition"
            >
              Register as Donor
            </Link>
            <Link
              to="/awareness"
              className="px-6 py-3 rounded-xl bg-teal-700/40 text-white font-bold hover:bg-teal-700/60 transition"
            >
              Learn About Organ Donation
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
