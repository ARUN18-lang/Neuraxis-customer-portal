import { useCallback, useEffect, useRef, useState } from "react";
import { Search, ExternalLink, RefreshCw, Loader2, Download, FileText, Upload, Trash2 } from "lucide-react";
import { supabase, ADMIN_LIST_COLUMNS, ADMIN_LIST_LIMIT } from "../../lib/supabase";
import { getSignedDocUrl, updatePaymentStatus, uploadQuotation, deleteClientSubmission } from "../../lib/submitKyc";
import { QUOTATION_MIME_TYPES, validateQuotationFile } from "../../lib/validation";
import { fieldClass, btnSecondary } from "../../lib/styles";

const STATUS_OPTIONS = ["active", "pending", "completed"];

const STATUS_LABELS = {
  active: "Active",
  pending: "Due",
  completed: "Completed",
};

const statusColors = {
  active: "bg-emerald-100 text-emerald-800",
  pending: "bg-amber-100 text-amber-800",
  completed: "bg-slate-100 text-slate-700",
};

const DOC_LABELS = {
  pan: "PAN",
  aadhar: "Aadhaar",
  signature: "Signature",
  quotation: "Quotation",
};

function formatDate(iso) {
  return new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatAadhar(value) {
  if (!value) return "—";
  const digits = String(value).replace(/\D/g, "");
  if (digits.length === 12) {
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  }
  return value;
}

function isImagePath(path) {
  return /\.(jpe?g|png|webp)$/i.test(path);
}

function fileNameFromPath(path) {
  return path?.split("/").pop() || "document";
}

function SignatureThumbnail({ path, onClickStop }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    getSignedDocUrl(path)
      .then((signed) => {
        if (!cancelled) setUrl(signed);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  if (!path) {
    return <span className="text-[12px] text-[var(--color-muted)]">—</span>;
  }

  if (failed) {
    return <FileText className="h-5 w-5 text-[var(--color-muted)]" />;
  }

  if (!url) {
    return <Loader2 className="h-4 w-4 animate-spin text-[var(--color-muted)]" />;
  }

  if (isImagePath(path)) {
    return (
      <img
        src={url}
        alt="Client signature"
        className="h-10 w-[72px] rounded border border-[var(--color-line)] bg-white object-contain"
        onClick={onClickStop}
      />
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClickStop}
      className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-accent)] hover:underline"
      title="View signature PDF"
    >
      <FileText className="h-4 w-4" />
      PDF
    </a>
  );
}

function DocActions({ path, label, clientName }) {
  const [viewUrl, setViewUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    setLoading(true);
    getSignedDocUrl(path)
      .then((signed) => {
        if (!cancelled) setViewUrl(signed);
      })
      .catch(() => {
        if (!cancelled) setViewUrl(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const filename = fileNameFromPath(path);
      const safeName = clientName.replace(/[^\w\s-]/g, "").trim() || "client";
      const url = await getSignedDocUrl(path, `${safeName}-${label}-${filename}`);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } finally {
      setDownloading(false);
    }
  };

  if (!path) return null;

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-[13px] text-[var(--color-muted)]">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Loading {label}…
      </div>
    );
  }

  if (!viewUrl) {
    return (
      <p className="text-[13px] text-[var(--color-muted)]">
        {label} unavailable
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2">
      <span className="text-[13px] font-medium">{label}</span>
      <a
        href={viewUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-[13px] font-medium text-[var(--color-accent)] hover:underline"
      >
        View <ExternalLink className="h-3.5 w-3.5" />
      </a>
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading}
        className="flex items-center gap-1 text-[13px] font-medium text-[var(--color-accent)] hover:underline disabled:opacity-50"
      >
        {downloading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Download className="h-3.5 w-3.5" />
        )}
        Download
      </button>
    </div>
  );
}

export default function AdminDashboard({ onSignOut }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [signaturePreviewUrl, setSignaturePreviewUrl] = useState(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [quotationFile, setQuotationFile] = useState(null);
  const [quotationError, setQuotationError] = useState("");
  const [quotationUploading, setQuotationUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const quotationInputRef = useRef(null);

  const loadRows = useCallback(async (silent = false) => {
    if (!supabase) return;
    if (!silent) setLoading(true);
    let query = supabase
      .from("client_kyc_submissions")
      .select(ADMIN_LIST_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(ADMIN_LIST_LIMIT);

    if (statusFilter !== "all") {
      query = query.eq("payment_status", statusFilter);
    }

    const { data, error } = await query;
    if (!error) setRows(data ?? []);
    if (!silent) setLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const filtered = rows.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.full_name?.toLowerCase().includes(q) ||
      r.phone?.includes(q) ||
      r.project_name?.toLowerCase().includes(q)
    );
  });

  const openDetail = async (row) => {
    setSelected(row);
    setNotes("");
    setSignaturePreviewUrl(null);
    setQuotationFile(null);
    setQuotationError("");
    setDeleteError("");
    setDetailLoading(true);

    try {
      const { data: full, error } = await supabase
        .from("client_kyc_submissions")
        .select("*")
        .eq("id", row.id)
        .single();

      if (error || !full) throw error;
      setSelected(full);
      setNotes(full.notes || "");

      if (full.signature_image_path) {
        try {
          const url = await getSignedDocUrl(full.signature_image_path);
          setSignaturePreviewUrl(url);
        } catch {
          setSignaturePreviewUrl(null);
        }
      }
    } catch {
      setSignaturePreviewUrl(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const saveStatus = async (paymentStatus) => {
    if (!selected) return;
    setSaving(true);
    try {
      await updatePaymentStatus(selected.id, paymentStatus, notes);
      setSelected((s) => ({ ...s, payment_status: paymentStatus, notes }));
      setRows((prev) =>
        prev.map((r) =>
          r.id === selected.id ? { ...r, payment_status: paymentStatus } : r
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuotationUpload = async () => {
    if (!selected) return;
    const errors = validateQuotationFile(quotationFile);
    if (Object.keys(errors).length) {
      setQuotationError(errors.quotationFile);
      return;
    }

    setQuotationUploading(true);
    setQuotationError("");
    try {
      const result = await uploadQuotation(selected.id, quotationFile);
      setSelected((s) => ({ ...s, quotation_file_path: result.path }));
      setRows((prev) =>
        prev.map((r) =>
          r.id === selected.id ? { ...r } : r
        )
      );
      setQuotationFile(null);
      if (quotationInputRef.current) quotationInputRef.current.value = "";
    } catch (err) {
      setQuotationError(err.message || "Upload failed");
    } finally {
      setQuotationUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;

    const confirmed = window.confirm(
      `Delete ${selected.full_name}'s profile and all uploaded documents? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeleting(true);
    setDeleteError("");
    try {
      await deleteClientSubmission(selected.id);
      setRows((prev) => prev.filter((r) => r.id !== selected.id));
      setSelected(null);
    } catch (err) {
      setDeleteError(err.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const docPaths = selected
    ? {
        pan: selected.pan_image_path,
        aadhar: selected.aadhar_image_path,
        signature: selected.signature_image_path,
        quotation: selected.quotation_file_path,
      }
    : {};

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium tracking-tight">KYC submissions</h1>
          <p className="mt-1 text-[15px] text-[var(--color-muted)]">
            {filtered.length} record{filtered.length !== 1 ? "s" : ""}
            {rows.length >= ADMIN_LIST_LIMIT ? ` (latest ${ADMIN_LIST_LIMIT})` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => loadRows()}
            className={`${btnSecondary} flex items-center gap-2 px-4 py-2.5 text-[13px]`}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className={`${btnSecondary} px-4 py-2.5 text-[13px]`}
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
          <input
            type="search"
            placeholder="Search name, phone, project…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${fieldClass} pl-10`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={`${fieldClass} sm:w-44`}
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-[var(--radius-xl2)] border border-[var(--color-line)] bg-[var(--color-surface)]">
        <div className="form-scroll overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-[var(--color-line)] bg-[var(--color-bg)] text-[12px] uppercase tracking-[0.08em] text-[var(--color-muted)]">
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 font-semibold">Project</th>
                <th className="px-4 py-3 font-semibold">Signature</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-muted)]">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-muted)]">
                    No submissions found.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => openDetail(row)}
                    className="cursor-pointer border-b border-[var(--color-line)] transition-colors last:border-0 hover:bg-[var(--color-bg)]"
                  >
                    <td className="px-4 py-3.5 font-medium">{row.full_name}</td>
                    <td className="px-4 py-3.5 text-[var(--color-muted)]">{row.phone}</td>
                    <td className="max-w-[180px] truncate px-4 py-3.5">{row.project_name}</td>
                    <td className="px-4 py-3.5">
                      <SignatureThumbnail
                        path={row.signature_image_path}
                        onClickStop={(e) => e.stopPropagation()}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${statusColors[row.payment_status] ?? "bg-slate-100 text-slate-700"}`}
                      >
                        {STATUS_LABELS[row.payment_status] ?? row.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[var(--color-muted)]">
                      {formatDate(row.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          onClick={() => setSelected(null)}
        >
          <div
            className="form-scroll max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[var(--radius-xl2)] bg-[var(--color-surface)] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {detailLoading ? (
              <div className="flex flex-col items-center py-12 text-[var(--color-muted)]">
                <Loader2 className="h-6 w-6 animate-spin" />
                <p className="mt-3 text-[14px]">Loading details…</p>
              </div>
            ) : (
              <>
                <h2 className="text-[22px] font-medium">{selected.full_name}</h2>
                <p className="mt-1 text-[14px] text-[var(--color-muted)]">
                  {selected.phone} · {selected.email || "No email"}
                </p>

                <dl className="mt-6 space-y-3 text-[14px]">
                  <div>
                    <dt className="text-[12px] uppercase tracking-wide text-[var(--color-muted)]">Address</dt>
                    <dd>
                      {selected.address_line}, {selected.city}, {selected.state} — {selected.pincode}
                    </dd>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <dt className="text-[12px] uppercase tracking-wide text-[var(--color-muted)]">PAN</dt>
                      <dd className="font-mono">{selected.pan_number || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[12px] uppercase tracking-wide text-[var(--color-muted)]">Aadhaar</dt>
                      <dd className="font-mono">
                        {formatAadhar(selected.aadhar_number || selected.aadhar_last4)}
                      </dd>
                    </div>
                  </div>
                  <div>
                    <dt className="text-[12px] uppercase tracking-wide text-[var(--color-muted)]">Project</dt>
                    <dd>{selected.project_name}</dd>
                  </div>
                  {selected.quoted_amount != null && (
                    <div>
                      <dt className="text-[12px] uppercase tracking-wide text-[var(--color-muted)]">Quoted amount</dt>
                      <dd>₹{Number(selected.quoted_amount).toLocaleString("en-IN")}</dd>
                    </div>
                  )}
                </dl>

                {selected.signature_image_path && (
                  <div className="mt-6">
                    <p className="mb-2 text-[12px] uppercase tracking-wide text-[var(--color-muted)]">
                      Signature
                    </p>
                    {signaturePreviewUrl && isImagePath(selected.signature_image_path) ? (
                      <img
                        src={signaturePreviewUrl}
                        alt="Client signature"
                        className="max-h-32 rounded-lg border border-[var(--color-line)] bg-white object-contain"
                      />
                    ) : signaturePreviewUrl ? (
                      <a
                        href={signaturePreviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-accent)] hover:underline"
                      >
                        <FileText className="h-4 w-4" />
                        View signature PDF
                      </a>
                    ) : (
                      <p className="text-[13px] text-[var(--color-muted)]">Signature unavailable</p>
                    )}
                  </div>
                )}

                <div className="mt-6 space-y-2">
                  <p className="text-[12px] uppercase tracking-wide text-[var(--color-muted)]">
                    Client documents
                  </p>
                  {Object.entries(docPaths).map(([key, path]) =>
                    path ? (
                      <DocActions
                        key={key}
                        path={path}
                        label={DOC_LABELS[key]}
                        clientName={selected.full_name}
                      />
                    ) : null
                  )}
                  {!docPaths.pan &&
                    !docPaths.aadhar &&
                    !docPaths.signature &&
                    !docPaths.quotation && (
                      <p className="text-[13px] text-[var(--color-muted)]">No documents uploaded.</p>
                    )}
                </div>

                <div className="mt-6 rounded-xl border border-[var(--color-line)] bg-[var(--color-bg)] p-4">
                  <p className="text-[12px] uppercase tracking-wide text-[var(--color-muted)]">
                    Quotation document
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--color-muted)]">
                    Upload a quotation for this client (PDF, DOCX, or plain text — max 5 MB).
                  </p>
                  {selected.quotation_file_path && (
                    <p className="mt-2 text-[13px] font-medium text-[var(--color-ink)]">
                      Current: {fileNameFromPath(selected.quotation_file_path)}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <input
                      ref={quotationInputRef}
                      type="file"
                      accept={QUOTATION_MIME_TYPES.join(",")}
                      className="hidden"
                      onChange={(e) => {
                        setQuotationFile(e.target.files?.[0] ?? null);
                        setQuotationError("");
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => quotationInputRef.current?.click()}
                      className={`${btnSecondary} flex items-center gap-2 px-3 py-2 text-[13px]`}
                    >
                      <Upload className="h-4 w-4" />
                      {quotationFile ? quotationFile.name : "Choose file"}
                    </button>
                    <button
                      type="button"
                      disabled={!quotationFile || quotationUploading}
                      onClick={handleQuotationUpload}
                      className="rounded-full bg-[var(--color-accent)] px-4 py-2 text-[13px] font-semibold text-white transition-opacity disabled:opacity-50"
                    >
                      {quotationUploading ? "Uploading…" : "Upload quotation"}
                    </button>
                  </div>
                  {quotationError && (
                    <p className="mt-2 text-[12px] text-[var(--color-accent)]">{quotationError}</p>
                  )}
                </div>

                <div className="mt-6">
                  <label className="mb-2 block text-[13px] font-medium text-[var(--color-muted)]">
                    Internal notes
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className={`${fieldClass} min-h-20 resize-y`}
                  />
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={saving}
                      onClick={() => saveStatus(s)}
                      className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-opacity ${
                        selected.payment_status === s
                          ? "bg-[var(--color-accent)] text-white"
                          : "border border-[var(--color-line)] hover:border-[var(--color-accent)]"
                      }`}
                    >
                      {STATUS_LABELS[s]}
                    </button>
                  ))}
                </div>

                <div className="mt-6 rounded-xl border border-red-200 bg-red-50/50 p-4">
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-red-800">
                    Danger zone
                  </p>
                  <p className="mt-1 text-[13px] text-red-900/80">
                    Permanently remove this client profile and all associated documents.
                  </p>
                  <button
                    type="button"
                    disabled={deleting || saving || quotationUploading}
                    onClick={handleDelete}
                    className="mt-3 flex items-center gap-2 rounded-full border border-red-300 bg-white px-4 py-2 text-[13px] font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50"
                  >
                    {deleting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    {deleting ? "Deleting…" : "Delete client profile"}
                  </button>
                  {deleteError && (
                    <p className="mt-2 text-[12px] text-red-700">{deleteError}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className={`${btnSecondary} mt-6 w-full py-2.5 text-[13px]`}
                >
                  Close
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
