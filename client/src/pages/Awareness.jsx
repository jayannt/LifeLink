const facts = [
  { emoji: "🫀", title: "One donor can save up to 8 lives", desc: "Through organ donation, a single deceased donor can save or dramatically improve up to 8 lives through organ transplants." },
  { emoji: "👁️", title: "And enhance many more", desc: "Tissue donation — cornea, bone, skin, heart valves — can improve the lives of dozens more recipients." },
  { emoji: "🧬", title: "Living donation is possible", desc: "Kidneys and a portion of the liver can be donated by living donors, typically to a near-relative, under strict legal and medical safeguards." },
  { emoji: "📋", title: "Pledge is not removal", desc: "Signing up as a deceased donor is a pledge of intent. Actual organ retrieval happens only after brain-stem death certification and family consent." },
];

const faqs = [
  { q: "Who can register as a donor?", a: "Any adult (18+) in good health can register a donation interest. Final medical suitability is assessed by authorised hospital medical officers — registration alone does not guarantee eligibility." },
  { q: "Can I choose my recipient?", a: "No. Direct donor-to-recipient selection is prohibited. Allocation follows the applicable authorised policy and is reviewed by an authorised allocation officer. LifeLink never allows donors and recipients to contact each other." },
  { q: "Is there any payment involved?", a: "No. Buying, selling, auctioning, or financially negotiating organs is illegal under the Transplantation of Human Organs and Tissues Act, 1994. Any such activity must be reported immediately." },
  { q: "What is brain-stem death?", a: "Brain-stem death is the irreversible cessation of all brain-stem function. It is certified by a legally constituted medical board and is distinct from coma. Only after this certification can deceased organ donation proceed." },
  { q: "Can I withdraw my consent?", a: "Yes. A donor may withdraw consent or a pledge at any time through the platform. The withdrawal is recorded in an audit trail." },
  { q: "Will my information be public?", a: "No. Donor and recipient personal and medical information is strictly confidential. Public APIs never expose personal data. Hospital staff access only the information authorised for their institution." },
];

export default function Awareness() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-extrabold text-center">
        Organ Donation Awareness
      </h1>
      <p className="text-center text-slate-500 mt-2">
        Understanding organ donation saves lives.
      </p>

      <div className="mt-10 grid md:grid-cols-2 gap-4">
        {facts.map((f) => (
          <div key={f.title} className="card p-6">
            <p className="text-3xl">{f.emoji}</p>
            <h3 className="mt-2 font-bold text-slate-800">{f.title}</h3>
            <p className="text-sm text-slate-600 mt-1">{f.desc}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-12 text-2xl font-bold">Frequently Asked Questions</h2>
      <div className="mt-4 space-y-3">
        {faqs.map((f, i) => (
          <details key={i} className="card p-5">
            <summary className="font-semibold text-slate-800 cursor-pointer">
              {f.q}
            </summary>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
