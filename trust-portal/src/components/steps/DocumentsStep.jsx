import { fieldClass, labelClass, errorClass } from "../../lib/styles";
import FileUpload from "../FileUpload";

export default function DocumentsStep({ form, errors, onChange, onFileChange, onAadharChange }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[28px] font-medium tracking-tight">Identity documents</h2>
        <p className="mt-2 text-[15px] text-[var(--color-muted)]">
          Provide <strong className="font-medium text-[var(--color-ink)]">either PAN or Aadhaar</strong> — both are optional, but at least one is required.
        </p>
      </div>

      {errors.documents && (
        <p className="rounded-xl border border-[var(--color-accent)]/30 bg-[var(--color-accent-soft)]/40 px-4 py-3 text-[13px] text-[var(--color-accent)]">
          {errors.documents}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="panNumber" className={labelClass}>
            PAN number <span className="text-[var(--color-muted)]/60">(optional)</span>
          </label>
          <input
            id="panNumber"
            name="panNumber"
            value={form.panNumber}
            onChange={onChange}
            placeholder="ABCDE1234F"
            className={`${fieldClass} uppercase`}
            autoComplete="off"
          />
          {errors.panNumber && <p className={errorClass}>{errors.panNumber}</p>}
        </div>
        <div>
          <label htmlFor="aadharNumber" className={labelClass}>
            Aadhaar number <span className="text-[var(--color-muted)]/60">(optional, 12 digits)</span>
          </label>
          <input
            id="aadharNumber"
            name="aadharNumber"
            value={form.aadharNumber}
            onChange={onAadharChange}
            placeholder="2345 6789 0123"
            maxLength={14}
            inputMode="numeric"
            className={fieldClass}
            autoComplete="off"
          />
          {errors.aadharNumber && <p className={errorClass}>{errors.aadharNumber}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FileUpload
          label="PAN card image (optional)"
          file={form.panFile}
          onChange={(f) => onFileChange("panFile", f)}
          error={errors.panFile}
        />
        <FileUpload
          label="Aadhaar card image (optional)"
          file={form.aadharFile}
          onChange={(f) => onFileChange("aadharFile", f)}
          error={errors.aadharFile}
        />
      </div>

      <FileUpload
        label="Your signature"
        file={form.signatureFile}
        onChange={(f) => onFileChange("signatureFile", f)}
        error={errors.signatureFile}
        hint="Upload a photo or scan of your signature (JPEG, PNG, WebP, or PDF — max 5 MB)"
      />
    </div>
  );
}
