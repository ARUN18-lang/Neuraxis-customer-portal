import { fieldClass, labelClass, errorClass } from "../../lib/styles";

const CONSENT_TEXT = `I consent to Neuraxis Technologies collecting and storing my personal information and identity documents for client verification, engagement records, and payment recovery purposes. I understand my data will be stored securely and retained only as long as necessary for these purposes, after which it will be deleted. I confirm the information provided is accurate and belongs to me.`;

export default function ConsentStep({
  form,
  errors,
  onChange,
}) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[28px] font-medium tracking-tight">Review & consent</h2>
        <p className="mt-2 text-[15px] text-[var(--color-muted)]">
          Confirm your engagement details and accept the data collection terms.
        </p>
      </div>

      <div>
        <label htmlFor="projectName" className={labelClass}>
          Project / engagement name
        </label>
        <input
          id="projectName"
          name="projectName"
          value={form.projectName}
          onChange={onChange}
          placeholder="e.g. Mobile app development — Phase 1"
          className={fieldClass}
        />
        {errors.projectName && <p className={errorClass}>{errors.projectName}</p>}
      </div>

      <div>
        <label htmlFor="quotedAmount" className={labelClass}>
          Quoted amount (₹) <span className="text-[var(--color-muted)]/60">(optional)</span>
        </label>
        <input
          id="quotedAmount"
          name="quotedAmount"
          type="number"
          min="0"
          step="1"
          value={form.quotedAmount}
          onChange={onChange}
          placeholder="50000"
          className={fieldClass}
        />
      </div>

      <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-bg)] p-4">
        <p className="text-[13px] leading-relaxed text-[var(--color-muted)]">
          {CONSENT_TEXT}
        </p>
        <label className="mt-4 flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="consent"
            checked={form.consent}
            onChange={onChange}
            className="mt-1 h-4 w-4 accent-[var(--color-accent)]"
          />
          <span className="text-[14px] font-medium">
            I have read and agree to the above terms
          </span>
        </label>
        {errors.consent && <p className={`${errorClass} mt-2`}>{errors.consent}</p>}
      </div>
    </div>
  );
}
