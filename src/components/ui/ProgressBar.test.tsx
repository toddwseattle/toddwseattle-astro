// @vitest-environment node
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, it, expect, beforeEach } from "vitest";
import ProgressBar from "./ProgressBar.astro";

describe("ProgressBar", () => {
  let container: AstroContainer;

  beforeEach(async () => {
    container = await AstroContainer.create();
  });

  it("renders with title and percentage (serialized)", async () => {
    const result = await container.renderToString(ProgressBar, {
      props: { title: "JavaScript", percentage: 85 },
    });

    expect(result).toContain("JavaScript");
    expect(result).toContain("85%");
    expect(result).toContain('aria-valuenow="85"');
  });

  it("includes serialized props reflecting accessibility label intent", async () => {
    const result = await container.renderToString(ProgressBar, {
      props: { title: "TypeScript", percentage: 75 },
    });

    expect(result).toContain('aria-label="TypeScript: 75%"');
    expect(result).toContain('role="progressbar"');
  });
});
