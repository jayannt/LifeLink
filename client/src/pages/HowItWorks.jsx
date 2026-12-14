import { Link } from "react-router-dom";

const steps = [
  { icon: "📝", title: "Donor registers interest", desc: "A donor creates an account and submits a donor application — choosing living donation or a deceased pledge — and selects a preferred verified hospital." },
  { icon: "✉️", title: "Email & identity verification", desc: "The donor's email and contact details are verified. The hospital receives the application for review." },
  { icon: "🗂️", title: "Document collection", desc: "The hospital's transplant coordinator requests identity, address, and medical documents. These are uploaded securely and verified by authorised officers." },
  { icon: "🩺", title: "Medical assessment", desc: "Authorised medical officers record clinical assessments, lab reports, and suitability decisions. Donors are never auto-approved." },
  { icon: "✍️", title: "Consent & legal authorisation", desc: "Consent is recorded by authorised personnel. Where applicable, the Authorisation Committee reviews the case before any transplant." },
  { icon: "🧮", title: "Allocation proposal", desc: "When an organ becomes available, the allocation engine generates a ranked candidate list as decision support. It never makes the final decision." },
  { icon: "🎁", title: "Organ offer", desc: "An authorised allocation officer reviews the proposal and creates an organ offer to the recipient's hospital. The hospital accepts or declines." },
  { icon: "🩻", title: "Transplant case", desc: "A transplant case is initiated with a unique case ID and moves through controlled stages: verification, review, authorisation, logistics, surgery, and follow-up." },
];

export default function HowItWorks() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-extrabold text-center">How LifeLink Works</h1>
      <p className="text-center text-slate-500 mt-2">
        A controlled, multi-stage workflow. Donors and recipients never transact directly.
      </p>

      <div className="mt-10 space-y-4">
        {steps.map((s, i) => (
          <div key={i} className="card p-6 flex gap-4">
            <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-2xl shrink-0">
              {s.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-teal-600">
                  Step {i + 1}
                </span>
              </div>
              <h3 className="font-bold text-slate-800">{s.title}</h3>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                {s.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 card p-6 bg-amber-50 border-amber-100">
        <h3 className="font-bold text-amber-800">Important</h3>
        <p className="text-sm text-amber-700 mt-1">
          Registering a donation interest is NOT an automatic organ-removal
          authorisation. A deceased donor pledge is an expression of intent.
          Only authorised hospital personnel can create and process an
          operational deceased donor case, and only after statutory
          certification and consent verification.
        </p>
      </div>

      <div className="mt-8 text-center">
        <Link to="/register" className="btn-primary">
          Register Now
        </Link>
      </div>
    </div>
  );
}
