import { useState } from "react";

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-extrabold">Contact Us</h1>
      <p className="text-slate-500 mt-2">
        Questions about LifeLink? Reach out below.
      </p>

      {sent ? (
        <div className="card mt-6 p-6 text-center">
          <p className="text-3xl">✅</p>
          <p className="mt-2 font-semibold text-emerald-700">
            Thank you! Your message has been noted.
          </p>
          <p className="text-sm text-slate-500 mt-1">
            (Demo only — no message was actually sent.)
          </p>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
          className="card mt-6 p-6 space-y-4"
        >
          <div>
            <label className="label">Your Name</label>
            <input
              className="input"
              value={form.name}
              onChange={set("name")}
              required
            />
          </div>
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
            <label className="label">Message</label>
            <textarea
              className="input"
              rows="4"
              value={form.message}
              onChange={set("message")}
              required
            />
          </div>
          <button className="btn-primary w-full">Send Message</button>
        </form>
      )}
    </div>
  );
}
