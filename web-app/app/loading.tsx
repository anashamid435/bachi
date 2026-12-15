/** Shown while a page's server work is in progress. */
export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen flex flex-col items-center justify-center gap-5 bg-(--color-bg-primary)"
    >
      <span className="relative flex h-14 w-14 items-center justify-center">
        <span className="absolute inset-0 rounded-full border border-(--color-border-gold-soft)" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-(--color-accent)" />
        <span className="h-2 w-2 rounded-full bg-(--color-accent)" />
      </span>
      <p className="text-sm tracking-[0.08em] uppercase text-(--color-text-tertiary)">
        Loading…
      </p>
    </div>
  );
}
