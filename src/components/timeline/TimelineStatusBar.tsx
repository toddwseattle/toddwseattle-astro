import { AnimatePresence, motion } from "framer-motion";
import type { TimelineEvent as TimelineEventData } from "./types";

interface TimelineStatusBarProps {
  /** The event under the pointer or keyboard focus, if any. */
  previewEvent: TimelineEventData | null;
  hasSelection: boolean;
  hasEras: boolean;
}

/** One-line bar above the track: previews an event, or shows a usage hint. */
export default function TimelineStatusBar({
  previewEvent,
  hasSelection,
  hasEras,
}: TimelineStatusBarProps) {
  return (
    <div className="flex h-8 items-center">
      <AnimatePresence mode="wait">
        {previewEvent ? (
          <motion.p
            key={previewEvent.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="font-sans text-sm font-medium text-[color:var(--tl-text)]"
          >
            <span className="mr-1.5 text-[color:var(--tl-text-faint)]">
              {previewEvent.yearDisplay} ·
            </span>
            {previewEvent.title}
            {previewEvent.significance === "major" && (
              <span className="ml-2 inline-flex items-center rounded-full bg-[var(--tl-badge-bg)] px-2 py-0.5 font-sans text-[9px] font-semibold uppercase tracking-wider text-[color:var(--tl-text)] underline decoration-[color:var(--tl-accent)] decoration-2 underline-offset-4">
                Big Shift
              </span>
            )}
          </motion.p>
        ) : (
          <motion.p
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="text-xs text-[color:var(--tl-text-faint)]"
          >
            {hasSelection
              ? "Click the dot again to close · hover any dot to preview"
              : hasEras
                ? "Hover to preview · click a dot to reveal detail · click an era band to filter"
                : "Hover to preview · click a dot to reveal full detail"}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
