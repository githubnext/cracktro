---
name: Cracktro Slide Freshness
description: Re-verify the stalest Cracktro slides against evidence changes since their last verification and propose minimal factual corrections.
intent: Keep slide facts true as the code, docs, config and data they describe evolve, without regenerating slides.
# Template: copy to .github/workflows/cracktro-slide-freshness.md, adjust the paths marked
# "Layout:" to match .github/cracktro.md, pin the skill release, then run `gh aw compile`.
on:
  schedule: weekly
  workflow_dispatch:
    inputs:
      budget:
        description: Maximum number of slides to review in this run
        required: false
        default: "3"
      threshold:
        description: Minimum staleness score (0-1) for a slide to be selected
        required: false
        default: "0.3"
  skip-if-match: 'is:pr is:open in:title "[freshness] "'
concurrency:
  group: cracktro-slide-freshness
  cancel-in-progress: false
  job-discriminator: ${{ github.run_id }}
permissions:
  contents: read
  pull-requests: read
  copilot-requests: write # Token-based Copilot inference; remove to use COPILOT_GITHUB_TOKEN.
timeout-minutes: 30
checkout:
  fetch-depth: 0 # Staleness diffs against each slide's verified revision; shallow history scores 1.0.
network:
  allowed: [defaults, node]
steps:
  - name: Install pinned Cracktro skill
    env:
      GH_TOKEN: ${{ github.token }}
    run: |
      # Pin a reviewed immutable release tag.
      gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z \
        --agent universal --scope project --force </dev/null
  - name: Select stale slides
    env:
      BUDGET: ${{ github.event.inputs.budget || '3' }}
      THRESHOLD: ${{ github.event.inputs.threshold || '0.3' }}
    run: |
      mkdir -p /tmp/gh-aw/freshness
      node .agents/skills/cracktro/staleness/staleness.mjs select \
        --budget "$BUDGET" --threshold "$THRESHOLD" --json > /tmp/gh-aw/freshness/selection.json
      node .agents/skills/cracktro/staleness/staleness.mjs score > /tmp/gh-aw/freshness/scores.md
tools:
  edit:
  bash:
    - "node .agents/skills/cracktro/staleness/staleness.mjs:*"
    - "node .agents/skills/cracktro/build/cli.mjs --check"
    - "node .agents/skills/cracktro/story/check.mjs:*"
    - "git diff:*"
    - "git log:*"
    - "git show:*"
    - "git status:*"
    - "git rev-parse:*"
    - "cat /tmp/gh-aw/freshness/*"
    - jq
    - rg
safe-outputs:
  create-pull-request:
    max: 1
    draft: true
    title-prefix: "[freshness] "
    labels: [cracktro, freshness]
    fallback-as-issue: false
    protected-files: blocked
    allowed-files:
      # Layout: the slides file and deck directory from .github/cracktro.md.
      - "docs/cracktro/slides.md"
      - "docs/cracktro/deck/*.js"
  noop:
---

# Cracktro slide freshness

Read `.agents/skills/cracktro/staleness.md`, `.agents/skills/cracktro/slides.md` and
`.agents/skills/cracktro/content-rules.md` before editing. Slide staleness is a deterministic
heuristic (0 fresh, 1 stale) computed from Git evidence drift and time since the slide was last
verified. It is independent of Story Rank: never edit `#### Rank` fields or reorder slides.

## Inputs

- `/tmp/gh-aw/freshness/selection.json`: `{ head, budget, threshold, selected, frozen }`. Each
  selected entry has the slide id, score, explanation, changed evidence, a `review` command (null when there is no evidence diff or the slide was never verified)
  (`git diff -M <verified> <head> -- <paths>`) and rendering-only changes.
- `/tmp/gh-aw/freshness/scores.md`: the full ranked table, for context only.

If `selected` is empty, call `noop` with the top three scores and stop.

## For each selected slide (stalest first, at most `budget`)

1. Run `node .agents/skills/cracktro/staleness/staleness.mjs explain <id>` and the entry's
   `review` command, if any. Read the slide's sections in the slides file and its deck file.
2. List the slide's factual claims: numbers, names, flags, commands, file paths, behaviours,
   dates. For each, decide from the evidence diff and current files whether it is **still true**,
   **now false** (with the correct replacement) or **unverifiable** from the repository.
3. Ignore `rendering` changes (the slide's own deck file changing) when judging facts; they are
   presentation, not evidence.
4. For **now false** claims, make the smallest edit that restores accuracy: change the word,
   number or line in the slides file fields or deck file. Do not rewrite, restructure or
   regenerate the slide, change its voice, or add new claims. Keep copy within layout limits and
   `content-rules.md`.
5. If a dependency was renamed, the verifier follows the rename. If one was deleted, find where
   the evidence moved; update the manifest with
   `staleness.mjs manifest --ids <id> --write` only when the new source genuinely supports the
   claim, otherwise use `verify --prune` only after confirming the claim no longer relies on it.
6. Only when every claim is still true or corrected, record the baseline:
   `node .agents/skills/cracktro/staleness/staleness.mjs verify --ids <id>`. Never verify a slide
   with an unverifiable or unresolved claim; leave its baseline unchanged and explain why.

Frozen slides (`#### Frozen`) are listed under `frozen` and are never selected. Do not edit or
verify them, and never pass `--allow-frozen`.

## Finish

Run `node .agents/skills/cracktro/build/cli.mjs --check` and
`node .agents/skills/cracktro/staleness/staleness.mjs score`. If the check fails, revert your
edits for the offending slide and leave it unverified.

If any slide changed, open one draft pull request. The body has a table
`Slide | Before | After | Claims checked | Corrections | Verified` and, per slide, the evidence
commits reviewed and any claim left unverified with the reason. Otherwise call `noop` with what
was reviewed and why nothing changed.
