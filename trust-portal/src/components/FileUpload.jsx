import { useRef } from "react";
import { Upload, X, FileText } from "lucide-react";

const DEFAULT_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
const DEFAULT_HINT = "JPEG, PNG, WebP, or PDF — max 5 MB";

export default function FileUpload({
  label,
  file,
  onChange,
  error,
  accept = DEFAULT_ACCEPT,
  hint = DEFAULT_HINT,
}) {
  const inputRef = useRef(null);

  const onDrop = (e) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) onChange(dropped);
  };

  return (
    <div>
      <span className="mb-2 block text-[13px] font-medium text-[var(--color-muted)]">
        {label}
      </span>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        className={`relative flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 transition-colors ${
          error
            ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]/30"
            : file
              ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]/20"
              : "border-[var(--color-line)] bg-[var(--color-bg)] hover:border-[var(--color-accent)]/50"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
        {file ? (
          <>
            <FileText className="mb-2 h-8 w-8 text-[var(--color-accent)]" />
            <p className="max-w-full truncate text-[14px] font-medium">{file.name}</p>
            <p className="mt-1 text-[12px] text-[var(--color-muted)]">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
              }}
              className="absolute right-3 top-3 rounded-full p-1 text-[var(--color-muted)] transition-colors hover:bg-[var(--color-line)] hover:text-[var(--color-ink)]"
              aria-label="Remove file"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        ) : (
          <>
            <Upload className="mb-2 h-8 w-8 text-[var(--color-muted)]" />
            <p className="text-[14px] font-medium">Drop file or click to upload</p>
            <p className="mt-1 text-[12px] text-[var(--color-muted)]">
              {hint}
            </p>
          </>
        )}
      </div>
      {error && (
        <p className="mt-1.5 text-[12px] text-[var(--color-accent)]">{error}</p>
      )}
    </div>
  );
}
