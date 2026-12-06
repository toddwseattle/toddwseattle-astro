---
name: astro-code-review
description: Architecture and code-quality review of this Astro + React + TypeScript site, adapted from the CS 394 "Architecture & Code Quality Review" lab. Collects evidence with Astro-aware tools (import graph, knip, jscpd, churn, human vs AI ownership, CLAUDE.md rule checks, build and link check), ranks the top 5 findings, and writes a dated review to docs/reviews/. Has an opt-in improve mode that fixes ranked findings one at a time. Use when asked to code review the site, review architecture, find code smells, dead code, duplication or hotspots, run the code review lab, or improve code quality.
author: Todd Warren
version: 1.0.0
keywords:
  - code-review
  - architecture
  - code-smells
  - static-analysis
  - knip
  - jscpd
  - bus-factor
  - astro
tags:
  - quality
  - review
  - workflow
---

# Astro Code Review

A repeatable version of the CS 394 code review lab, tuned for an Astro site where most of the code lives in `.astro` files that the lab's tools cannot see.

## Modes

- **Review (default).** Identify, rank and write up. Change no code: the lab's rule is "don't fix anything during the review." The only file written is the review document.
- **Improve (opt-in).** Only when the user asks to fix or improve, or names findings from a review. Fixes one finding per commit. See [Improve mode](#improve-mode).

If the request is ambiguous, run Review and offer Improve at the end.

## Required Context

Read before interpreting results:

1. `CLAUDE.md` for the architecture, routing constraints and non-obvious rules.
2. `references/checklist.md` (in this skill) for tool gotchas, known false positives and the Astro smell list.
3. The most recent file in `docs/reviews/`, if any, so this review can report what changed since then.

Read `.github/copilot-instructions.md` only when a finding concerns a rule it states.

## Review Workflow

### 1. Collect evidence

Run the collector into a scratch directory outside the repo:

```bash
bash .github/skills/astro-code-review/scripts/collect.sh <scratch-dir> --full
```

- `--full` adds `astro check`, a production build and an internal link check on `dist/`. It takes a few minutes; omit it for a quick pass and say so in the review.
- Tools come from `npx`; nothing is added to `package.json`.
- `review.config.json` (in this skill) declares **libraries**: self-contained directories such as `components/timeline`. The graph script exempts imports into them from the layer rule and instead reports imports that escape them; knip treats their `index.ts` as a public entry point. Add a directory here only when its own docs say it is portable.
- Each step writes `<name>.txt` and `<name>.exit`. A non-zero exit is recorded, not fatal: read the output before concluding a tool found problems.

Outputs: `meta.txt`, `graph.md` / `graph.json` / `graph.dot` (and `repo-deps.svg` if Graphviz is installed), `knip.txt`, `jscpd.txt`, `sizes.txt`, `churn.txt`, `authors.txt`, `ownership.md`, `astro-rules.md`, `untested-components.txt`, and with `--full` `astro-check.txt`, `build.txt`, `links.txt`.

### 2. Architecture: intended vs actual

1. From `CLAUDE.md`, sketch the **intended** layering: pages → layouts → components → content collections / data / lib.
2. From `graph.md`, describe the **actual** structure: hubs (high fan-in × fan-out), unreachable files, layer violations, cycles, and the React islands table.
3. Draw the actual architecture as a Mermaid `flowchart TB` with one subgraph per layer, showing representative nodes and every layer-violating edge. Label it **"Drafted by AI from the import graph; verify"**. The lab's rule is that people draw the diagram; this one is a starting point for that conversation, not a substitute.
4. Record the **three biggest mismatches** between intended and actual. These become the first candidate findings.

### 3. Interpret each tool

Work through the outputs with `references/checklist.md` open. For each candidate finding note **file:line**, **severity** (high / medium / low) and **one sentence**. Discard known false positives explicitly ("knip flags X; it is used by Y") rather than silently.

### 4. Complexity smells

Pick the 2–3 largest files in `sizes.txt` (data files are already excluded). Read each and list:

- distinct responsibilities (more than ~3 means it should be split)
- functions over 40 lines, or nesting deeper than 3 levels
- the React and Astro smells in `references/checklist.md` that apply

### 5. Ownership overlay

From `authors.txt` and `ownership.md`:

- Note duplicate identities (same person, different emails). If there is no `.mailmap`, that is a finding (low), and the per-person numbers are understated.
- This repo has one human author, so the interesting signal is **AI involvement** on hotspots: a hotspot file that is mostly AI-assisted and has no tests is a file nobody has fully reasoned through. Apply the lab's template: _"`<file>` is `<N>`% AI-involved, changed `<N>` times, imported by `<N>` files — if it breaks, the context for why it is shaped this way is in agent transcripts, not in anyone's head."_

### 6. Rank the top 5

Cut candidates to five, ranked by the lab's rubric:

1. **Blast radius**: fan-in from `graph.md`, or "every page" for layouts and shared islands.
2. **Change frequency**: `churn.txt`.
3. **Concentration**: ownership / AI involvement, and whether tests exist.
4. **Fix cost**: a 10-minute deletion or a 2-day rewrite.

Hot + smelly + untested goes first. Cheap, safe deletions (unused files) belong in "quick wins," not the top 5, unless they cause real confusion.

### 7. Write the review

Write `docs/reviews/YYYY-MM-DD.md` (today's date; add `-2` if one exists) from `references/review-template.md`. Requirements:

- Commit SHA from `meta.txt`; say whether `--full` ran.
- Every finding cites `file:line` and the tool or check that found it.
- If a previous review exists, fill in "Since last review": findings resolved, still open, new.
- Use Markdown tables and a Mermaid diagram; no images that need a build step.

Then give the user a short chat summary: the top 5 in one line each, and ask which (if any) to fix in Improve mode. Commit the review with the `/commit` skill: `(docs): add code review YYYY-MM-DD`.

## Improve Mode

For each finding the user picks, in rank order:

1. Restate the finding and the intended change in one or two sentences before editing.
2. Make the smallest change that resolves it. Follow `CLAUDE.md`: Astro-first decision tree, Tailwind only, `<Image />` for images, no `any`, `import type`.
3. **Never change a public URL.** Slugs, routes and `firebase.json` redirects are preserved; a redirect fix adds a rule, it does not rename a page.
4. Protect the change with a test where one is meaningful. Use the `qa-site-coverage` skill to decide unit vs e2e.
5. Validate: `npm run test:run`; plus `npx astro check && npm run build` if Astro files, content config, routes or images changed; plus `npx playwright test <spec>` if a route or layout changed.
6. Commit that one finding alone with the `/commit` skill, e.g. `(refactor): hydrate static TitleSection without client:load`.
7. Update the finding's **Status** column in the review file to `Fixed in <sha>`.

Stop and ask before: deleting a file that knip flags but `docs/` or scripts mention; removing a dependency; any change touching more than ~5 files; anything in `firebase.json` or CI workflows.

## Completion Criteria

- Review mode: the review file exists, cites evidence for every finding, lists tools that were skipped or failed, and the chat summary offers Improve mode.
- Improve mode: each fix is its own commit with passing validation, and the review file's Status column is updated.
