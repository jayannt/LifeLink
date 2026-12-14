export default function Terms() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-extrabold">Terms and Conditions</h1>
      <div className="mt-6 space-y-4 text-slate-700 text-sm leading-relaxed">
        <p>
          By using LifeLink, you agree to the following terms.
        </p>
        <h2 className="text-lg font-bold mt-6">1. No Direct Donor-Recipient Contact</h2>
        <p>
          Donors and recipients must never transact directly through the
          platform. Donors cannot select, contact, accept, or reject
          recipients. Recipients cannot browse donors, contact donors, or
          request organs from specific donors. All transactions go through
          verified hospitals and authorised personnel.
        </p>
        <h2 className="text-lg font-bold mt-6">2. No Commercial Dealing</h2>
        <p>
          Buying, selling, auctioning, or financially negotiating organs is
          strictly prohibited and illegal under the Transplantation of Human
          Organs and Tissues Act, 1994. Any such activity must be reported
          immediately through the Grievance module.
        </p>
        <h2 className="text-lg font-bold mt-6">3. Authorised Decisions Only</h2>
        <p>
          The platform never makes autonomous medical eligibility or allocation
          decisions. All clinical and allocation decisions are made by
          authorised medical professionals and allocation officers. The
          allocation engine produces decision-support output only.
        </p>
        <h2 className="text-lg font-bold mt-6">4. Accuracy of Information</h2>
        <p>
          Users are responsible for providing accurate information. Submitting
          false medical or identity information may result in account
          suspension and legal action.
        </p>
        <h2 className="text-lg font-bold mt-6">5. Academic Prototype</h2>
        <p>
          LifeLink is an academic MCA major-project prototype. It is not a
          government-authorised transplant allocation network. Real
          transplantation requires actual institutional authorisation,
          statutory compliance, and certified medical processes.
        </p>
      </div>
    </div>
  );
}
