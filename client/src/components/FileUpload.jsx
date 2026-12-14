import { useState } from "react";
import api from "../lib/api";
import { DOCUMENT_CATEGORIES } from "../lib/constants";

// FileUpload — uploads a file to /api/documents/upload and reports the created
// Document record back to the parent via onUploaded.
export default function FileUpload({
  category = "medical_report",
  title: initialTitle = "",
  donorApplication,
  recipientProfile,
  transplantCase,
  consentRecord,
  hospitalRegistration,
  hospital,
  onUploaded,
}) {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState(initialTitle);
  const [category2, setCategory2] = useState(category);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!file || !title) {
      setError("Please choose a file and give it a title.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", category2);
      fd.append("title", title);
      if (donorApplication) fd.append("donorApplication", donorApplication);
      if (recipientProfile) fd.append("recipientProfile", recipientProfile);
      if (transplantCase) fd.append("transplantCase", transplantCase);
      if (consentRecord) fd.append("consentRecord", consentRecord);
      if (hospitalRegistration) fd.append("hospitalRegistration", hospitalRegistration);
      if (hospital) fd.append("hospital", hospital);
      const { data } = await api.post("/documents/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onUploaded?.(data);
      setFile(null);
      setTitle("");
      e.target.reset?.();
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="card p-5 space-y-3">
      <div className="grid md:grid-cols-2 gap-3">
        <div>
          <label className="label">Document title *</label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Blood test report"
            required
          />
        </div>
        <div>
          <label className="label">Category</label>
          <select
            className="input"
            value={category2}
            onChange={(e) => setCategory2(e.target.value)}
          >
            {DOCUMENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label">File (PDF / JPEG / PNG / WEBP, max 5 MB) *</label>
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="input"
          required
        />
      </div>
      {error && (
        <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-4 py-2">
          {error}
        </p>
      )}
      <button disabled={loading} className="btn-primary disabled:opacity-60">
        {loading ? "Uploading..." : "Upload Document"}
      </button>
    </form>
  );
}
