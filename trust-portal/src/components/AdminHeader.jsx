import { ShieldCheck } from "lucide-react";

export default function AdminHeader() {
  return (
    <header className="glass-light sticky top-0 z-50 border-b border-[var(--color-line)]">
      <div className="mx-auto flex max-w-[1100px] items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <img src="/logo-mark.svg" alt="" className="h-9 w-9" />
          <div>
            <span className="font-display text-[15px] font-semibold tracking-tight">
              Neuraxis
            </span>
            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[var(--color-ink)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
              <ShieldCheck className="h-3 w-3" strokeWidth={2.5} />
              Team
            </span>
          </div>
        </div>
        <span className="text-[11px] font-medium text-[var(--color-muted)]">
          Authorized access only
        </span>
      </div>
    </header>
  );
}
