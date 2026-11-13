/** Instant route fallback. Kept synchronous so navigation can show it before the server answers. */
export function RouteLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8" aria-busy="true" aria-live="polite">
      <div className="h-3 w-24 animate-pulse rounded-full bg-primary/10" />
      <div className="mt-3 h-8 w-56 max-w-[70%] animate-pulse rounded-xl bg-primary/10" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-2xl bg-primary/10" />
        <div className="h-28 animate-pulse rounded-2xl bg-primary/10" />
        <div className="h-36 animate-pulse rounded-2xl bg-primary/10 sm:col-span-2" />
      </div>
    </div>
  );
}
