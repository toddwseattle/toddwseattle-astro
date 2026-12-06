#!/usr/bin/env bash
# Collect static-analysis evidence for an astro-code-review run.
#
# Usage: bash .github/skills/astro-code-review/scripts/collect.sh [outDir] [--full]
#   outDir  where raw results go (default: a temp dir; never inside src/)
#   --full  also run `astro check`, a production build, and an internal link check
#
# Tools are fetched with npx on demand; nothing is added to package.json.
# Every step is best-effort: a failing tool is recorded, not fatal.

set -uo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO="$(git -C "$SKILL_DIR" rev-parse --show-toplevel)"
OUT="${1:-$(mktemp -d -t astro-review-XXXX)}"
FULL=false
for a in "$@"; do [[ "$a" == "--full" ]] && FULL=true; done
[[ "$OUT" == "--full" ]] && OUT="$(mktemp -d -t astro-review-XXXX)"
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
cd "$REPO"

# Generated data files are large by design; exclude them from hotspot ranking.
DATA_GLOB='src/data/'
AI_AUTHORS='Claude|Copilot|copilot|\[bot\]|Codex|Devin|Cursor'

step() { echo; echo "==> $1"; }
run() { # run <name> <cmd...> : capture output + exit code
  local name="$1"; shift
  "$@" >"$OUT/$name.txt" 2>&1
  echo "$?" >"$OUT/$name.exit"
  echo "    $name: exit $(cat "$OUT/$name.exit"), $(wc -l <"$OUT/$name.txt") lines"
}

step "Metadata"
{
  echo "commit: $(git rev-parse --short HEAD)"
  echo "branch: $(git rev-parse --abbrev-ref HEAD)"
  echo "date: $(date +%Y-%m-%d)"
  echo "astro files: $(find src -name '*.astro' | wc -l)"
  echo "ts/tsx files: $(find src \( -name '*.ts' -o -name '*.tsx' \) | wc -l)"
  echo "unit tests: $(find src test -name '*.test.ts*' 2>/dev/null | wc -l)"
  echo "e2e specs: $(find e2e -name '*.spec.ts' 2>/dev/null | wc -l)"
} | tee "$OUT/meta.txt"

step "Import graph (Astro-aware; replaces madge, which cannot read .astro imports)"
run graph node "$SKILL_DIR/scripts/astro-graph.mjs" src "$OUT" "$SKILL_DIR/review.config.json"
if command -v dot >/dev/null; then
  dot -Tsvg "$OUT/graph.dot" -o "$OUT/repo-deps.svg" && echo "    rendered repo-deps.svg"
else
  echo "    graphviz not installed; graph.dot written but not rendered"
fi

step "Dead code and dependencies (knip; successor to ts-prune, understands Astro)"
# The skill's own scripts are not imported by the site; a temp config ignores
# them without touching package.json or adding a knip config to the repo.
# Library index files (review.config.json) are public entry points, so their
# exports are API for other projects, not dead code.
node -e '
  const c = require(process.argv[1]);
  const entry = (c.libraries || []).map((l) => `src/${l}/index.{ts,tsx}`);
  console.log(JSON.stringify({ ignore: [".github/**"], entry: ["src/pages/**/*.{astro,ts}", "src/content.config.ts", ...entry] }));
' "$SKILL_DIR/review.config.json" >"$OUT/knip.config.json"
run knip npx -y knip --no-progress --no-exit-code --config "$OUT/knip.config.json"

step "Duplication (jscpd, with .astro mapped to markup so it is not skipped)"
run jscpd npx -y jscpd src --min-lines 5 --min-tokens 50 \
  --format "typescript,tsx,javascript,markup,css" --formats-exts "markup:astro" \
  --ignore "**/*.test.*,**/data/**" --reporters console
sed -i 's/\x1b\[[0-9;]*m//g' "$OUT/jscpd.txt"

step "Size hotspots (code only; $DATA_GLOB and tests excluded)"
find src \( -name '*.astro' -o -name '*.ts' -o -name '*.tsx' \) \
  ! -path "*$DATA_GLOB*" ! -name '*.test.*' ! -name '*.d.ts' -print0 \
  | xargs -0 wc -l | grep -v ' total$' | sort -rn | head -15 | tee "$OUT/sizes.txt"

step "Churn (commits touching each file, last 12 months, merges excluded)"
git log --since="12 months ago" --no-merges --format=format: --name-only -- src \
  | grep -v '^$' | grep -v "$DATA_GLOB" | sort | uniq -c | sort -rn \
  | while read -r n f; do [[ -f "$f" ]] && printf '%7d %s\n' "$n" "$f"; done \
  | head -15 | tee "$OUT/churn.txt"

step "Authorship (.mailmap-aware) and human vs AI share"
git shortlog -sne --no-merges HEAD | tee "$OUT/authors.txt"
[[ -f .mailmap ]] || echo "    NOTE: no .mailmap; duplicate identities above are not merged" | tee -a "$OUT/authors.txt"
# Per-file: commits, top human author share, and AI involvement (AI author
# OR an AI Co-Authored-By trailer), for the churn hotspots.
{
  echo "| File | Commits | Top author | Top share | AI-involved |"
  echo "|---|---:|---|---:|---:|"
  awk '{print $2}' "$OUT/churn.txt" | while read -r f; do
    log="$(git log --no-merges --follow --format='%aN%x09%(trailers:key=Co-authored-by,valueonly,separator=%x2C)' -- "$f")"
    total="$(echo "$log" | grep -c .)"
    [[ "$total" -gt 0 ]] || continue
    top="$(echo "$log" | cut -f1 | sort | uniq -c | sort -rn | head -1)"
    topn="$(echo "$top" | awk '{print $1}')"; topname="$(echo "$top" | sed -E 's/^ *[0-9]+ //')"
    ai="$(echo "$log" | grep -cE "$AI_AUTHORS")"
    printf '| `%s` | %s | %s | %s%% | %s%% |\n' "$f" "$total" "$topname" \
      "$((100 * topn / total))" "$((100 * ai / total))"
  done
} | tee "$OUT/ownership.md"
# Co-authored trailers count as AI assistance even when a human committed.
echo "commits with AI co-author trailer (12 mo): $(git log --since='12 months ago' --format=%B | grep -ciE "co-authored-by:.*($AI_AUTHORS)")" \
  | tee -a "$OUT/ownership.md"

step "Astro rule checks (from CLAUDE.md / copilot-instructions)"
{
  echo "## Raw <img> (should be <Image /> from astro:assets)"
  rg -n '<img\b' src --glob '*.{astro,tsx}' || echo "none"
  echo; echo "## Inline style attributes (Tailwind only)"
  rg -n 'style=\{?\{|style="' src --glob '*.{astro,tsx}' || echo "none"
  echo; echo "## CSS modules"
  rg -l '\.module\.css' src || echo "none"
  echo; echo "## Explicit any"
  rg -n ':\s*any\b|as any\b|<any>' src --glob '*.{ts,tsx,astro}' --glob '!*.test.*' || echo "none"
  echo "(in tests: $(rg -c ':\s*any\b|as any\b|<any>' src --glob '*.test.*' | awk -F: '{s+=$2} END {print s+0}'))"
  echo; echo "## Type-only imports missing 'import type' (heuristic: imported names ending in Props/Type)"
  rg -n '^import \{[^}]*\b\w+(Props|Type)\b[^}]*\} from' src --glob '*.{ts,tsx,astro}' | rg -v 'import type' || echo "none"
  echo; echo "## Browser globals in .astro frontmatter (runs at build time)"
  for f in $(rg -l '\b(window|document|localStorage|navigator)\.' src --glob '*.astro'); do
    awk -v f="$f" 'NR==1&&/^---/{fm=1;next} fm&&/^---/{exit} fm&&/\b(window|document|localStorage|navigator)\./{print f":"NR": "$0}' "$f"
  done
  echo; echo "## Deprecated content APIs (entry.render(), entry.slug, type: \"content\")"
  rg -n '\b(entry|post|item|doc|material|course)\.(render\(\)|slug\b)|type:\s*"content"' src --glob '*.{ts,astro}' || echo "none"
  echo; echo "## client:load usage (prefer client:visible / client:idle, or no directive for static UI)"
  rg -c 'client:load' src --glob '*.astro' || echo "none"
  echo; echo "## Year-based routes (forbidden)"
  find src/pages -path '*/20[0-9][0-9]*' || true
  echo; echo "## TODO / FIXME / HACK"
  rg -n 'TODO|FIXME|HACK|XXX' src || echo "none"
  echo; echo "## console.* left in source (tests excluded)"
  rg -n 'console\.(log|debug)' src --glob '!*.test.*' || echo "none"
} >"$OUT/astro-rules.md" 2>&1
grep -c '' "$OUT/astro-rules.md" | xargs -I{} echo "    astro-rules.md: {} lines"

step "Test files missing for React components"
for f in $(find src/components -name '*.tsx' ! -name '*.test.tsx'); do
  [[ -f "${f%.tsx}.test.tsx" ]] || echo "$f"
done | tee "$OUT/untested-components.txt"

if $FULL; then
  step "Type check (astro check)"
  run astro-check npx astro check
  step "Production build"
  run build npm run build
  step "Internal link check on dist/ (external links skipped; firebase.json redirects NOT applied)"
  run links npx -y linkinator ./dist --recurse \
    --skip 'https?://(?!localhost|127\.0\.0\.1)' --verbosity error
fi

echo
echo "Results in: $OUT"
