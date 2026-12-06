// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { describe, it, expect } from "vitest";

// Guards against internal links between posts that 404 in the built site.
// Writing entries are served at /writing/<id>/, where <id> is the slugified
// filename (see src/content.config.ts). Firebase's /blog/** redirect keeps the
// original case, so legacy mixed-case or relative links do not survive.

const CONTENT_DIR = join(process.cwd(), "src/content");
const BLOG_DIR = join(CONTENT_DIR, "blog");

/** Same result as the glob loader's slug for these ASCII filenames. */
const toEntryId = (file: string) =>
  basename(file, ".md")
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/ /g, "-");

const listMarkdown = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    if (d.isDirectory()) return listMarkdown(p);
    return d.name.endsWith(".md") ? [p] : [];
  });

/** Published entries only: drafts are not built, so links to them 404. */
const writingIds = new Set(
  readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .filter(
      (f) =>
        !/^draft:\s*true\s*$/m.test(readFileSync(join(BLOG_DIR, f), "utf8")),
    )
    .map(toEntryId),
);

/** Every Markdown link target (not images) with its file and line. */
const links = listMarkdown(CONTENT_DIR).flatMap((file) =>
  readFileSync(file, "utf8")
    .split("\n")
    .flatMap((line, i) =>
      [...line.matchAll(/(?<!!)\[[^\]]*\]\(([^)\s]+)/g)].map((m) => ({
        where: `${file.replace(CONTENT_DIR + "/", "")}:${i + 1}`,
        target: m[1],
      })),
    ),
);

describe("content links", () => {
  it("finds the writing entries", () => {
    expect(writingIds.size).toBeGreaterThan(10);
  });

  it("does not link to posts with relative, backslash or /blog/ paths", () => {
    const legacy = links.filter(({ target }) =>
      /^(\.\.?[/\\]\d{4}-\d{2}-\d{2}-|\/blog\/)/.test(target),
    );
    expect(legacy.map((l) => `${l.where} → ${l.target}`)).toEqual([]);
  });

  it("links only to /writing/ entries that exist", () => {
    const broken = links
      .filter(({ target }) => target.startsWith("/writing/"))
      .filter(({ target }) => {
        const id = target.replace(/^\/writing\//, "").split(/[/#?]/)[0];
        // /writing/ itself and /writing/tag/... are index routes, not entries.
        return id !== "" && id !== "tag" && !writingIds.has(id);
      });
    expect(broken.map((l) => `${l.where} → ${l.target}`)).toEqual([]);
  });
});
