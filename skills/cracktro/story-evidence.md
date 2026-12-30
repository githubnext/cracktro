---
keywords: story evidence, mining, intent, ledger, facts, claims
---

# Story stage 2: mine evidence selected by intent

`intent.questions[]` → dossier `evidence[]`. Use public data by default
(`content-rules.md`); private ADX evidence requires the access and audience
checks in [adx-dashboard.md](adx-dashboard.md).
Record every measurement query in `refresh/<slug>.md` (`data-refresh.md`); drop nonreproducible figures.

| Evidence | Guide |
|---|---|
| Scientific warrants and counterevidence | [Paper argument map](paper/SKILL.md#argument-map); [adventure review](adventure.md) |
| Papers, datasets, software and other public sources | [Bibliography](bibliography.md): check primary sources and hand off stable ids, roles, locators and supported claims, not just links |
| gh-aw executions (follow first; GitHub API output counts alone are insufficient; reuse its evidence without replaying graders) | [execution-data playbook](gh-aw-data.md): CLI prerequisites, bounded logs/audit queries, delivery vs adoption, outcomes, episodes, graders, value contracts |
| Plain Actions (skip the gh-aw playbook) | [GitHub Actions guide](github-actions.md) §3 read-only run/job/release/deploy queries. `skipped`, `cancelled`, `action_required`, `startup_failure` are not failures; report them apart |
| Issue and PR lifecycle (merge time, first human review, closure, backlog) | [Issue and PR lifecycle](github-usage-lifecycle.md) cohorts and calculations |
| One contributor's activity across repos (PRs and issues opened, reviews submitted) | [Visual retrospective](github-usage-retrospective.md): gate private sources before collection; build visuals from cleared aggregates |
| Team shape, hotspots, dependencies, posture, adoption, bot/agent share | [repo analysis](repo-analysis.md) §3, validity §4. Repository-wide signals are context, not workflow impact without attribution |

## Select, then collect

- `intent.questions[]` → 2–6 specific signals (review acceptance, hand-off latency).
- Analysis: [contract](adx/query-intent.md#first-read) and [claim type](statistical-validity.md#classify-before-selecting-checks)
  before reusing authorized `refresh/<slug>.md` baselines, `inventory.json` or `.cracktro-work/raw/`.

| Source | Command (read-only) | Use for |
|---|---|---|
| Health | `gh aw health <id> --days 30 --json` | runs, success rate, failure clusters (struggle, evolution) |
| Runs and episodes | `gh aw logs <id> --start-date -30d --json` (`.runs[]`, `.episodes[]`, `.edges[]`) | cost (AIC), duration, multi-workflow episodes (hand-offs) |
| Central Agentic Ops (CAO) | `gh cao query` or MCP `cao_query` per [CAO mining](cao-mining.md) | reliability, failure trends, tool use, AI Credits. Verify coverage; share approved aggregates only |
| Routing learning | `gh aw routing status <id> --repo "$REPO" --json` | retained reliability/cost estimates by model/effort, incumbent/test decisions, gaps. No adoption or causal rankings. Never reset |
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
| Azure Data Explorer (Kusto) | [ADX dashboard and refresh](adx-dashboard.md), read-only Kusto MCP | validated aggregates with explicit grain, filters, UTC windows and query provenance; literal tiles are not live evidence |
| Microsoft 365 (Work IQ) | Check the consuming checkout and use approved aggregate-only reads per [workiq.md](workiq.md) | cleared, non-sensitive aggregates only; never store PII or raw evidence, or treat ranked hits as counts |

- Caps: search 1,000; tasks 500. Window by date, batch, cache JSON. CAO → approved aggregates and coverage metadata only.

## Three levels: never promote a fact

| `level` | Means | Example |
|---|---|---|
| `mechanism` | configured/prompted behavior | `safe-outputs: create-issue` |
| `context` | repo state; no workflow credit | share of files with a logger |
| `activity` | runs and outputs | 30 runs, 21 reports |
| `outcome` | changed repo state | 13 PRs merged, alerts closed |
| `impact` | meaningful attributable change | value report subtotal, a fix landed because of its finding |

- `impact` needs `attribution` (footer, closing reference, `attributed_value`, merged PR citing the finding).
- Missing ≠ zero. Success ≠ delivery ≠ adoption ≠ value.

## Ledger entry

```json
{ "id": "e2", "level": "outcome", "claim": "4 of 4 third-generation issues closed by merged PRs",
  "value": "4/4", "source": "refresh/<slug>.md §4", "window": "2026-11-29..2026-12-04",
  "snapshot": "2026-12-04", "uncertainty": "small n; 2-day expiry closes unfixed issues" }
```

- **Required:** `id`, `level`, `claim`, `source`. Counts → `window`, `snapshot`.
  Small n, cap, fuzzy filter or partial attribution → `uncertainty`.
- [Refresh §6](data-refresh.md#statistical-review-on-refresh) → `claim`;
  material sensitivity → `uncertainty` and `narrative.limits`.
- **No results:** query in `source`, `"value": "unknown"` (never 0), window and qualifying criteria.
- **Blocked source:** keep the value `unknown` and record an [outside-sandbox work item](blocked-resources.md).
- **Derived:** totals/rates cite `derived_from: [ids]` and span input windows. Prove formula and arithmetic in Lean (not source counts); check proof and reconcile claim, statement and code (`lean.md` "Review intent, Lean and code"). Optional `proof`: filename.
- **Agent-declared:** mark `report_incomplete`, noop messages and other self-reports in `uncertainty`. Before claiming a crash classify with `gh run view <run> -R "$REPO" --log-failed` or `gh aw audit`.
- Counterevidence → `narrative.limits`, Irony, Trade-off.
- Synthetic → retain `mechanism` evidence; label every invented quantity `SYNTHETIC` on slide.
