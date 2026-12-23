---
keywords: default deck, phase 3, intent, evidence mining, workflow sources
---

# Default deck phase 3: recover intent and mine evidence

Intent and Evidence researchers ([phase 3](default-deck.md) §Rules): batch active AWs for
`storytelling.md` stages 1–2 using delivered `raw/`. Actions-only: per pipeline (`github-actions.md` §3).

## Sources

- gh-aw runs: [execution-data playbook](gh-aw-data.md) and `story-evidence.md`. Use gh-aw CLI and
  GitHub APIs for quality, delivery, adoption, episodes, grades and independently measured outcomes.
- [CAO mining](cao-mining.md): compare campaign baselines with attempts. Match window and targets
  before comparing control-repo runs; never double-count attempts.
- Control repo → orchestrator runs/dispatches, worker runs per target, Worker Report issues/PRs
  by campaign and worker labels. Private targets: counts only.
- [In-flight results](gh-aw-experiments.md#2-mine-current-results): separate variants from workflow health/output totals.
- Team, hotspots, dependencies, posture, adoption → [repo analysis](repo-analysis.md) §3.
  Check §4 validity before ledger entry.

## Per AW

Intent first (`story-intent.md`). Attribute in-window PRs, issues and comments by body footer
`gh-aw-workflow-id: <id>`, never fuzzy title alone.

- Runs: total, success rate (`gh aw health`).
- Outputs: opened/merged PRs, median open-to-merge; opened/closed/merge-closed issues; comments,
  reviews, labels. Keep 2–6 signals answering `intent.questions`. Classify activity/outcome/impact
  (`story-evidence.md`). Add health, episode, adoption or value reports per intent.
- Sample: latest merged PR or closed issue. Counts, short title; no artifact number or people.
- Provenance: creating session's first message (`workflow-prompts.md`). No `intent:` → use for intent.
- Evidence: per AW pin `.md` SHA, 3–10 verbatim `on:` + `safe-outputs:` lines, `kind: "yaml"` (`refresh/evidence.md`).

## API gotchas

- Search stops at 1,000 results: window by date, batch `gh api` calls, cache raw JSON in scratch.
- Actions runs cap: 1,000/query. Busy event AWs → UTC day slices (`created=<YYYY-MM-DD>`).
- Report separately: gated (`skipped`), `startup_failure` (often fork PRs, 0 jobs),
  awaiting approval (`action_required`), agent ran. Success denominator: agent runs only.
- `search/issues` hits the secondary rate limit after a few dozen calls: page REST
  `repos/$REPO/issues?state=all&since=<from>`, drop pull requests and filter `created_at` locally (`since`
  matches update time).
- Label and comment events: attribute by actor (`github-actions[bot]` for safe outputs) from
  `issues/<n>/events`; assignments made through another token are not the agent's.

