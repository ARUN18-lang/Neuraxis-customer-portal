export default function Header() {
  return (
    <header className="glass-light sticky top-0 z-50 border-b border-[var(--color-line)]">
      <div className="mx-auto flex max-w-[900px] items-center justify-between px-4 py-4 sm:px-6">
        <a
          href="https://neuraxis.dev"
          className="flex items-center gap-3 transition-opacity hover:opacity-80"
        >
          <img src="/logo-mark.svg" alt="" className="h-9 w-9" />
          <span className="font-display text-[15px] font-semibold tracking-tight">
            Neuraxis
          </span>
        </a>
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)] sm:text-[13px]">
          Client Verification
        </span>
      </div>
    </header>
  );
}
