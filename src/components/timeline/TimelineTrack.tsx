import { useCallback, useEffect, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import type { TimelineEra, TimelineEvent as TimelineEventData } from "./types";

// ──────────────────────────────────────────────────────────────────────────────
// Layout constants. Positions are computed from these at runtime, so they stay
// as inline styles; everything static is a Tailwind class.
// ──────────────────────────────────────────────────────────────────────────────

const PX_PER_YEAR = 26;
const PAD_LEFT = 48;
const PAD_RIGHT = 48;

const TRACK_H = 180;
const LINE_Y = 130; // horizontal axis
const MAJOR_DOT_Y = 68; // dot centre for major events (above the line)
const MAJOR_DOT_R = 7;
const NOTABLE_DOT_R = 4;

// Every colour resolves through timeline.css so hosts can restyle the track
// without touching component source.
const DOT_MAJOR = "var(--tl-dot-major)";
const DOT_NOTABLE = "var(--tl-dot-notable)";
const DOT_SELECTED = "var(--tl-dot-selected)";
const ACCENT = "var(--tl-accent)";
const DOT_BORDER = "var(--tl-dot-border)";

interface TimelineTrackProps {
  /** All events, sorted by sortYear; sets the year range. */
  allEvents: TimelineEventData[];
  /** The filtered subset drawn as dots. */
  visibleEvents: TimelineEventData[];
  eras: TimelineEra[];
  selectedEra: TimelineEra | null;
  /** When omitted, era bands are labels rather than filter buttons. */
  onEraClick?: (era: TimelineEra) => void;
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  /** Hover and keyboard focus both preview an event. */
  onPreview: (id: string | null) => void;
  shouldReduceMotion: boolean;
}

/** The horizontally scrolling track: era bands, axis, year ticks and dots. */
export default function TimelineTrack({
  allEvents,
  visibleEvents,
  eras,
  selectedEra,
  onEraClick,
  selectedId,
  hoveredId,
  onSelect,
  onPreview,
  shouldReduceMotion,
}: TimelineTrackProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const minYear = useMemo(
    () => Math.min(...allEvents.map((e) => e.sortYear)) - 2,
    [allEvents],
  );
  const maxYear = useMemo(() => {
    const lastEvent = Math.max(...allEvents.map((e) => e.sortYear));
    const lastEra = eras.length
      ? Math.max(...eras.map((e) => e.endYear))
      : lastEvent;
    return Math.max(lastEvent, lastEra) + 3;
  }, [allEvents, eras]);

  const trackWidth = PAD_LEFT + (maxYear - minYear) * PX_PER_YEAR + PAD_RIGHT;
  const yearToX = useCallback(
    (year: number) => PAD_LEFT + (year - minYear) * PX_PER_YEAR,
    [minYear],
  );

  // Every 5 years
  const yearTicks = useMemo(() => {
    const ticks: number[] = [];
    for (let y = Math.ceil(minYear / 5) * 5; y <= maxYear; y += 5) {
      ticks.push(y);
    }
    return ticks;
  }, [minYear, maxYear]);

  // Scroll the track to the start of the selected era whenever it changes
  useEffect(() => {
    if (!selectedEra || !scrollContainerRef.current) return;
    scrollContainerRef.current.scrollTo({
      left: Math.max(0, yearToX(selectedEra.startYear) - 32),
      behavior: shouldReduceMotion ? "auto" : "smooth",
    });
  }, [selectedEra, yearToX, shouldReduceMotion]);

  return (
    <div
      ref={scrollContainerRef}
      className="overflow-x-auto rounded-lg bg-[var(--tl-track-bg)]"
      role="region"
      aria-label="Interactive timeline — scroll horizontally to explore"
    >
      <div
        className="relative"
        style={{ width: `${trackWidth}px`, height: `${TRACK_H}px` }}
      >
        {eras.map((era, idx) => (
          <EraBand
            key={era.id}
            era={era}
            index={idx}
            x={yearToX(era.startYear)}
            width={(era.endYear - era.startYear) * PX_PER_YEAR}
            selectedEra={selectedEra}
            onClick={onEraClick}
          />
        ))}

        {/* Main horizontal axis */}
        <div
          className="absolute h-px bg-[var(--tl-track-line)]"
          style={{
            left: PAD_LEFT,
            top: LINE_Y,
            width: (maxYear - minYear) * PX_PER_YEAR,
          }}
        />

        {yearTicks.map((year) => (
          <div
            key={year}
            className="absolute"
            style={{ left: yearToX(year), top: LINE_Y }}
          >
            <div className="h-1.5 w-px bg-[var(--tl-track-tick)]" />
            <span className="pointer-events-none mt-1 block -translate-x-1/2 whitespace-nowrap text-[9px] text-[color:var(--tl-track-tick-label)] select-none">
              {year}
            </span>
          </div>
        ))}

        {visibleEvents.map((event) => (
          <EventDot
            key={event.id}
            event={event}
            x={yearToX(event.sortYear)}
            isSelected={selectedId === event.id}
            isHovered={hoveredId === event.id}
            onSelect={onSelect}
            onPreview={onPreview}
            shouldReduceMotion={shouldReduceMotion}
          />
        ))}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────

interface EraBandProps {
  era: TimelineEra;
  index: number;
  x: number;
  width: number;
  selectedEra: TimelineEra | null;
  onClick?: (era: TimelineEra) => void;
}

function EraBand({ era, index, x, width, selectedEra, onClick }: EraBandProps) {
  const isActive = selectedEra?.id === era.id;
  const fill = selectedEra
    ? isActive
      ? "bg-[var(--tl-era-active)]"
      : "bg-[var(--tl-era-dim)]"
    : index % 2 === 0
      ? "bg-[var(--tl-era-a)]"
      : "bg-[var(--tl-era-b)]";
  const className = `absolute top-0 h-full border-r border-[color:var(--tl-era-divider)] transition-colors duration-200 ${fill} ${
    isActive ? "outline-1 outline-[color:var(--tl-era-outline)]" : ""
  }`;
  const style = { left: x, width };

  const label = (
    <span
      className={`pointer-events-none absolute top-2 left-2 text-[9px] font-bold tracking-[0.1em] whitespace-nowrap uppercase transition-colors duration-200 select-none ${
        isActive
          ? "text-[color:var(--tl-era-label-active)]"
          : "text-[color:var(--tl-era-label)]"
      }`}
    >
      {era.label}
    </span>
  );

  return onClick ? (
    <button
      type="button"
      aria-label={`${era.label} era${isActive ? " — active, click to clear filter" : " — click to filter"}`}
      onClick={() => onClick(era)}
      className={`${className} cursor-pointer`}
      style={style}
    >
      {label}
    </button>
  ) : (
    <div className={`${className} cursor-default`} style={style}>
      {label}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────

interface EventDotProps {
  event: TimelineEventData;
  x: number;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: (id: string) => void;
  onPreview: (id: string | null) => void;
  shouldReduceMotion: boolean;
}

function EventDot({
  event,
  x,
  isSelected,
  isHovered,
  onSelect,
  onPreview,
  shouldReduceMotion,
}: EventDotProps) {
  const isMajor = event.significance === "major";
  const dotR = isMajor ? MAJOR_DOT_R : NOTABLE_DOT_R;
  const dotY = isMajor ? MAJOR_DOT_Y : LINE_Y;

  return (
    <div className="absolute top-0 h-0 w-0" style={{ left: x }}>
      {/* Vertical stem: major events float above the line */}
      {isMajor && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: MAJOR_DOT_Y + dotR,
            width: 1,
            height: LINE_Y - (MAJOR_DOT_Y + dotR),
            background: isSelected
              ? `linear-gradient(to bottom, ${ACCENT}, var(--tl-dot-stem-fade))`
              : `linear-gradient(to bottom, var(--tl-dot-stem), var(--tl-dot-stem-fade))`,
          }}
        />
      )}

      {/* Pulsing ring for major events */}
      {isMajor && !shouldReduceMotion && (
        <motion.div
          style={{
            position: "absolute",
            left: -dotR,
            top: dotY - dotR,
            width: dotR * 2,
            height: dotR * 2,
            borderRadius: "50%",
            border: `1px solid ${DOT_BORDER}`,
            pointerEvents: "none",
          }}
          animate={{ scale: [1, 2.6, 1], opacity: [0.45, 0, 0.45] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeOut" }}
        />
      )}

      <motion.button
        type="button"
        className="absolute z-[1] cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--tl-accent)]"
        style={{
          left: -dotR,
          top: dotY - dotR,
          width: dotR * 2,
          height: dotR * 2,
          backgroundColor: isSelected
            ? DOT_SELECTED
            : isMajor
              ? DOT_MAJOR
              : DOT_NOTABLE,
          border: isSelected
            ? `2px solid ${ACCENT}`
            : `1px solid ${DOT_BORDER}`,
        }}
        animate={
          shouldReduceMotion
            ? {}
            : {
                scale: isSelected ? 1.9 : isHovered ? 1.5 : 1,
                boxShadow: isSelected
                  ? "0 0 0 3px var(--tl-accent-glow), 0 0 14px var(--tl-accent-glow)"
                  : isHovered
                    ? "0 0 0 2px var(--tl-accent-glow-soft)"
                    : "none",
              }
        }
        transition={{ type: "spring", stiffness: 420, damping: 24 }}
        onClick={() => onSelect(event.id)}
        onHoverStart={() => onPreview(event.id)}
        onHoverEnd={() => onPreview(null)}
        onFocus={() => onPreview(event.id)}
        onBlur={() => onPreview(null)}
        aria-label={`${event.yearDisplay}: ${event.title}${isMajor ? " (Big Shift)" : ""}`}
        aria-pressed={isSelected}
      />
    </div>
  );
}
