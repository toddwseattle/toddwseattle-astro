import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { vi } from "vitest";
import InteractiveTimeline from "./InteractiveTimeline";
import type { TimelineConfig } from "./types";
import "./testSetup";

/**
 * framer-motion's useReducedMotion() returns null during SSR (no matchMedia)
 * and the real preference in the browser. Drive both sides from one value so
 * a single test can render "server" HTML and then hydrate it as "client".
 */
const prefersReducedMotion = vi.hoisted(() => ({
  value: null as boolean | null,
}));

vi.mock("framer-motion", async (importOriginal) => ({
  ...(await importOriginal<typeof import("framer-motion")>()),
  useReducedMotion: () => prefersReducedMotion.value,
}));

const timeline: TimelineConfig = {
  key: "supply-chains",
  title: "Supply Chain Shocks",
  subtitle: "A borrowed vocabulary",
  framing: "Filter to focus discussion.",
  categoryOrder: ["logistics"],
  categoryMeta: {
    logistics: { label: "Logistics", pillClassName: "pill-logistics" },
  },
  events: [
    {
      id: "containerisation",
      yearDisplay: "1956",
      sortYear: 1956,
      title: "Containerisation",
      description: "Intermodal shipping containers standardise freight.",
      categories: ["logistics"],
      significance: "major",
    },
    {
      id: "just-in-time",
      yearDisplay: "1970",
      sortYear: 1970,
      title: "Just-in-time",
      description: "Lean inventory spreads beyond Toyota.",
      categories: ["logistics"],
      significance: "notable",
    },
  ],
};

describe("InteractiveTimeline", () => {
  afterEach(() => {
    prefersReducedMotion.value = null;
    document.body.innerHTML = "";
  });

  it("hydrates without a mismatch when the visitor prefers reduced motion", async () => {
    prefersReducedMotion.value = null; // server: preference unknown
    const container = document.createElement("div");
    container.innerHTML = renderToString(
      <InteractiveTimeline timeline={timeline} />,
    );
    document.body.appendChild(container);

    prefersReducedMotion.value = true; // browser: reduced motion is on
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(container, <InteractiveTimeline timeline={timeline} />, {
        onRecoverableError,
      });
    });

    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it.each([
    [true, 0],
    [false, 1],
  ])(
    "after hydration, prefersReducedMotion=%s leaves %i pulse ring(s)",
    async (prefers, expectedRings) => {
      const container = document.createElement("div");
      container.innerHTML = renderToString(
        <InteractiveTimeline timeline={timeline} />,
      );
      document.body.appendChild(container);

      prefersReducedMotion.value = prefers;
      await act(async () => {
        hydrateRoot(container, <InteractiveTimeline timeline={timeline} />);
      });

      // The pulse ring is the only decorative, click-through circle; the
      // fixture has one major event, so full motion renders exactly one.
      const rings = Array.from(
        container.querySelectorAll<HTMLElement>("div[style]"),
      ).filter(
        (el) =>
          el.style.pointerEvents === "none" && el.style.borderRadius === "50%",
      );
      expect(rings).toHaveLength(expectedRings);
    },
  );
});
