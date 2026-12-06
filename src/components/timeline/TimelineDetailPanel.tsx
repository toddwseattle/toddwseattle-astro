import { AnimatePresence, motion } from "framer-motion";
import type {
  CategoryMeta,
  TimelineCategory,
  TimelineEvent as TimelineEventData,
} from "./types";
import { resolveCategoryMeta } from "./helpers";

interface TimelineDetailPanelProps {
  /** The selected event, or null when the panel is closed. */
  event: TimelineEventData | null;
  categoryMeta: Record<TimelineCategory, CategoryMeta>;
  onClose: () => void;
  shouldReduceMotion: boolean;
}

/** Expanding panel below the track with the selected event's full detail. */
export default function TimelineDetailPanel({
  event,
  categoryMeta,
  onClose,
  shouldReduceMotion,
}: TimelineDetailPanelProps) {
  return (
    <AnimatePresence>
      {event && (
        <motion.div
          key={event.id}
          initial={shouldReduceMotion ? {} : { opacity: 0, y: -10, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={shouldReduceMotion ? {} : { opacity: 0, y: -10, height: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div className="rounded-lg border border-[color:var(--tl-border-strong)] bg-[var(--tl-surface)] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <time className="font-sans text-xs font-semibold uppercase tracking-widest text-[color:var(--tl-text-faint)]">
                    {event.yearDisplay}
                  </time>
                  {event.significance === "major" && (
                    <span className="inline-flex items-center rounded-full bg-[var(--tl-badge-bg)] px-2.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-[color:var(--tl-text)] underline decoration-[color:var(--tl-accent)] decoration-2 underline-offset-4">
                      Big Shift
                    </span>
                  )}
                </div>
                <h3 className="mt-1.5 text-xl font-bold text-[color:var(--tl-text)]">
                  {event.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[color:var(--tl-border)] text-lg leading-none text-[color:var(--tl-text-faint)] transition-colors hover:border-[color:var(--tl-border-hover-strong)] hover:text-[color:var(--tl-text)]"
                aria-label="Close detail panel"
              >
                ×
              </button>
            </div>

            <div
              className={`mt-4 ${
                event.image
                  ? "grid gap-5 md:grid-cols-[minmax(0,1fr)_12rem] md:items-start"
                  : ""
              }`}
            >
              <p className="leading-relaxed text-[color:var(--tl-text-muted)]">
                {event.description}
              </p>
              {event.image && (
                // Plain <img>: this component tree is portable React with no
                // Astro dependency, so astro:assets <Image /> is unavailable.
                <img
                  src={event.image.src}
                  alt={event.image.alt}
                  className="h-40 w-full rounded-lg border border-[color:var(--tl-border-subtle)] object-cover grayscale md:h-full"
                  loading="lazy"
                />
              )}
            </div>

            <ul className="mt-4 flex flex-wrap gap-2">
              {event.categories.map((cat) => {
                const meta = resolveCategoryMeta(categoryMeta, cat);
                return (
                  <li key={cat}>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-sans text-xs font-medium ${meta.pillClassName}`}
                    >
                      {meta.label}
                    </span>
                  </li>
                );
              })}
            </ul>

            {event.links && event.links.length > 0 && (
              <ul className="mt-4 space-y-2">
                {event.links.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[color:var(--tl-text)] underline decoration-[color:var(--tl-accent)] underline-offset-4 hover:decoration-[color:var(--tl-text)]"
                    >
                      {link.label} →
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
