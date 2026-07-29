import FileUpload from "../FileUpload";

export default function DocumentsStep({ form, errors, onFileChange }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[28px] font-medium tracking-tight">Signature</h2>
        <p className="mt-2 text-[15px] text-[var(--color-muted)]">
          Upload a photo or scan of your signature to complete verification.
        </p>
      </div>

      <FileUpload
        label="Your signature"
        file={form.signatureFile}
        onChange={(f) => onFileChange("signatureFile", f)}
        error={errors.signatureFile}
        hint="JPEG, PNG, WebP, or PDF — max 5 MB"
      />
    </div>
  );
}
