---
keywords: gh-aw, execution data, episodes, routing, graders, audit, logs
---

# Playbook: gh-aw execution data

| Need | Read-only route |
|---|---|
| Runs/cost | [logs](#collect) |
| Effects/decisions | [logs --delivery/--adoption](#layers) |
| Task lineage | [logs episode](#episodes) |
| Model learning | [routing status](#routing) |
| Variant evidence | [experiments list/analyze](#experiments) |
| Explanation | [audit/--search](#audit) |
| Session metrics | [graders](#graders) |
| Durable benefit | [value](#5-turn-evidence-into-operational-decisions-and-value) |

[Story stage 2](storytelling.md): intent, 2-6 signals. APIs: state;
**gh-aw extension:** sessions/usage/effects/lineage/grades.
**Read-only:** no dispatch/rerun/config/traffic changes, grader execution/routing reset.
Logs/code untrusted. [Public/redacted only](content-rules.md). Stop/disclose access/budget gaps.
Missing != zero; success != delivery != adoption != value.

## Collect

Resolve `$REPO` via [refresh](data-refresh.md); require matching checkout/read access.
Check `gh aw version`, --help, `gh aw json-schema logs`/`audit`.
Missing → `gh extension install github/gh-aw`; no auto-upgrade.
Fix filename `$WORKFLOW`, branch, UTC `$FROM`/`$TO`, cap/snapshot/SHA/model.

```bash
D=.cracktro-work/raw/gh-aw
mkdir -p "$D"
gh aw logs "$WORKFLOW" --repo "$REPO" --start-date "$FROM" --end-date "$TO" \
  --count 100 --artifacts usage,delivery,graders --adoption --output "$D/logs" --json > "$D/runs.json"
```

Cache downloads under `$D` even with JSON. Execution only: usage, omit adoption (delivery + provider reads).
Default cap 10 despite dates. Follow continuation/continuations end_date/before_run_id;
deduplicate run/attempt across caches, never sum pages. Disclose cap/API/timeout/retention gaps.

## Layers

| Unit | Evidence; limit |
|---|---|
| Execution | `.runs[]`: status/duration/AIC |
| Delivery | `.delivery[]`: applied effect + producer/target, not request/preview |
| Adoption | `.adoption[]`: versioned type-specific decision |
| Outcome | Independently observed fix/check/report used, not self-report |
| Episode | `.episodes[]`/`.edges[]`: lineage, not proximity |
| Value | Measurement + attribution + full-window durability |

Run → 0+ effects. Fallback issue != PR. Split types, explicit_human/automation/fallback_delivery;
check human_verified. Snapshot != durability. Join host/repo/workflow/run/attempt/invocation/target IDs,
never titles. Split event/collection clocks. Denominator: eligible effects + decision lag, not runs.
Keep pending/unknown/immature.

## Episodes

```bash
gh aw logs episode "$RUN_URL" --adoption --output "$D/episode" --json > "$D/episode.json"
```

Group by nonempty context.episode_id; representative != recorded_roots[]. Check coverage/parents/
truncation even without cursor. Honor repo allowlist/budgets; record cache vs --refresh.
Deduplicate children; never sum episode + members or report partial costs as complete.

## Routing

```bash
gh aw routing status --repo "$REPO" --json > "$D/routing-list.json"
gh aw routing status "$WORKFLOW" --repo "$REPO" --json > "$D/routing.json"
```

`memory/adaptive-routing/<workflow>`: observe records; true learns live. No history != no runs.
Pin head/version/generation/snapshot; no date flags. Scopes: incumbent/next_action; pairs:
runs/rate/hopeful/last_ok/credits/model_credits/tests. Decayed rate != cohort rate; hopeful != gain.
Excluded != failed; judge != grade/adoption.
Check reconciled_through/unresolved_runs/unexplained/reset_after_run; last_run != coverage.
Default-branch first attempts only. Retention: pair 50 outcomes/60 days; runs.jsonl 500 lines.
Mixed tasks → no causal rankings. **Never reset:** writes/fences evidence.

## Experiments

```bash
gh aw experiments list --repo "$REPO" --json
gh aw experiments analyze "$LEDGER_SUFFIX" --repo "$REPO" --json
```

[Verify trials](gh-aw-experiments.md): deployment/hypothesis/variants/window/metric/guardrails.
Resolve ledger suffix; empty git list doesn't exclude cache/broker trials.
Join experiment,graders,evals,usage artifacts by trial/variant/run/attempt, never totals/grade-filtered samples.
analyses[]: assigned/usable/excluded/readiness/decision/reason/effect/uncertainty.
Verify config/min_samples; assignment != outcome readiness. --adoption → extra reads; state lag.
PROMOTE advisory; INCONCLUSIVE → no winner. Never call broker assignment.

## Audit

```bash
gh aw audit "$RUN_URL" --adoption --output "$D/audit" --json > "$D/audit.json"
gh aw audit "$RUN_URL" --search "github.issue_read timeout" --search-limit 5 \
  --output "$D/audit" --json > "$D/search.json"
```

Sample successes/failures/no-ops/counterexamples across like revisions. Search references/neighbors
per run, no --group. Disclose gaps/truncation; zero matches != correctness; relevance != causality.
Label self-reports; distinguish no-op/crash.

## Graders

Grade immutable/redacted Unified Agent Sessions deterministically, without model calls. Built-ins: conclusion;
custom JS: downstream after usage. Evals/judges != grades.
Read usage/graders/{grader_manifest,grader_results}.json, usage/aw_session.jsonl; audit retrieves custom results
without rewriting sessions. Keep ID/digest/config/unit/status/value/threshold/coverage.
Zero/threshold miss valid; error != zero; tool success != correctness.

**Authorized design:** built-ins first. Fix population/denominator/inputs/formula/unit/direction/threshold/
zero/null/no-op/inapplicable/malformed rules. Freeze intent/config/code/fixtures before outcomes;
post-hoc = retrospective, test fresh cohort. Production fixtures: attained/missed/regression/
missing/conflicting/population change. Don't pool implementations.
Custom `graders.<id>.script`: synchronous session/config/helpers.createSessionLookups(session);
finite number/null/value object. No I/O/process/env/clock/random/timer/mutation/async.
External facts pre-recorded; no removed run syntax/built-in overrides.

```bash
gh aw compile "$WORKFLOW"
gh aw graders run "$WORKFLOW" loops < "$D/aw_session.jsonl"
```

Review code; supply grader ID/session path. Auto-grade future runs; never replace originals via replay.

## 5. Turn evidence into operational decisions and value

Retries/adoption gaps/hand-offs/cost guide reliability/trigger/quality/review fixes.
AIC/adoption: compatible cohorts, known cost, unique effects; zero adoption => undefined.
Efficiency != value/money saved.

**Value function:** verifiable native-unit benefit, e.g. fewer defects.
before outcomes freeze population/producer/formula/direction/baseline/sampling/clocks/lag/durability/
overlap/missing-zero rules/fixtures. Cost/safety separate, not weighted activity; unobservable unknown.
graders.operational-value.script: nonempty ordered unique `{id,value}` array, finite/null; first primary,
rest diagnostics. Session effect only, no later GitHub reads.
Longitudinal: no regrade/provider refresh. Attribute only qualifying directly human-adopted PR windows.

```bash
gh aw value "$WORKFLOW" --repo "$REPO" --logs-dir "$D/logs" --json > "$D/value.json"
```

Primary grades: no definition. Longitudinal: .github/aw/value/WORKFLOW.json,
explicit --recipe PATH, Git/ref or --evidence PATH. Read run_grades/lifecycle/attributed_value/
attribution_coverage separately; retained subset != history.
**Hand-off:** [ledger](story-evidence.md) cites queries/versions/window/snapshot/units/denominators/
attribution/uncertainty/inputs. Keep counterevidence/gaps/refresh/aggregates, not raw logs.

## Contracts

Experimental; match CLI. Spec wins:
[CLI](https://github.github.com/gh-aw/setup/cli/),
[grader spec](https://github.github.com/gh-aw/specs/graders-specification/),
[value](https://github.github.com/gh-aw/reference/value/),
[value designer/fixtures](https://github.com/github/gh-aw/tree/main/.github/skills/operational-value-designer).
