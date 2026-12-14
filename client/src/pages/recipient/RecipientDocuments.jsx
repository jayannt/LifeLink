import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import EmptyState from "../../components/EmptyState";
import FileUpload from "../../components/FileUpload";
import Pagination from "../../components/Pagination";
import { Loading, ErrorBox } from "../../components/Loading";
import { prettify } from "../../lib/constants";

// RecipientDocuments — upload documents (via the shared FileUpload component)
// and browse / download previously uploaded documents. The FileUpload widget
// is wired to the recipient's profile id so the backend can attach each
// document to the correct recipient record.
export default function RecipientDocuments() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [downloadingId, setDownloadingId] = useState(null);
  const [toast, setToast] = useState("");
  const [profileId, setProfileId] = useState(null);

  // We need the recipient profile id to attach uploads to. Load it once on
  // mount (a missing profile is handled gracefully — uploads just won't be
  // linked to a recipient record).
  useEffect(() => {
    let cancelled = false;
    const loadProfile = async () => {
      try {
        const { data } = await api.get("/recipients/profile");
        if (!cancelled) setProfileId(data._id || null);
      } catch {
        // 404 / other errors → leave profileId null. Uploads still work.
      }
    };
    loadProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async (p) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/documents", {
        params: { page: p, limit: 10 },
      });
      setDocuments(data?.data || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load]);

  const handleUploaded = (doc) => {
    setToast(`Uploaded "${doc.title}" successfully.`);
    setTimeout(() => setToast(""), 4000);
    setPage(1);
    load(1);
  };

  const handleDownload = async (doc) => {
    setDownloadingId(doc._id);
    try {
      const res = await api.get(`/documents/${doc._id}/download`, {
        responseType: "blob",
      });
      // Derive a filename — prefer the stored originalFilename.
      const filename =
        doc.originalFilename || `${doc.title || "document"}.bin`;
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || "Download failed");
    } finally {
      setDownloadingId(null);
    }
  };

  const fmtDate = (s) =>
    s
      ? new Date(s).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "—";

  const fmtSize = (b) => {
    if (!b) return "—";
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <DashboardLayout
      title="My Documents"
      subtitle="Upload medical reports, identity proof and other documents required for your transplant evaluation."
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Documents"
          value={pagination?.total ?? 0}
          emoji="📄"
          accent="sky"
        />
        <StatCard
          label="Verified"
          value={documents.filter((d) => d.status === "verified").length}
          emoji="✅"
          accent="teal"
        />
        <StatCard
          label="Pending Review"
          value={documents.filter((d) =>
            ["uploaded", "pending_review"].includes(d.status),
          ).length}
          emoji="⏳"
          accent="amber"
        />
        <StatCard
          label="Resubmission Required"
          value={documents.filter((d) =>
            ["resubmission_required", "rejected"].includes(d.status),
          ).length}
          emoji="⚠️"
          accent="rose"
        />
      </div>

      {toast && (
        <div className="card p-3 mb-4 bg-emerald-50 border-emerald-100 text-sm text-emerald-700">
          ✅ {toast}
        </div>
      )}
      {error && (
        <div className="card p-3 mb-4 bg-rose-50 border-rose-100 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Upload widget */}
      <div className="mb-6">
        <h2 className="text-base font-bold text-slate-900 mb-2">
          Upload a Document
        </h2>
        {!profileId && (
          <p className="text-xs text-amber-700 bg-amber-50 rounded-xl px-3 py-2 mb-2">
            Your patient profile is not set up yet — uploads will still work,
            but we recommend completing your profile first so documents are
            linked correctly.
          </p>
        )}
        <FileUpload
          category="medical_report"
          recipientProfile={profileId}
          onUploaded={handleUploaded}
        />
      </div>

      {/* Documents list */}
      <div>
        <h2 className="text-base font-bold text-slate-900 mb-3">
          Uploaded Documents
        </h2>
        {loading ? (
          <Loading label="Loading documents..." />
        ) : documents.length === 0 ? (
          <EmptyState
            emoji="📄"
            title="No documents uploaded yet"
            subtitle="Use the form above to upload your first document. Medical reports and identity proof are usually required first."
            action={
              <Link to="/recipient/profile" className="btn-secondary">
                ← Complete Patient Profile
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc._id}
                className="card p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-100 to-teal-100 flex items-center justify-center text-xl">
                    📄
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{doc.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="font-medium">
                        {prettify(doc.category)}
                      </span>{" "}
                      · {fmtSize(doc.sizeBytes)} · {fmtDate(doc.createdAt)}
                    </p>
                    {doc.documentId && (
                      <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                        ID: {doc.documentId}
                      </p>
                    )}
                    {doc.rejectionReason && (
                      <p className="text-xs text-rose-600 mt-1">
                        Reason: {doc.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={doc.status} />
                  <button
                    onClick={() => handleDownload(doc)}
                    disabled={downloadingId === doc._id}
                    className="px-3 py-1.5 rounded-lg text-sm font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 disabled:opacity-60"
                  >
                    {downloadingId === doc._id
                      ? "Preparing..."
                      : "⬇ Download"}
                  </button>
                </div>
              </div>
            ))}
            <Pagination pagination={pagination} onChange={setPage} />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
