# Default deck phase 3: recover intent and mine evidence

Load as an Intent or Evidence researcher ([default-deck.md](default-deck.md) phase 3; its §Rules apply).
Runs `storytelling.md` stages 1–2 per active AW, batched (several AWs per session, sharing delivered `raw/`).
Actions-only: per pipeline with `github-actions.md` §3.

## Sources

- gh-aw runs: [the execution-data playbook](gh-aw-data.md) with `story-evidence.md`. Use the gh-aw CLI as
  well as GitHub APIs: session quality, delivery, adoption, episodes, recorded grades and independently
  measured outcomes explain value beyond issue and PR counts.
- Prepared CAO evidence: [CAO mining](cao-mining.md) compares campaign baselines with individual attempts.
  Check the retained window and targets match the deck's scope before comparing with control-repository
  runs; never count an attempt twice.
- Campaigns: from the control repository, mine orchestrator runs and dispatches, worker runs per target, and
  Worker Report issues and PRs found by the campaign and worker labels. Private targets appear only as counts.
- In-flight experiments: [mine current results](gh-aw-experiments.md#2-mine-current-results); keep variant
  evidence separate from workflow-wide health or output totals.
- Repository-wide signals (team shape, hotspots, dependencies, posture, adoption): [repo
  analysis](repo-analysis.md) §3; check §4 validity threats before a figure enters the ledger.

## Per AW

Intent first (`story-intent.md`): it decides which signals matter. Then, in the window, attribute outputs by
the workflow footer (`gh-aw-workflow-id: <id>`) in PR, issue and comment bodies, never by fuzzy title alone.

- Runs: total, success rate (`gh aw health`).
- Outputs: PRs opened, merged, median open-to-merge; issues opened, closed, closed by a merged PR; comments
  or reviews posted; labels applied. Keep only the 2 to 6 signals that answer `intent.questions`, levelled as
  activity, outcome or impact (`story-evidence.md`); add health, episode, adoption and value reports where the
  intent calls for them.
- One concrete sample: the latest merged PR or closed issue, as counts and a shortened title (no number on
  the slide, no people).
- Prompt provenance: the creating session's first message (`workflow-prompts.md`); also the intent source
  when the workflow has no `intent:` front matter.
- Evidence: one excerpt per AW, 3 to 10 verbatim lines of `on:` plus `safe-outputs:` from its `.md` at a
  pinned SHA, `kind: "yaml"` (`refresh/evidence.md`).

## API gotchas

- Search stops at 1,000 results: window by date, batch `gh api` calls, cache raw JSON in scratch.
- The Actions runs list also caps at 1,000 per query: for busy event-triggered AWs, query one UTC day at a
  time (`created=<YYYY-MM-DD>`).
- Classify every run as gated (`skipped`: pre-activation gates), startup failure (`startup_failure`: often
  fork PRs, 0 jobs, never reached the agent), awaiting approval (`action_required`) or agent ran. Report
  them apart; compute success rates over agent runs only.
- `search/issues` hits the secondary rate limit after a few dozen calls: page REST
  `repos/$REPO/issues?state=all&since=<from>`, drop pull requests and filter `created_at` locally (`since`
  matches update time).
- Label and comment events: attribute by actor (`github-actions[bot]` for safe outputs) from
  `issues/<n>/events`; assignments made through another token are not the agent's.

