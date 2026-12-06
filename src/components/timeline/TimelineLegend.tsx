/** Static legend under the track. */
export default function TimelineLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[color:var(--tl-text-faint)]">
      <span className="flex items-center gap-1.5">
        <span className="inline-block h-3.5 w-3.5 rounded-full border border-[color:var(--tl-dot-border)] bg-[var(--tl-dot-major)]" />
        Major event
      </span>
      <span className="flex items-center gap-1.5">
        <span className="inline-block h-2 w-2 rounded-full border border-[color:var(--tl-dot-border)] bg-[var(--tl-dot-notable)]" />
        Notable event
      </span>
      <span className="ml-auto hidden sm:block">← scroll to explore →</span>
    </div>
  );
}
