# Dependency Upgrade Plan — December 2026

**Status:** ✅ All phases done (2026-12-05). TypeScript 7 deferred; see below.
**Assessed:** 2026-12-03
**Previous round:** [dependency-upgrade-2026-09.md](./dependency-upgrade-2026-09.md)

## TL;DR

The site is in better shape than it looks. The lockfile already has **Astro 7.4.14, which
is current**. Vite 8.4.1 and Vitest 5.1.2 are current too, and `npm audit` reports
**0 vulnerabilities**. What's actually out of date:

1. **React 18 → 19**, which brings `@astrojs/react` 6 → 7 and `framer-motion` 11 → 14
   with it. A trial upgrade passed: `astro check`, all 70 tests and all 61 pages built.
2. **`prettier-plugin-astro` 0.14 → 1.1.2.** The September inline-whitespace blocker is
   **fixed** in 1.1.2 when paired with `astroCompressHTML: true`. Rendered text matched
   the current build on all 61 pages.
3. **Patch and minor bumps** to Astro integrations, Tailwind, Playwright, jsdom 31 and
   others.
4. **CI tooling.** The GitHub Actions are pinned to 2024-era versions, and Node 26 is now
   the Active LTS.

**Hold:** TypeScript 7. `astro check` refuses to run on it (details below).

## Outcome

| Area                     | Before                             | After                                  |
| ------------------------ | ---------------------------------- | -------------------------------------- |
| Node (CI, `.nvmrc`)      | 24                                 | **26 LTS** (`engines` still `>=24`)    |
| GitHub Actions           | checkout v4.2.0, setup-node v4.1.0 | checkout v7.0.1, setup-node v7.2.0     |
| React                    | 18.3.1                             | **19.3.1**                             |
| `@astrojs/react`         | 6.0.6                              | **7.1.9**                              |
| `framer-motion`          | 11.18.2                            | **15.0.1**                             |
| `prettier-plugin-astro`  | 0.14.1 (held)                      | **1.1.2**                              |
| jsdom / jest-dom         | 30 / 6.9                           | 31 / 8.0                               |
| Astro, Vite, Vitest      | 7.4.14, 8.4.1, 5.1.2               | unchanged (already current)            |
| TypeScript               | 6.0.3                              | 6.0.3 (**7 blocked** by `astro check`) |
| Installed packages       | 673                                | 516 (mostly the Lighthouse removal)    |
| Bugs fixed along the way | —                                  | 3 (see Phases 1–2)                     |

The three bugs:

- Reduced-motion hydration failure on both timeline pages.
- Flaky lazy-image e2e assertion.
- `webServer` start-up when an AI agent runs e2e.

Curly opening quotes were also corrected on 2 pages by the Markdown pipeline bump.

## Baseline (before any change)

| Check              | Result                             |
| ------------------ | ---------------------------------- |
| `npm ci`           | ✅ 673 packages                    |
| `npm audit`        | ✅ 0 vulnerabilities               |
| `npx astro check`  | ✅ 0 errors / 0 warnings / 0 hints |
| `npm run test:run` | ✅ 15 files, 70 tests              |
| `npm run build`    | ✅ 61 pages                        |
| `npm run test:e2e` | not run in this assessment         |

## Inventory

Lock = the version currently resolved in `package-lock.json`.

### Runtime dependencies

| Package                                                     | Lock    | Latest      | Gap      | Action                                      |
| ----------------------------------------------------------- | ------- | ----------- | -------- | ------------------------------------------- |
| `astro`                                                     | 7.4.14  | 7.4.14      | —        | Raise floor in `package.json` from `^7.3.3` |
| `@astrojs/markdown-remark`                                  | 7.3.1   | 7.3.10      | patch    | Phase 1                                     |
| `@astrojs/react`                                            | 6.0.6   | **7.1.9**   | major    | Phase 2 (with React 19)                     |
| `@astrojs/rss`                                              | 4.0.19  | 4.0.20      | patch    | Phase 1                                     |
| `@astrojs/sitemap`                                          | 3.7.4   | 3.7.7       | patch    | Phase 1                                     |
| `tailwindcss`, `@tailwindcss/vite`                          | 4.3.3   | 4.3.5       | patch    | Phase 1                                     |
| `react`, `react-dom`                                        | 18.3.1  | **19.3.1**  | major    | Phase 2                                     |
| `framer-motion`                                             | 11.18.2 | **14.14.0** | 3 majors | Phase 2. Consider renaming to `motion`      |
| `@fortawesome/*`, `@fontsource/*`, `astro-seo`, `reveal.js` | —       | current     | —        | None                                        |

### Dev dependencies

| Package                    | Lock    | Latest      | Gap   | Action                               |
| -------------------------- | ------- | ----------- | ----- | ------------------------------------ |
| `typescript`               | 6.0.3   | **7.0.2**   | major | **Hold.** See below                  |
| `@astrojs/check`           | 0.9.10  | 0.9.12      | patch | Phase 1                              |
| `@types/react`, `-dom`     | 18.3.x  | 19.3.x      | major | Phase 2 (with React)                 |
| `prettier-plugin-astro`    | 0.14.1  | **1.1.2**   | major | Phase 3                              |
| `prettier`                 | 3.9.8   | 3.10.2      | minor | Phase 3                              |
| `jsdom`                    | 30.1.1  | 31.0.1      | major | Phase 1. Tests pass on 31            |
| `@playwright/test`         | 1.63.0  | 1.65.2      | minor | Phase 1. Reinstall browsers          |
| `lighthouse`               | 13.5.0  | 13.7.0      | minor | Phase 1, **or remove** (see cleanup) |
| `@types/node`              | 26.6.2  | latest 26.x | minor | Phase 1                              |
| `baseline-browser-mapping` | 2.11.25 | 2.11.42     | patch | Phase 1                              |
| `vitest`                   | 5.1.2   | 5.1.2       | —     | Raise floor from `^5.0.1`            |

### Transitive build tooling (comes from Astro, not pinned directly)

| Tool                   | Lock  | Notes                                          |
| ---------------------- | ----- | ---------------------------------------------- |
| Vite                   | 8.4.1 | Current. Astro 7.4 requires `^8.4.0`           |
| Rolldown               | 1.3.4 | Vite 8's bundler, replacing esbuild and Rollup |
| `@vitejs/plugin-react` | 5.2.0 | Moves to 6.x (Oxc JSX) with `@astrojs/react` 7 |
| Zod                    | 4.6.7 | Through `astro/zod`                            |

### Runtime and tooling

| Item                                     | Current                                     | Latest / recommended                                                        |
| ---------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------- |
| Node (`engines`, `.nvmrc`, CI)           | `>=24`, `24`, `24`                          | **26.14.0 "Lithium" (Active LTS)**. 24.23.0 "Krypton" is in Maintenance LTS |
| npm                                      | whatever setup-node ships (11.x on Node 24) | 12.2.3 (optional)                                                           |
| `actions/checkout`                       | `v4.2.0`                                    | Newer majors exist. Verify the current one                                  |
| `actions/setup-node`                     | `v4.1.0`                                    | Newer majors exist. Verify the current one                                  |
| `FirebaseExtended/action-hosting-deploy` | `v0` (floating)                             | Fine, but consider pinning a SHA                                            |

Astro 7.4 and `@astrojs/react` 7.1 both require **Node ≥ 22.23.4**. CI's Node 24 meets
that. A dev machine still on an older 22.x patch does not.

## Blocker: TypeScript 7

Trial result:

```
[ERROR] [check] astro check does not currently support TypeScript 7.0.
To continue using astro check, install TypeScript 6 instead.
astro check will be deprecated in a future Astro release. Experimental support for
type-checking Astro files with TypeScript 7.1+ is available through
@astrojs/ts-content-mapper.
```

`@astrojs/check@0.9.12` peers on `typescript: ^5 || ^6`. CI runs `npx astro check`, so
TypeScript 7 would break CI.

**Decision:** stay on `typescript@^6`. Track `@astrojs/ts-content-mapper` and revisit when
TS 7.1 ships and the mapper is out of experimental. Plan that as its own change, because
it replaces the type-check step in `ci.yml` and the `ci` script.

## Trial results

Each trial ran on a throwaway install and was then reverted.

| Trial                                                                                                                      | `astro check` | Tests | Build       |
| -------------------------------------------------------------------------------------------------------------------------- | ------------- | ----- | ----------- |
| React 19 + `@types/react` 19 + `@astrojs/react` 7 + `framer-motion` 14                                                     | ✅ 0/0/0      | ✅ 70 | ✅ 61 pages |
| + `@astrojs/check` 0.9.12, Playwright 1.65, jsdom 31, Prettier 3.10, plugin 1.1.2, lighthouse, `@types/node`, `npm update` | ✅ 0/0/0      | ✅ 70 | ✅          |
| + TypeScript 7                                                                                                             | ❌ refused    | —     | —           |

### `prettier-plugin-astro` 1.1.2: whitespace re-test

In September the 1.0.1 plugin was held back because it moved punctuation after `</a>`
onto a new line ("Envorso **,** and"). This time I ran the formatter over every `.astro`
file and compared against the current build:

| Plugin | Prettier option           | Files reformatted | Rendered `innerText`, 61 pages | Routes    |
| ------ | ------------------------- | ----------------- | ------------------------------ | --------- |
| 1.1.2  | `astroCompressHTML: true` | 23                | **0 pages differ** ✅          | identical |
| 1.1.2  | (unset)                   | 25                | spot-checked only              | —         |

The 1.0.0 changelog says to set `astroCompressHTML` to match the `compressHTML` value in
`astro.config.mjs`, which is `true` here. **Use that setting.** The test compared
Chromium `document.body.innerText`, the method from step 2 of the September
verification.

## Upgrade plan

Ship each phase as its own PR so a regression points at one cause. Every phase uses the
same gate:

- **Gate:** `npm run ci`, `npm run build`, `npm run test:e2e`, plus the route-parity and
  `innerText` diffs from the
  [September verification method](./dependency-upgrade-2026-09.md#verification-method).
  Phases 2 and 3 also need the visual sweep.

### Phase 0: Runtime and CI ✅ done 2026-12-05

- [x] `actions/checkout` v4.2.0 → **v7.0.1** and `actions/setup-node` v4.1.0 → **v7.2.0**
      in all three workflows. Both run on the Node 24 Actions runtime.
  - checkout v7 blocks checking out **fork** PRs under `pull_request_target` and
    `workflow_run`. `deploy-staging.yml` uses `workflow_run`, but it only runs for
    same-repo pushes to `main` (`workflow_run.event == 'push'`), so it isn't affected.
  - Added `persist-credentials: false` to every checkout. No job pushes to git, so the
    token no longer stays in `.git/config` for later steps (`npm ci` runs package
    scripts).
  - setup-node 5+ turns on npm caching automatically when `package.json` has a
    `packageManager` field. This repo has none, and the explicit `cache: npm` stays.
- [x] `FirebaseExtended/action-hosting-deploy` floating `@v0` → pinned **`@v0.11.0`**,
      the release that moved its runtime to Node 24.
- [x] Node 24 → **26 LTS** in `.nvmrc`, `.node-version` and `node-version:` in the three
      workflows. `engines.node` stays `">=24"`, so machines on Node 24 still work.
- [x] Verified on Node 26.14.0 / npm 11.21.3:
  - `npm ci` and `npm audit` (0 vulnerabilities)
  - `astro check` (0/0/0)
  - 70 unit tests
  - build (61 pages)
  - 9 e2e tests

  The lockfile did not change.

- [ ] Optional, not done: npm 12. It needs Node `^22.22.2 || ^24.15.0 || >=26`. Only
      adopt it if you also pin it, with a `packageManager` field or a step in CI, so
      lockfiles don't churn between machines.

**Found during verification:** the first `npm run test:e2e` failed with "Process from
config.webServer exited early". This only happens when an AI coding agent runs the tests.
See Phase 1 for the cause and fix.

### Phase 1: Safe bumps ✅ done 2026-12-05

| Package                            | Before  | After                                      |
| ---------------------------------- | ------- | ------------------------------------------ |
| `astro` (manifest floor)           | ^7.3.3  | ^7.4.14                                    |
| `@astrojs/markdown-remark`         | 7.3.1   | 7.3.10                                     |
| `@astrojs/rss`                     | 4.0.19  | 4.0.20                                     |
| `@astrojs/sitemap`                 | 3.7.4   | 3.7.7                                      |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.3   | 4.3.5                                      |
| `@astrojs/check`                   | 0.9.10  | 0.9.12                                     |
| `@playwright/test`                 | 1.63.0  | 1.65.2                                     |
| `jsdom`                            | 30.1.1  | 31.0.1                                     |
| `@testing-library/jest-dom`        | 6.9.1   | **8.0.0** (new major since the assessment) |
| `@testing-library/user-event`      | 14.6.1  | 14.6.14                                    |
| `@types/node`                      | 26.6.2  | 26.6.11                                    |
| `baseline-browser-mapping`         | 2.11.25 | 2.11.42                                    |
| `lighthouse`                       | 13.5.0  | 13.7.0                                     |
| `prettier`                         | 3.9.8   | 3.10.2                                     |
| `vitest` (manifest floor)          | ^5.0.1  | ^5.1.2                                     |

- [x] **jest-dom 8** (released 2026-11-19) peers on `vitest >=5 <6` and still exports
      `@testing-library/jest-dom/vitest`, which `test/setup.ts` imports. No changes were
      needed.
- [x] **Rendered-text diff** against the pre-upgrade build, all 61 pages:
  - Routes are identical.
  - 2 pages differ, in 4 lines. Each one is a **fix**: a quote that opens a line or
    table cell used to render as a closing curly quote (”Cannot find module”) and now
    renders correctly (“Cannot find module”). The change comes from the Markdown
    pipeline bump.
  - Affected pages: `/course-materials/template-react-typescript-project/` and
    `/writing/2025-27-05-vitetest-with-copilot/`.
- [x] Gate on Node 26:
  - `npm ci` and `npm audit` (0 vulnerabilities)
  - `astro check` (0/0/0)
  - 70 unit tests
  - build (61 pages)
  - 9/9 e2e, three times in a row, each on a fresh dev server
- [x] **e2e fix 1: `webServer` exited early.**
  - Cause: since Astro 7, `astro dev` moves itself to a background process when it
    detects an AI coding agent (`isRunByAgent()`, which reads agent environment
    variables). Playwright sees the original process exit and reports a failure.
  - Not affected: humans and CI. Without those variables the server stays in the
    foreground.
  - Fix: `playwright.config.ts` now runs `npm run dev -- --ignore-lock`, which keeps
    the server in the foreground in every environment.
- [x] **e2e fix 2: flaky lazy-image check.**
  - The problem: `e2e/writing-images.spec.ts` read `naturalWidth` once on
    `loading="lazy"` card images without scrolling to them. Chrome only loads lazy
    images near the viewport, so whether the 15th card's image had loaded (with the
    Dec 3 Lean Educator post added) depended on timing. It failed the same way on
    Playwright 1.63, so the version bump wasn't the cause.
  - The fix: the test now scrolls each image into view and waits for
    `naturalWidth > 0`. The assertion is unchanged.
- [x] **Run `npx playwright install chromium` after pulling.** Playwright 1.65 uses a
      newer Chromium build. The verification sandbox couldn't download it (blocked
      network), so e2e ran on an already-installed Chromium, build 1243.

### Phase 2: React 19 ✅ done 2026-12-05

| Package                             | Before  | After      |
| ----------------------------------- | ------- | ---------- |
| `react`, `react-dom`                | 18.3.1  | **19.3.1** |
| `@types/react`, `@types/react-dom`  | 18.3.x  | 19.3.x     |
| `@astrojs/react`                    | 6.0.6   | **7.1.9**  |
| `@vitejs/plugin-react` (transitive) | 5.2.0   | 6.3.1      |
| `framer-motion`                     | 11.18.2 | **15.0.1** |

- [x] **No code changes were needed for the upgrade itself.**
  - The relevant framer-motion breaking changes, 12 → 15:
    - v12 changed gesture callback arguments. `onHoverStart` and `onHoverEnd` here
      ignore their arguments.
    - v13 dropped automatic `@emotion/is-prop-valid` filtering, which nothing here
      relies on.
    - v15 renders a mount-time `opacity: 0` as `0.001` and makes exiting
      `AnimatePresence` children `inert`.
  - `React.FC` and the timeline types compile unchanged.
- [x] **Kept the `framer-motion` package name.** I did not rename to `motion`.
  - Why: the timeline is copied into `autosoft-workspace` (`libs/timeline`), which
    imports `framer-motion`. Renaming here would make the copies differ by more than
    their datasets.
  - When: make the rename at
    [timeline Stage 3](../timeline/make-generic/overview.md), when the package declares
    its peer dependencies.
- [x] **Fixed a hydration bug that already existed: the timeline with reduced motion
      on.**
  - Symptom: on both timeline pages, a visitor with `prefers-reduced-motion` triggered
    React error #418. React 18 logged about 70 of them plus #423 and threw away the
    server HTML for the whole island.
  - Cause: framer-motion's `useReducedMotion()` returns `null` during SSR and `true`
    in the browser, so `InteractiveTimeline`'s pulse rings were in the server HTML but
    not in the first client render.
  - Fix: the new `useReducedMotionAfterHydration()` hook in
    `src/components/timeline/` reports `false` until the island has hydrated, then
    switches to the visitor's real preference.
  - Regression test: `InteractiveTimeline.test.tsx` renders server HTML and hydrates it
    with reduced motion on. It fails without the fix.
- [x] Verification on Node 26, React 18 build vs React 19 build:
  - `npm audit` 0, `astro check` 0/0/0, 73 unit tests (3 new), 61 pages, e2e 9/9 (×2).
  - Rendered `innerText` is identical on all 61 pages.
  - **Full-page screenshots are pixel-identical** on all 61 pages (reduced motion on,
    so animation phase doesn't add noise).
  - Console sweep of all 61 pages: no React errors or hydration warnings on React 19.
    The only console output is an external embed on the book-review post, which the
    sandbox blocks, and it appears on both builds.
  - Timeline interaction checked with motion on and off, on both builds:
    - Selecting and deselecting a dot.
    - The detail panel enter and exit animations.
    - The category filter (20 → 16 dots).
    - The era filter, which scrolls to the same offset on both builds.
    - Expanding and collapsing in list view.
    - 14 animated pulse rings with motion on and 0 with reduced motion, on both
      builds.
  - framer-motion 15 runs the pulse as native browser animations instead of rewriting
    inline `transform` every frame.
- [x] Left the React Compiler off. `oxc-transform-react` is only needed if you opt in
      with `react({ compiler: true })`.
- [x] Closes the September open item "Consider React 19".

### Phase 3: Formatter ✅ done 2026-12-05

`prettier-plugin-astro` 0.14.1 → **1.1.2**, with `astroCompressHTML: true` in
`.prettierrc.json`. That matches `compressHTML: true`, and `astro.config.mjs` now has a
comment saying to keep the two in sync.

- [x] Formatted with `prettier --write "**/*.astro"`, **not** `npm run format`.
  - Why: the full script also formats Markdown content, which would mix unrelated
    changes into the diff. The September doc notes it isn't idempotent on one course
    file.
  - Baseline: every `.astro` file passed `prettier --check` on 0.14.1, so every change
    in the reformat comes from the plugin upgrade.
- [x] The result is **idempotent**: a second pass changes nothing.
- [x] Split into separate commits:
  - the dependency and config change;
  - a pure, mechanical reformat of 23 `.astro` files (+535 / −602 lines);
  - `.git-blame-ignore-revs` listing the reformat. Merge the PR with a merge commit,
    not a squash, so the hash still matches on `main`.
- [x] Verification against the Phase 2 build:
  - Routes and files are identical.
  - Rendered `innerText` is identical on all 61 pages.
  - Full-page screenshots are pixel-identical on all 61 pages.
  - No new console output.
- [x] Only **3 built HTML files changed at the byte level**: `/`, `/about` and
      `/consulting`, the same pages that broke in September. Every change is prose
      re-wrapping, where a line break moves between two words and renders as the same
      single space.
  - The September failure cases are now correct: `Envorso</a>, where` keeps the
    comma attached, and `through⏎<a>` collapses to `through <a>`.
  - The one break that now follows `</a>` comes before a word (`</a>⏎in Ghana`), so
    it renders exactly as before.
- [x] Closes the September open item "Re-test `prettier-plugin-astro` 1.0.x".

### Phase 4: Cleanup ✅ done 2026-12-05

- [x] **Removed `lighthouse` and `chrome-launcher`.**
  - Why: no script, test or config used them. The only mention is the old
    Gatsby-migration checklist in `prompts/`.
  - Saving: 46 packages and about 84 MB of `node_modules`.
  - For an occasional audit, `npx lighthouse <url>` still works without a permanent
    dev dependency.
- [x] **Kept the `postcss-selector-parser` override.** It's still required.
  - Without it, `npm audit` reports a moderate advisory
    ([GHSA-rj75-hqrm-r3gf](https://github.com/advisories/GHSA-rj75-hqrm-r3gf): CPU
    exhaustion through quadratic selector parsing, fixed in 6.1.5).
  - `@tailwindcss/typography` 0.5.20 is still the latest release and still pins
    exactly 6.0.10. The CI audit gate fails on moderate.
  - Built CSS is byte-identical with and without the override.
  - Revisit when typography ships a release that drops the pin.
- [x] **Untracked `build_output.log` and `.ralph_errors.log`.** Both are generated:
      `scripts/ralph.sh` overwrites the second on every run. Added `build_output.log`
      to `.gitignore`. The local copies are kept.
- [x] Final gate from a clean `npm ci`:
  - audit 0, `astro check` 0/0/0, 73 tests, 61 pages, e2e 9/9.
  - The build is byte-identical to Phase 3 except the sitemaps' `<lastmod>`, which
    `astro.config.mjs` sets to the build time.

### Deferred (separate initiatives, not dependency bumps)

| Item                                         | Why deferred                                                  |
| -------------------------------------------- | ------------------------------------------------------------- |
| TypeScript 7 / `ts-content-mapper`           | `astro check` blocks it. Wait for TS 7.1 and a stable mapper  |
| React Compiler (`react({ compiler: true })`) | Opt-in perf experiment. Needs `oxc-transform-react`           |
| Sätteri Markdown                             | Already tracked in `docs/markdown/satteri-migration/audit.md` |
| Tailwind CSS-first `@theme` migration        | Already a September open item                                 |

## Risk summary

| Phase          | Risk       | Main thing that could go wrong                     | Caught by                      |
| -------------- | ---------- | -------------------------------------------------- | ------------------------------ |
| 0 Runtime / CI | Low        | Action input or default changes                    | CI run on the PR               |
| 1 Safe bumps   | Low        | Playwright browser mismatch                        | `test:e2e`                     |
| 2 React 19     | Medium     | Animation or hydration regressions in the timeline | Manual and visual checks       |
| 3 Formatter    | Low–medium | Whitespace in prose (the September bug)            | `innerText` diff (0 in trial)  |
| 4 Cleanup      | Low        | Removing the override changes prose CSS            | Visual check of a writing post |

Rough effort: Phases 0, 1 and 4 take under an hour each. Phase 2 takes about half a day,
mostly manual timeline testing. Phase 3 takes about an hour, plus the review diff.
