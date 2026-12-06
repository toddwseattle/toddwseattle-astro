// Copilot test instructions: Using vitest, mock subcomponents with vi.mock, and group tests in describe blocks
// Characterization tests: sub-components are intentionally NOT mocked. These
// pin the user-visible behavior of InteractiveTimeline so it can be split into
// smaller components without changing what users (or host projects) see.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import InteractiveTimeline from "./InteractiveTimeline";
import type { TimelineConfig, TimelineEra } from "./types";
import "./testSetup";

const eras: TimelineEra[] = [
  { id: "postwar", label: "Postwar", startYear: 1950, endYear: 1965 },
  { id: "lean", label: "Lean", startYear: 1965, endYear: 1980 },
];

const timeline: TimelineConfig = {
  key: "supply-chains",
  title: "Supply Chain Shocks",
  subtitle: "A borrowed vocabulary",
  framing: "Filter to focus discussion.",
  categoryOrder: ["logistics", "finance"],
  categoryMeta: {
    logistics: { label: "Logistics", pillClassName: "pill-logistics" },
    finance: { label: "Finance", pillClassName: "pill-finance" },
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
      links: [{ label: "Read more", url: "https://example.com/boxes" }],
      image: { src: "/box.png", alt: "A shipping container" },
    },
    {
      id: "eurodollar",
      yearDisplay: "1970",
      sortYear: 1970,
      title: "Eurodollar market",
      description: "Offshore dollars finance trade.",
      categories: ["finance"],
      significance: "notable",
    },
  ],
};

const dot = (name: RegExp) => screen.getByRole("button", { name });
const dotCount = () =>
  screen.queryAllByRole("button", { name: /^\d{4}: / }).length;

describe("InteractiveTimeline behavior", () => {
  describe("event dots", () => {
    it("renders one labelled dot per event, marking major events", () => {
      render(<InteractiveTimeline timeline={timeline} />);
      expect(dot(/^1956: Containerisation \(Big Shift\)$/)).toBeInTheDocument();
      expect(dot(/^1970: Eurodollar market$/)).toBeInTheDocument();
    });

    it("previews an event in the status bar on hover", async () => {
      const user = userEvent.setup();
      render(<InteractiveTimeline timeline={timeline} />);
      await user.hover(dot(/^1970: /));
      expect(await screen.findByText("Eurodollar market")).toBeInTheDocument();
    });
  });

  describe("keyboard", () => {
    it("previews an event when its dot receives keyboard focus", async () => {
      const user = userEvent.setup();
      render(<InteractiveTimeline timeline={timeline} />);
      expect(screen.queryByText("Eurodollar market")).not.toBeInTheDocument();
      dot(/^1970: /).focus();
      expect(await screen.findByText("Eurodollar market")).toBeInTheDocument();
      await user.keyboard("{Enter}");
      expect(dot(/^1970: /)).toHaveAttribute("aria-pressed", "true");
    });
  });

  describe("detail panel", () => {
    it("opens on dot click with description, link and image, and toggles closed", async () => {
      const user = userEvent.setup();
      render(<InteractiveTimeline timeline={timeline} />);

      await user.click(dot(/^1956: /));
      expect(dot(/^1956: /)).toHaveAttribute("aria-pressed", "true");
      const heading = await screen.findByRole("heading", {
        name: "Containerisation",
      });
      expect(heading).toBeInTheDocument();
      expect(
        screen.getByText("Intermodal shipping containers standardise freight."),
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Read more/ })).toHaveAttribute(
        "href",
        "https://example.com/boxes",
      );
      expect(screen.getByAltText("A shipping container")).toBeInTheDocument();

      await user.click(dot(/^1956: /));
      expect(dot(/^1956: /)).toHaveAttribute("aria-pressed", "false");
      await waitFor(() =>
        expect(
          screen.queryByRole("heading", { name: "Containerisation" }),
        ).not.toBeInTheDocument(),
      );
    });

    it("closes from the close button", async () => {
      const user = userEvent.setup();
      render(<InteractiveTimeline timeline={timeline} />);
      await user.click(dot(/^1970: /));
      await user.click(
        await screen.findByRole("button", { name: "Close detail panel" }),
      );
      await waitFor(() =>
        expect(
          screen.queryByRole("heading", { name: "Eurodollar market" }),
        ).not.toBeInTheDocument(),
      );
    });
  });

  describe("category filter", () => {
    it("filters dots with its built-in filter when uncontrolled", async () => {
      const user = userEvent.setup();
      render(<InteractiveTimeline timeline={timeline} />);
      expect(dotCount()).toBe(2);

      await user.click(screen.getByText("Finance"));
      expect(dotCount()).toBe(1);
      expect(dot(/^1970: /)).toBeInTheDocument();

      await user.click(screen.getByText("All"));
      expect(dotCount()).toBe(2);
    });

    it("uses the shared CategoryFilter radiogroup when uncontrolled", () => {
      render(<InteractiveTimeline timeline={timeline} />);
      const group = screen.getByRole("radiogroup", {
        name: "Filter timeline by category",
      });
      expect(within(group).getByRole("radio", { name: "All" })).toHaveAttribute(
        "aria-checked",
        "true",
      );
    });

    it("hides the built-in filter and follows props when controlled", () => {
      render(
        <InteractiveTimeline
          timeline={timeline}
          selectedCategory="logistics"
          onCategoryChange={vi.fn()}
        />,
      );
      expect(screen.queryByText("All")).not.toBeInTheDocument();
      expect(dotCount()).toBe(1);
      expect(dot(/^1956: /)).toBeInTheDocument();
    });
  });

  describe("eras", () => {
    it("renders era bands as filter buttons that report the clicked era", async () => {
      const user = userEvent.setup();
      const onEraChange = vi.fn();
      render(
        <InteractiveTimeline
          timeline={timeline}
          eras={eras}
          onEraChange={onEraChange}
        />,
      );
      await user.click(
        screen.getByRole("button", { name: "Lean era — click to filter" }),
      );
      expect(onEraChange).toHaveBeenCalledWith(eras[1]);
    });

    it("clears the era when the active band is clicked again", async () => {
      const user = userEvent.setup();
      const onEraChange = vi.fn();
      render(
        <InteractiveTimeline
          timeline={timeline}
          eras={eras}
          selectedEra={eras[0]}
          onEraChange={onEraChange}
        />,
      );
      await user.click(
        screen.getByRole("button", {
          name: "Postwar era — active, click to clear filter",
        }),
      );
      expect(onEraChange).toHaveBeenCalledWith(null);
    });

    it("renders era bands as labels only without onEraChange", () => {
      render(<InteractiveTimeline timeline={timeline} eras={eras} />);
      expect(
        screen.queryByRole("button", { name: /era — / }),
      ).not.toBeInTheDocument();
      const track = screen.getByRole("region", {
        name: /Interactive timeline/,
      });
      expect(within(track).getByText("Postwar")).toBeInTheDocument();
    });
  });
});
