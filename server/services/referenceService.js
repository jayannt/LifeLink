// Generates human-readable, unique-ish reference numbers for various records.
// Format: <PREFIX>-<YYYYMMDD>-<random6>.  Good enough for an academic prototype;
// a real system would use a monotonic sequence service.

const fmt = (d) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate(),
  ).padStart(2, "0")}`;

const rand = (n = 6) =>
  Math.random().toString(36).slice(2, 2 + n).toUpperCase();

export const genRef = (prefix) => `${prefix}-${fmt(new Date())}-${rand(6)}`;

export const donorAppRef = () => genRef("DA");
export const deceasedCaseRef = () => genRef("DDC");
export const livingCaseRef = () => genRef("LDC");
export const waitingListRef = () => genRef("WL");
export const organOfferRef = () => genRef("OFF");
export const transplantCaseRef = () => genRef("TC");
export const consentRef = () => genRef("CON");
export const documentRef = () => genRef("DOC");
export const assessmentRef = () => genRef("MA");
export const reportRef = () => genRef("MR");
export const grievanceRef = () => genRef("GRV");
export const verificationRef = () => genRef("VER");
export const followUpRef = () => genRef("FU");
