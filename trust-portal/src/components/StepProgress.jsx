import { motion } from "motion/react";

const STEPS = ["Personal", "Address", "Documents", "Consent"];

export default function StepProgress({ currentStep }) {
  const progress = ((currentStep + 1) / STEPS.length) * 100;

  return (
    <div className="mb-10">
      <div className="mb-4 flex items-center justify-between gap-2">
        {STEPS.map((label, i) => (
          <div
            key={label}
            className={`flex flex-1 flex-col items-center gap-2 text-center ${
              i <= currentStep ? "text-[var(--color-ink)]" : "text-[var(--color-muted)]"
            }`}
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-semibold transition-colors ${
                i < currentStep
                  ? "bg-[var(--color-accent)] text-white"
                  : i === currentStep
                    ? "border-2 border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]"
                    : "border border-[var(--color-line)] bg-[var(--color-bg)]"
              }`}
            >
              {i < currentStep ? "✓" : i + 1}
            </span>
            <span className="hidden text-[11px] font-medium uppercase tracking-[0.1em] sm:block">
              {label}
            </span>
          </div>
        ))}
      </div>
      <div className="relative h-1 overflow-hidden rounded-full bg-[var(--color-line)]">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-[var(--color-accent)]"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <p className="mt-3 text-center text-[13px] text-[var(--color-muted)] sm:hidden">
        Step {currentStep + 1} of {STEPS.length}: {STEPS[currentStep]}
      </p>
    </div>
  );
}
