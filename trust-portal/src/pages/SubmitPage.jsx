import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Header from "../components/Header";
import StepProgress from "../components/StepProgress";
import PersonalStep from "../components/steps/PersonalStep";
import AddressStep from "../components/steps/AddressStep";
import DocumentsStep from "../components/steps/DocumentsStep";
import ConsentStep from "../components/steps/ConsentStep";
import { btnPrimary, btnSecondary } from "../lib/styles";
import {
  EMPTY_FORM,
  normalizeAadhar,
  validatePersonal,
  validateAddress,
  validateDocuments,
  validateConsent,
} from "../lib/validation";
import { submitEnabled, submitKyc } from "../lib/submitKyc";

export default function SubmitPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const [submitError, setSubmitError] = useState("");

  const resetForm = () => {
    setStep(0);
    setForm(EMPTY_FORM);
    setErrors({});
    setStatus("idle");
    setSubmitError("");
  };

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const onFileChange = (name, file) => {
    setForm((prev) => ({ ...prev, [name]: file }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const onAadharChange = (e) => {
    const digits = normalizeAadhar(e.target.value);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
    setForm((prev) => ({ ...prev, aadharNumber: formatted }));
    setErrors((prev) => ({ ...prev, aadharNumber: undefined }));
  };

  const validators = [
    () => validatePersonal(form),
    () => validateAddress(form),
    () => validateDocuments(form),
    () => validateConsent(form),
  ];

  const goNext = () => {
    const stepErrors = validators[step]();
    if (Object.keys(stepErrors).length) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((s) => s + 1);
  };

  const goBack = () => {
    setErrors({});
    setStep((s) => s - 1);
  };

  const onSubmit = async () => {
    const stepErrors = validators[3]();
    if (Object.keys(stepErrors).length) {
      setErrors(stepErrors);
      return;
    }

    if (!submitEnabled) {
      setSubmitError("Portal is not configured yet. Contact Neuraxis support.");
      return;
    }

    setStatus("submitting");
    setSubmitError("");
    try {
      await submitKyc(form);
      setStatus("success");
    } catch (err) {
      setStatus("idle");
      setSubmitError(err.message || "Submission failed. Please try again.");
    }
  };

  return (
    <div className="relative min-h-screen">
      <div
        className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full opacity-60 blur-[90px]"
        style={{
          background:
            "radial-gradient(circle, rgba(217,119,87,0.16), transparent 70%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.5] paper-grid"
        style={{
          maskImage:
            "radial-gradient(ellipse 70% 70% at 70% 10%, #000 10%, transparent 70%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 70% 70% at 70% 10%, #000 10%, transparent 70%)",
        }}
      />

      <Header />

      <main className="relative mx-auto max-w-[900px] px-4 py-10 sm:px-6 sm:py-16">
        <div className="mb-8">
          <div className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-muted)] sm:text-[13px]">
            <span className="h-px w-8 shrink-0 bg-[var(--color-accent)] sm:w-10" />
            Secure verification
          </div>
          <h1 className="max-w-xl text-[clamp(28px,6vw,48px)] font-medium tracking-[-0.03em]">
            Client <span className="serif-italic text-[var(--color-accent)]">verification</span> portal
          </h1>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[var(--color-muted)]">
            Submit your details to complete onboarding for your Neuraxis engagement.
            All data is encrypted and stored securely.
          </p>
        </div>

        <div className="relative rounded-[var(--radius-xl2)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 shadow-[0_24px_60px_-30px_rgba(23,20,15,0.25)] sm:p-10">
          {status !== "success" && <StepProgress currentStep={step} />}

          <AnimatePresence mode="wait">
            {status === "success" ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-8 text-center"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-3xl text-[var(--color-accent)]">
                  ✓
                </div>
                <h2 className="mt-5 text-[26px] font-medium">Submission received</h2>
                <p className="mx-auto mt-2 max-w-sm text-[15px] text-[var(--color-muted)]">
                  Thank you. Your verification details have been securely submitted.
                  Our team will be in touch if anything else is needed.
                </p>
                <button
                  type="button"
                  onClick={resetForm}
                  className={`${btnSecondary} mt-8`}
                >
                  Submit another response →
                </button>
              </motion.div>
            ) : (
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                {step === 0 && (
                  <PersonalStep form={form} errors={errors} onChange={onChange} />
                )}
                {step === 1 && (
                  <AddressStep form={form} errors={errors} onChange={onChange} />
                )}
                {step === 2 && (
                  <DocumentsStep
                    form={form}
                    errors={errors}
                    onChange={onChange}
                    onFileChange={onFileChange}
                    onAadharChange={onAadharChange}
                  />
                )}
                {step === 3 && (
                  <ConsentStep
                    form={form}
                    errors={errors}
                    onChange={onChange}
                  />
                )}

                <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-line)] pt-8">
                  {step > 0 ? (
                    <button type="button" onClick={goBack} className={btnSecondary}>
                      ← Back
                    </button>
                  ) : (
                    <span />
                  )}

                  {step < 3 ? (
                    <button type="button" onClick={goNext} className={btnPrimary}>
                      Continue →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onSubmit}
                      disabled={status === "submitting"}
                      className={btnPrimary}
                    >
                      {status === "submitting" ? "Submitting…" : "Submit verification →"}
                    </button>
                  )}
                </div>

                {submitError && (
                  <p className="mt-4 text-center text-[13px] text-[var(--color-accent)]">
                    {submitError}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <p className="mt-8 text-center text-[12px] text-[var(--color-muted)]">
          © {new Date().getFullYear()} Neuraxis Technologies. Data handled per DPDP guidelines.
        </p>
      </main>
    </div>
  );
}
