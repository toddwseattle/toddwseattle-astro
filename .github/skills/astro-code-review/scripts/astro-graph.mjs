#!/usr/bin/env node
// Astro-aware import graph. madge and dependency-cruiser do not parse imports
// inside .astro frontmatter, so they report every page and layout as an orphan.
// This script reads .astro, .ts, .tsx, .js, .mjs files under a source root,
// resolves relative imports, and reports fan-in / fan-out, orphans, cycles,
// React islands (components rendered with client:*), and a Graphviz DOT file.
//
// Usage: node astro-graph.mjs <srcDir> <outDir> [review.config.json]
// Writes: <outDir>/graph.json, <outDir>/graph.md, <outDir>/graph.dot

import fs from "node:fs";
import path from "node:path";

const srcDir = path.resolve(process.argv[2] ?? "src");
// Optional third argument: review.config.json with { "libraries": [...] }.
const configPath = process.argv[4];
const config =
  configPath && fs.existsSync(configPath)
    ? JSON.parse(fs.readFileSync(configPath, "utf8"))
    : {};
const libraries = (config.libraries ?? []).map((l) => l.replace(/\/$/, ""));
const libraryOf = (id) =>
  libraries.find((lib) => id === lib || id.startsWith(lib + "/"));
const outDir = path.resolve(process.argv[3] ?? "review-output");
fs.mkdirSync(outDir, { recursive: true });

const CODE_EXT = [".astro", ".ts", ".tsx", ".js", ".mjs", ".jsx"];
const RESOLVE_EXT = ["", ...CODE_EXT, ".md", ".mdx", ".json", ".css"];
const isTest = (f) =>
  /\.(test|spec)\.[tj]sx?$/.test(f) || /testSetup\.[tj]s$/.test(f);

/** Recursively list code files. */
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return walk(p);
    return CODE_EXT.includes(path.extname(d.name)) && !d.name.endsWith(".d.ts")
      ? [p]
      : [];
  });
}

/** Return the script portions of a file: frontmatter + <script> blocks for .astro. */
function scriptText(file, text) {
  if (!file.endsWith(".astro")) return text;
  const fm = text.match(/^\s*---\r?\n([\s\S]*?)\r?\n---/);
  const scripts = [
    ...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g),
  ].map((m) => m[1]);
  return [fm?.[1] ?? "", ...scripts].join("\n");
}

const IMPORT_RE =
  /(?:import|export)\s+(?:type\s+)?(?:[\w*{}\s,$]+?\s+from\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;

/** Resolve a relative specifier to a file under srcDir, or null. */
function resolveSpec(fromFile, spec) {
  if (!spec.startsWith(".")) return null;
  const base = path.resolve(path.dirname(fromFile), spec.split("?")[0]);
  for (const ext of RESOLVE_EXT) {
    const cand = base + ext;
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return cand;
  }
  for (const ext of CODE_EXT) {
    const cand = path.join(base, "index" + ext);
    if (fs.existsSync(cand)) return cand;
  }
  return null;
}

const files = walk(srcDir);
const rel = (f) => path.relative(srcDir, f);
const nodes = new Map(
  files.map((f) => [rel(f), { out: new Set(), in: new Set(), lines: 0 }]),
);
const islands = [];
const external = new Map();

for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  const id = rel(file);
  nodes.get(id).lines = text.split("\n").length;
  const code = scriptText(file, text);
  const localNames = new Map(); // default-import name -> resolved id (for islands)

  for (const m of code.matchAll(IMPORT_RE)) {
    const spec = m[1] ?? m[2];
    if (!spec.startsWith(".")) {
      const pkg = spec.startsWith("@")
        ? spec.split("/").slice(0, 2).join("/")
        : spec.split("/")[0];
      external.set(pkg, (external.get(pkg) ?? 0) + 1);
      continue;
    }
    const target = resolveSpec(file, spec);
    if (!target) continue;
    const tid = rel(target);
    if (!nodes.has(tid)) continue; // assets, css, md
    nodes.get(id).out.add(tid);
    nodes.get(tid).in.add(id);
    const nameMatch = m[0].match(/import\s+(\w+)/);
    if (nameMatch) localNames.set(nameMatch[1], tid);
  }

  if (file.endsWith(".astro")) {
    for (const m of text.matchAll(/<([A-Z][\w.]*)\b([^>]*?)\bclient:(\w+)/g)) {
      islands.push({
        in: id,
        component: m[1],
        target: localNames.get(m[1]) ?? null,
        directive: m[3],
      });
    }
  }
}

// Entry points: routes, content config, middleware. Tests are entry points for
// reachability purposes but are excluded from fan-in counts.
const isEntry = (id) =>
  id.startsWith("pages/") ||
  /^content\.config\.|^middleware\.|^env\.d\.ts/.test(id) ||
  isTest(id);

// Reachability from entry points.
const reachable = new Set();
const stack = [...nodes.keys()].filter(isEntry);
while (stack.length) {
  const n = stack.pop();
  if (reachable.has(n)) continue;
  reachable.add(n);
  nodes.get(n).out.forEach((t) => stack.push(t));
}

// Cycle detection (Tarjan SCC).
let index = 0;
const idx = new Map(),
  low = new Map(),
  onStack = new Set(),
  st = [],
  cycles = [];
function strong(v) {
  idx.set(v, index);
  low.set(v, index);
  index++;
  st.push(v);
  onStack.add(v);
  for (const w of nodes.get(v).out) {
    if (!idx.has(w)) {
      strong(w);
      low.set(v, Math.min(low.get(v), low.get(w)));
    } else if (onStack.has(w)) low.set(v, Math.min(low.get(v), idx.get(w)));
  }
  if (low.get(v) === idx.get(v)) {
    const comp = [];
    let w;
    do {
      w = st.pop();
      onStack.delete(w);
      comp.push(w);
    } while (w !== v);
    if (comp.length > 1) cycles.push(comp);
  }
}
for (const v of nodes.keys()) if (!idx.has(v)) strong(v);

const layer = (id) => id.split("/")[0].replace(/\.\w+$/, "");
const rows = [...nodes.entries()].map(([id, n]) => ({
  id,
  layer: layer(id),
  lines: n.lines,
  fanIn: [...n.in].filter((f) => !isTest(f)).length,
  fanOut: n.out.size,
  test: isTest(id),
  reachable: reachable.has(id),
}));

const unreachable = rows.filter((r) => !r.reachable && !r.test);
const hubs = rows
  .filter((r) => !r.test)
  .sort((a, b) => b.fanIn * b.fanOut - a.fanIn * a.fanOut || b.fanIn - a.fanIn)
  .slice(0, 10);

// Layer rule violations: lower layers must not import upward.
const RANK = {
  pages: 0,
  layouts: 1,
  components: 2,
  content: 3,
  lib: 4,
  data: 4,
  config: 4,
  utils: 4,
};
// Libraries (from review.config.json) are portable packages: any layer may
// import into one, but a library must not import outside its own directory.
const violations = [];
const libraryEscapes = [];
for (const [id, n] of nodes) {
  if (isTest(id)) continue;
  for (const t of n.out) {
    const fromLib = libraryOf(id);
    if (fromLib) {
      if (libraryOf(t) !== fromLib) libraryEscapes.push(`${id} → ${t}`);
      continue;
    }
    if (libraryOf(t)) continue;
    const a = RANK[layer(id)],
      b = RANK[layer(t)];
    if (a !== undefined && b !== undefined && b < a)
      violations.push(`${id} → ${t}`);
  }
}

fs.writeFileSync(
  path.join(outDir, "graph.json"),
  JSON.stringify(
    {
      rows,
      islands,
      cycles,
      violations,
      libraries,
      libraryEscapes,
      external: Object.fromEntries(external),
    },
    null,
    2,
  ),
);

const dot = [
  "digraph G {",
  "  rankdir=TB; node [shape=box, fontsize=10];",
  ...Object.keys(RANK).map(
    (l) =>
      `  subgraph cluster_${l} { label="${l}"; ${rows
        .filter((r) => r.layer === l && !r.test)
        .map((r) => `"${r.id}"${r.reachable ? "" : " [color=red]"}`)
        .join("; ")} }`,
  ),
  ...[...nodes.entries()].flatMap(([id, n]) =>
    isTest(id) ? [] : [...n.out].map((t) => `  "${id}" -> "${t}";`),
  ),
  "}",
].join("\n");
fs.writeFileSync(path.join(outDir, "graph.dot"), dot);

const table = (rs) =>
  ["| File | Layer | Lines | Fan-in | Fan-out |", "|---|---|---:|---:|---:|"]
    .concat(
      rs.map(
        (r) =>
          `| \`${r.id}\` | ${r.layer} | ${r.lines} | ${r.fanIn} | ${r.fanOut} |`,
      ),
    )
    .join("\n");

const md = `# Import graph (Astro-aware)

- Files: ${rows.length} (${rows.filter((r) => r.test).length} tests)
- Cycles: ${cycles.length}${cycles.map((c) => `\n  - ${c.join(" ↔ ")}`).join("")}
- Unreachable from any page/test: ${unreachable.length}${unreachable.map((r) => `\n  - \`${r.id}\``).join("")}
- Layer violations (lower layer importing a higher one): ${violations.length}${violations.map((v) => `\n  - \`${v}\``).join("")}
- Libraries: ${libraries.length ? libraries.map((l) => `\`${l}\``).join(", ") : "none configured"}; imports escaping a library: ${libraryEscapes.length}${libraryEscapes.map((v) => `\n  - \`${v}\``).join("")}

## Hubs (highest fan-in × fan-out)

${table(hubs)}

## React islands (\`client:*\`)

${islands.length} hydrated usages. Static-looking components hydrated with \`client:load\` ship React for no benefit.

| Component | Directive | Usages | Used in |
|---|---|---:|---|
${Object.values(
  islands.reduce((acc, i) => {
    const k = `${i.target ?? i.component}|${i.directive}`;
    acc[k] ??= {
      name: i.target ?? i.component,
      directive: i.directive,
      uses: [],
    };
    acc[k].uses.push(i.in);
    return acc;
  }, {}),
)
  .sort((a, b) => b.uses.length - a.uses.length)
  .map(
    (g) =>
      `| \`${g.name}\` | ${g.directive} | ${g.uses.length} | ${[...new Set(g.uses)].map((u) => `\`${u}\``).join(", ")} |`,
  )
  .join("\n")}

## External packages by import count

${[...external.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([p, c]) => `- ${p}: ${c}`)
  .join("\n")}
`;
fs.writeFileSync(path.join(outDir, "graph.md"), md);
console.log(md);
