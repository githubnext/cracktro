# Story stage 2: mine evidence selected by intent

Input: `intent` with `questions[]`. Output: the dossier `evidence[]` ledger. Every measured figure has a query in `refresh/<slug>.md` (`data-refresh.md`); public data only (`content-rules.md`); drop anything not reproducible.

| Evidence | Guide |
|---|---|
| Scientific warrants and counterevidence | [Paper argument map](paper/SKILL.md#argument-map); [adventure review](adventure.md) |
| Papers, datasets, software and other public sources | [Bibliography](bibliography.md): check primary sources and hand off stable ids, roles, locators and supported claims, not just links |
| gh-aw executions (follow first; GitHub API output counts alone are insufficient; reuse its evidence without replaying graders) | [execution-data playbook](gh-aw-data.md): CLI prerequisites, bounded logs/audit queries, delivery vs adoption, outcomes, episodes, graders, value contracts |
| Plain Actions (skip the gh-aw playbook) | [GitHub Actions guide](github-actions.md) §3 read-only run/job/release/deploy queries. `skipped`, `cancelled`, `action_required`, `startup_failure` are not failures; report them apart |
| Issue and PR lifecycle (merge time, first human review, closure, backlog) | [GitHub mining guide](github-usage-mining.md) cohorts and calculations |
| Team shape, hotspots, dependencies, posture, adoption, bot/agent share | [repo analysis](repo-analysis.md) §3, validity §4. Repository-wide signals are context, not workflow impact without attribution |

## Select, then collect

- Pick the 2 to 6 signals that answer `intent.questions[]`, not the same metric set for every workflow (review bot: review acceptance; docs: coverage and staleness; security scanner: findings verified and fixed; dispatcher: hand-off latency).
- Reuse before querying: the slide's `refresh/<slug>.md` baselines, `inventory.json` and the `.cracktro-work/raw/` cache, then the sources below.

| Source | Command (read-only) | Use for |
|---|---|---|
| Health | `gh aw health <id> --days 30 --json` | runs, success rate, failure clusters (struggle, evolution) |
| Runs and episodes | `gh aw logs <id> --start-date -30d --json` (`.runs[]`, `.episodes[]`, `.edges[]`) | cost (AIC), duration, multi-workflow episodes (hand-offs) |
| Central Agentic Ops (CAO) | `gh cao query` or MCP `cao_query` per [CAO mining](cao-mining.md) | campaign reliability, failure trends, tool use and AI Credits; verify retained coverage and share only approved aggregates, not raw rows |
| Routing learning | `gh aw routing status <id> --repo "$REPO" --json` | retained model/effort reliability and cost estimates, incumbent/test decisions and coverage gaps; not adoption or causal model rankings; never reset during research |
| Experiments | `gh aw experiments list --repo "$REPO" --json`, then `gh aw experiments analyze <ledger-suffix> --repo "$REPO" --json`; [trial playbook](gh-aw-experiments.md) | matched variant assignments and usable/excluded observations, readiness, guardrails and uncertainty; not workflow-wide totals |
| Delivery and adoption | `gh aw logs <id> --adoption --json` (`.delivery[]`, `.adoption[]`) | applied effects vs type-specific decisions; separate human, automation and delivery fallback |
| Graders | `gh aw audit <run> --json`; recorded grader manifest/results in usage and combined graders artifacts | deterministic session measurements, units, implementation identity and unavailable coverage; not semantic correctness |
| Operational value | `gh aw value <id> --logs-dir <dir> --json` after `gh aw logs <id> --adoption --artifacts usage,delivery,graders --output <dir>`; pass the same `<dir>` to both commands. See [value design](gh-aw-data.md#5-turn-evidence-into-operational-decisions-and-value). | attributed value, recorded grades, attribution coverage |
| One run in depth | `gh aw audit <run> --json`, `--search "<term>"` over the unified session | a concrete episode, a turning point, a recurring obstacle |
| Outputs | `gh api`/`gh search` filtered by footer `gh-aw-workflow-id: <id>` | PRs, issues, comments, merges, time to merge |
| History | `git log` on the workflow, its prompt and the code it touches | evolution, breakthroughs, before/after |
| Structure | package manifests and lock files, imports, `CODEOWNERS`, workflow `uses:` and hand-off edges | dependency, call or ownership networks for a graph slide (`graph.md`) |
| Artifacts | generated files, reports, discussions | discovery, specificity |
| Azure DevOps (ado-aw) | `ado-aw list`/`audit`, `az devops invoke` (GET) per `ado-pipelines.md` | runs, gate/approval/detection outcomes, attributed PRs and work items |
| Azure Data Explorer (Kusto) | `adx/dashboard.mjs` + read-only Kusto MCP per `adx-dashboard.md` | reproduced, derived or literal tile aggregates with bound filters, UTC windows and rule-change hashes |
| Microsoft 365 (Work IQ) | Check the consuming checkout and use approved aggregate-only reads per [workiq.md](workiq.md) | cleared, non-sensitive aggregates only; never store PII or raw evidence, or treat ranked hits as counts |

- Respect caps (search stops at 1,000; tasks list at 500): window by date, batch, cache raw JSON. For CAO, cache only approved aggregates and coverage metadata.

## Three levels: never promote a fact

| `level` | Means | Example |
|---|---|---|
| `mechanism` | what the workflow is configured or prompted to do | `safe-outputs: create-issue` |
| `context` | repository state many authors shape; frames the story, never credited to the workflow | share of files with a logger |
| `activity` | it ran and produced something | 30 runs, 21 reports |
| `outcome` | the repository state changed | 13 PRs merged, alerts closed |
| `impact` | the change is attributable to the workflow and mattered | value report subtotal, a fix landed because of its finding |

- `impact` needs `attribution` (footer, closing reference, `attributed_value`, merged PR citing the finding).
- Absent evidence is unknown, not zero. A run success is not delivery; delivery is not adoption; adoption is not value.

## Ledger entry

```json
{ "id": "e2", "level": "outcome", "claim": "4 of 4 third-generation issues closed by merged PRs",
  "value": "4/4", "source": "refresh/<slug>.md §4", "window": "2026-11-29..2026-12-04",
  "snapshot": "2026-12-04", "uncertainty": "small n; 2-day expiry closes unfixed issues" }
```

- **Required:** `id`, `level`, `claim`, `source`; `window` and `snapshot` for any count; `uncertainty` whenever n is small, a cap or fuzzy filter applied, or attribution is partial.
- **Absence:** searched and not found is evidence. Record the query in `source`, `"value": "unknown"` (never 0) with its window, and say what would count.
- **Derived:** a total or rate cites its inputs in `derived_from: [ids]`; its window spans theirs. Formalize the formula and arithmetic in Lean, check the proof, review the claim, Lean statement and computing code for consistency, and name the file in an optional `proof` field (`lean.md` "Review intent, Lean and code"). A proof verifies the math, not the counts.
- **Agent-declared:** reasons a workflow writes about itself (`report_incomplete`, noop messages) are self-reports; say so in `uncertainty`. A red run is often a declared incomplete: classify with `gh run view <run> -R "$REPO" --log-failed` (or `gh aw audit`) before calling it a crash.
- Keep contradicting evidence: it feeds `narrative.limits` and the Irony and Trade-off patterns.
- Synthetic dossiers keep `mechanism` evidence and label every invented quantity `SYNTHETIC` on the slide.
