# Code Review — YYYY-MM-DD

**Commit reviewed:** `<sha>` on `<branch>`
**Mode:** Review (`--full` <ran | skipped: reason>)
**Reviewer:** astro-code-review skill, with <person>

## Summary

<2–3 sentences: overall health, the single most important finding, and what changed since last review.>

## Architecture

### Intended (from CLAUDE.md)

<One short paragraph or bullet list.>

### Actual (drafted by AI from the import graph; verify)

```mermaid
flowchart TB
  subgraph pages
  end
  subgraph layouts
  end
  subgraph components
  end
  subgraph data_lib["data / lib / content"]
  end
```

### Top 3 mismatches

1. ...
2. ...
3. ...

## Top 5 findings

| #   | Finding | File(s)     | Severity | Evidence      | Churn / AI-involved | Why it matters | Status |
| --- | ------- | ----------- | -------- | ------------- | ------------------- | -------------- | ------ |
| 1   | ...     | `path:line` | High     | tool or check | N commits / N%      | ...            | Open   |

## Quick wins

Low-risk changes that are not top 5 but should be cleaned up.

- [ ] ...

## Ownership

- Human authors (after identity merging): ...
- Commits with AI involvement (12 months): ...
- Hotspot most at risk: <the lab's one-sentence template>

## Tool output summary

| Tool           | Result                                                                   |
| -------------- | ------------------------------------------------------------------------ |
| Import graph   | N files, N cycles, N unreachable, N layer violations, N hydrated islands |
| knip           | N unused files, N unused exports, N unused deps                          |
| jscpd          | N clones, N% duplicated lines, largest N lines                           |
| Sizes          | top 3 with line counts                                                   |
| Astro rules    | raw img N, `any` N (+N in tests), inline style N, client:load N          |
| astro check    | N errors / N warnings                                                    |
| Build          | pass / fail                                                              |
| Internal links | N broken of N scanned                                                    |

Skipped or failed tools: <list, with reason>

## Since last review

<"First review." or: resolved / still open / new.>

## What we'd fix first, and why

<2–3 sentences.>

## Lessons ("Next time, we will ___")

1. ...
2. ...
3. ...
