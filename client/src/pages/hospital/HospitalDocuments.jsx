import { useEffect, useState, useCallback } from "react";
import api from "../../lib/api";
import DashboardLayout from "../../components/DashboardLayout";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import DataTable from "../../components/DataTable";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import FileUpload from "../../components/FileUpload";
import Pagination from "../../components/Pagination";
import { Loading, ErrorBox } from "../../components/Loading";
import { prettify } from "../../lib/constants";

// HospitalDocuments — hospital-wide document management. The FileUpload
// component at the top uploads documents via /api/documents/upload. The
// DataTable below lists all documents; verification officers can mark a
// document verified, request resubmission, or reject it (with a reason) via
// PUT /api/documents/:id/verify. Downloads stream the file through an
// authenticated axios request and present it via an object URL.
const VERIFY_OPTIONS = [
  "verified",
  "rejected",
  "resubmission_required",
  "expired",
];

export default function HospitalDocuments() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);

  // Verify modal state
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [verifyForm, setVerifyForm] = useState({ status: "verified", reason: "" });
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");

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

  const openVerify = (doc) => {
    setVerifyTarget(doc);
    setVerifyForm({ status: "verified", reason: "" });
    setVerifyError("");
  };

  const submitVerify = async () => {
    if (!verifyTarget) return;
    setVerifying(true);
    setVerifyError("");
    try {
      const payload = { status: verifyForm.status };
      if (verifyForm.reason) payload.reason = verifyForm.reason;
      await api.put(`/documents/${verifyTarget._id}/verify`, payload);
      setToast("Document verification updated.");
      setTimeout(() => setToast(""), 4000);
      setVerifyTarget(null);
      load(page);
    } catch (err) {
      setVerifyError(err.response?.data?.message || "Failed to verify");
    } finally {
      setVerifying(false);
    }
  };

  const handleDownload = async (doc) => {
    setDownloadingId(doc._id);
    try {
      const res = await api.get(`/documents/${doc._id}/download`, {
        responseType: "blob",
      });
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

  const uploaderName = (d) =>
    d.uploadedBy?.name ||
    d.uploadedBy?.fullName ||
    (typeof d.uploadedBy === "string" ? d.uploadedBy : "—");

  return (
    <DashboardLayout
      title="Document Management"
      subtitle="Upload, verify and download documents supporting donor, recipient and transplant workflows."
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Documents"
          value={pagination?.total ?? 0}
          emoji="📄"
          accent="teal"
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
        <FileUpload category="medical_report" onUploaded={handleUploaded} />
      </div>

      {/* Documents list */}
      <div>
        <h2 className="text-base font-bold text-slate-900 mb-3">
          Documents
        </h2>
        {loading ? (
          <Loading label="Loading documents..." />
        ) : documents.length === 0 ? (
          <EmptyState
            emoji="📄"
            title="No documents yet"
            subtitle="Use the form above to upload your first document."
          />
        ) : (
          <>
            <DataTable
              columns={[
                { key: "title", label: "Title" },
                { key: "category", label: "Category" },
                { key: "uploadedBy", label: "Uploaded By" },
                { key: "status", label: "Status" },
                { key: "uploadedAt", label: "Uploaded" },
                { key: "actions", label: "Actions" },
              ]}
              rows={documents}
              renderRow={(doc) => (
                <tr key={doc._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {doc.title}
                    {doc.documentId && (
                      <span className="block text-[11px] text-slate-400 font-mono">
                        ID: {doc.documentId}
                      </span>
                    )}
                    {doc.rejectionReason && (
                      <span className="block text-xs text-rose-600 mt-0.5">
                        {doc.rejectionReason}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {prettify(doc.category)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {uploaderName(doc)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={doc.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-500 text-xs">
                    {fmtDate(doc.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => handleDownload(doc)}
                        disabled={downloadingId === doc._id}
                        className="text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 px-2.5 py-1.5 rounded-lg disabled:opacity-60"
                      >
                        {downloadingId === doc._id ? "..." : "⬇ Download"}
                      </button>
                      <button
                        onClick={() => openVerify(doc)}
                        className="text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg"
                      >
                        Verify
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            />
            <Pagination pagination={pagination} onChange={setPage} />
          </>
        )}
      </div>

      {/* Verify modal */}
      <Modal
        open={!!verifyTarget}
        onClose={() => setVerifyTarget(null)}
        title={`Verify: ${verifyTarget?.title || ""}`}
        footer={
          <>
            <button
              className="btn-secondary"
              onClick={() => setVerifyTarget(null)}
              disabled={verifying}
            >
              Cancel
            </button>
            <button
              className="btn-primary disabled:opacity-60"
              onClick={submitVerify}
              disabled={verifying}
            >
              {verifying ? "Saving..." : "Save Verification"}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          {verifyError && (
            <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">
              {verifyError}
            </p>
          )}
          <div>
            <label className="label">Verification decision</label>
            <select
              className="input"
              value={verifyForm.status}
              onChange={(e) =>
                setVerifyForm((s) => ({ ...s, status: e.target.value }))
              }
            >
              {VERIFY_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {prettify(v)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Reason / notes</label>
            <textarea
              className="input"
              rows={3}
              value={verifyForm.reason}
              onChange={(e) =>
                setVerifyForm((s) => ({ ...s, reason: e.target.value }))
              }
              placeholder="Required for resubmission / rejection"
            />
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
