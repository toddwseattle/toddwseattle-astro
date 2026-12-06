// @vitest-environment node
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, it, expect, beforeEach } from "vitest";
import Header from "./Header.astro";

const navItems = [
  { text: "Home", href: "/" },
  { text: "Teaching", href: "/teaching/" },
  { text: "Writing", href: "/writing/" },
  { text: "AutoSoftToday", href: "/autosoft-today/" },
  { text: "Consulting", href: "/consulting/" },
  { text: "About", href: "/about/" },
];

describe("Header", () => {
  let container: AstroContainer;
  let html: string;

  beforeEach(async () => {
    container = await AstroContainer.create();
    html = await container.renderToString(Header);
  });

  it("renders the site logo and name", () => {
    expect(html).toContain("TW");
    expect(html).toContain("Todd Warren");
  });

  it("renders each nav item in both desktop and mobile nav with the correct href", () => {
    for (const { text, href } of navItems) {
      const link = new RegExp(
        `<a href="${href}"[^>]*>\\s*${text}\\s*</a>`,
        "g",
      );
      expect(html.match(link)).toHaveLength(2);
    }
  });

  it("renders the mobile toggle collapsed and wired to the mobile nav", () => {
    expect(html).toMatch(/<button[^>]*aria-label="Toggle menu"/);
    expect(html).toMatch(/<button[^>]*aria-expanded="false"/);
    expect(html).toMatch(/<button[^>]*aria-controls="mobile-nav"/);
  });

  it("starts with the mobile nav hidden", () => {
    expect(html).toMatch(/<nav id="mobile-nav"[^>]*\bhidden\b/);
  });

  it("does not render a React island", () => {
    expect(html).not.toContain("astro-island");
  });

  it("does not render legacy Gatsby navigation items", () => {
    for (const item of ["About Me", "Resume", "Blog", "Contact Me"]) {
      expect(html).not.toContain(`>${item}<`);
    }
  });
});
