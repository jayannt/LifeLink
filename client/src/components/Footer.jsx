import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-10 grid md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-red-600 flex items-center justify-center text-white">
              ❤
            </span>
            <span className="text-lg font-extrabold text-white">
              Life<span className="text-teal-400">Link</span>
            </span>
          </div>
          <p className="mt-3 text-sm text-slate-400">
            A controlled, hospital-integrated organ donation and transplant
            management system. Every donation goes through verified hospitals
            and authorised professionals.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-white">Quick Links</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="hover:text-teal-400" to="/how-it-works">How It Works</Link></li>
            <li><Link className="hover:text-teal-400" to="/awareness">Awareness</Link></li>
            <li><Link className="hover:text-teal-400" to="/about">About</Link></li>
            <li><Link className="hover:text-teal-400" to="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white">Account</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="hover:text-teal-400" to="/login">Login</Link></li>
            <li><Link className="hover:text-teal-400" to="/register">Register</Link></li>
            <li><Link className="hover:text-teal-400" to="/privacy">Privacy Policy</Link></li>
            <li><Link className="hover:text-teal-400" to="/terms">Terms</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white">Disclaimer</h4>
          <p className="mt-3 text-xs text-slate-400">
            LifeLink is an academic MCA major-project prototype. It is not a
            government-authorised transplant allocation network and does not
            claim official integration with NOTTO, SOTTO, or ROTTO. The
            allocation engine produces decision-support output only.
          </p>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} LifeLink — Organ Donation & Transplant Management System
      </div>
    </footer>
  );
}
