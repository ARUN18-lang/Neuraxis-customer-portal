import { fieldClass, labelClass, errorClass } from "../../lib/styles";

export default function PersonalStep({ form, errors, onChange }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[28px] font-medium tracking-tight">Personal details</h2>
        <p className="mt-2 text-[15px] text-[var(--color-muted)]">
          Enter your name and contact information as they appear on your ID.
        </p>
      </div>

      <div>
        <label htmlFor="fullName" className={labelClass}>
          Full name
        </label>
        <input
          id="fullName"
          name="fullName"
          value={form.fullName}
          onChange={onChange}
          placeholder="As on PAN / Aadhaar"
          className={fieldClass}
          autoComplete="name"
        />
        {errors.fullName && <p className={errorClass}>{errors.fullName}</p>}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="phone" className={labelClass}>
            Phone number
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={onChange}
            placeholder="9876543210"
            maxLength={10}
            inputMode="numeric"
            pattern="[6-9][0-9]{9}"
            className={fieldClass}
            autoComplete="tel"
          />
          {errors.phone && <p className={errorClass}>{errors.phone}</p>}
        </div>
        <div>
          <label htmlFor="email" className={labelClass}>
            Email <span className="text-[var(--color-muted)]/60">(optional)</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={onChange}
            placeholder="you@email.com"
            className={fieldClass}
            autoComplete="email"
          />
          {errors.email && <p className={errorClass}>{errors.email}</p>}
        </div>
      </div>
    </div>
  );
}
