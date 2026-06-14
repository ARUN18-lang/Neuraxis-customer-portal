import { fieldClass, labelClass, errorClass } from "../../lib/styles";

export default function AddressStep({ form, errors, onChange }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[28px] font-medium tracking-tight">Address</h2>
        <p className="mt-2 text-[15px] text-[var(--color-muted)]">
          Your current residential address for verification and correspondence.
        </p>
      </div>

      <div>
        <label htmlFor="addressLine" className={labelClass}>
          Street address
        </label>
        <textarea
          id="addressLine"
          name="addressLine"
          value={form.addressLine}
          onChange={onChange}
          placeholder="House no., street, locality"
          rows={3}
          className={`${fieldClass} min-h-24 resize-y`}
          autoComplete="street-address"
        />
        {errors.addressLine && <p className={errorClass}>{errors.addressLine}</p>}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="city" className={labelClass}>
            City
          </label>
          <input
            id="city"
            name="city"
            value={form.city}
            onChange={onChange}
            placeholder="City"
            className={fieldClass}
            autoComplete="address-level2"
          />
          {errors.city && <p className={errorClass}>{errors.city}</p>}
        </div>
        <div>
          <label htmlFor="state" className={labelClass}>
            State
          </label>
          <input
            id="state"
            name="state"
            value={form.state}
            onChange={onChange}
            placeholder="State"
            className={fieldClass}
            autoComplete="address-level1"
          />
          {errors.state && <p className={errorClass}>{errors.state}</p>}
        </div>
        <div>
          <label htmlFor="pincode" className={labelClass}>
            Pincode
          </label>
          <input
            id="pincode"
            name="pincode"
            value={form.pincode}
            onChange={onChange}
            placeholder="600001"
            className={fieldClass}
            inputMode="numeric"
            autoComplete="postal-code"
          />
          {errors.pincode && <p className={errorClass}>{errors.pincode}</p>}
        </div>
      </div>
    </div>
  );
}
