import { useMemo, useState } from "react";
import type { TimelineConfig, TimelineCategory, TimelineEra } from "./types";
import { filterEvents } from "./helpers";
import { useReducedMotionAfterHydration } from "./useReducedMotionAfterHydration";
import CategoryFilter from "./CategoryFilter";
import TimelineStatusBar from "./TimelineStatusBar";
import TimelineTrack from "./TimelineTrack";
import TimelineLegend from "./TimelineLegend";
import TimelineDetailPanel from "./TimelineDetailPanel";
import "./timeline.css";

interface InteractiveTimelineProps {
  timeline: TimelineConfig;
  eras?: TimelineEra[];
  /** Controlled: category filter. When omitted the component manages it internally. */
  selectedCategory?: TimelineCategory | "all";
  /** Controlled: era filter. When omitted no era filtering is applied. */
  selectedEra?: TimelineEra | null;
  onCategoryChange?: (cat: TimelineCategory | "all") => void;
  onEraChange?: (era: TimelineEra | null) => void;
}

/**
 * Horizontal, scrollable timeline: owns selection and preview state and
 * composes the status bar, track, legend and detail panel.
 */
export default function InteractiveTimeline({
  timeline,
  eras: erasProp,
  selectedCategory: selectedCategoryProp,
  selectedEra,
  onCategoryChange,
  onEraChange,
}: InteractiveTimelineProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotionAfterHydration();

  // Uncontrolled fallback for category when no controlled prop is provided
  const [internalCategory, setInternalCategory] = useState<
    TimelineCategory | "all"
  >("all");
  const resolvedCategory = selectedCategoryProp ?? internalCategory;

  // Use eras from prop, or fall back to eras embedded in the timeline config
  const eras = erasProp ?? timeline.eras ?? [];

  const allEvents = useMemo(
    () => [...timeline.events].sort((a, b) => a.sortYear - b.sortYear),
    [timeline.events],
  );
  const visibleEvents = useMemo(
    () => filterEvents(allEvents, resolvedCategory, selectedEra ?? null),
    [allEvents, resolvedCategory, selectedEra],
  );
  const selectedEvent = useMemo(
    () => allEvents.find((e) => e.id === selectedId) ?? null,
    [allEvents, selectedId],
  );
  const previewEvent = useMemo(
    () => allEvents.find((e) => e.id === previewId) ?? null,
    [allEvents, previewId],
  );

  function handleCategory(cat: TimelineCategory | "all") {
    setInternalCategory(cat);
    setSelectedId(null);
  }

  function handleEraClick(era: TimelineEra) {
    onEraChange?.(selectedEra?.id === era.id ? null : era);
    setSelectedId(null);
  }

  return (
    <div className="flex flex-col gap-4" data-timeline-root>
      {/* Built-in category filter: only in uncontrolled mode */}
      {!onCategoryChange && (
        <CategoryFilter
          categories={timeline.categoryOrder}
          categoryMeta={timeline.categoryMeta}
          selected={resolvedCategory}
          onSelect={handleCategory}
        />
      )}

      <TimelineStatusBar
        previewEvent={previewEvent}
        hasSelection={selectedId !== null}
        hasEras={eras.length > 0}
      />

      <TimelineTrack
        allEvents={allEvents}
        visibleEvents={visibleEvents}
        eras={eras}
        selectedEra={selectedEra ?? null}
        onEraClick={onEraChange ? handleEraClick : undefined}
        selectedId={selectedId}
        hoveredId={previewId}
        onSelect={(id) => setSelectedId((prev) => (prev === id ? null : id))}
        onPreview={setPreviewId}
        shouldReduceMotion={shouldReduceMotion}
      />

      <TimelineLegend />

      <TimelineDetailPanel
        event={selectedEvent}
        categoryMeta={timeline.categoryMeta}
        onClose={() => setSelectedId(null)}
        shouldReduceMotion={shouldReduceMotion}
      />
    </div>
  );
}
