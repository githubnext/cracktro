---
keywords: gh-aw, experiments, active trials, results, refresh, experiments band
---

# Playbook: experiments in flight

[Default deck](default-deck.md) inventory/bands: inspect only. No dispatch, replay, edits or traffic changes.

## 1. Find active trials

Resolve `$REPO` via [the default deck](default-deck-context.md#repository-facts). Check `gh aw version` and `--help`; record version, UTC snapshot, default branch, deployed SHA and Actions state:

```bash
gh api "repos/$REPO" --jq .default_branch
gh workflow list -R "$REPO" --all --limit 100 --json name,path,state
gh aw experiments list --repo "$REPO" --json
```

- Workflow list capped → paginate Actions REST.
- `null`/`[]` → no Git ledgers, not no trials. Failure → coverage unknown; `gh api --paginate "repos/$REPO/git/matching-refs/heads/experiments/"`.
- Ledger suffix ≈ workflow ID (usually lowercase, no hyphens).
- Per deployed `.lock.yml`: `gh aw parse <file>` on matching `.md` revision. Compare compiled activation/picker vs config/imports.
- Record `experiments:` keys except `storage`, `broker-url`; capture variants, hypothesis, dates, storage, metric, guardrails, minimum samples, policy.
- `graders:`/`evals:` alone ≠ trial. Upload paths ≠ execution.

| Lifecycle | Evidence | Include in band? |
|---|---|---|
| In flight | Enabled, deployed variant assignment, current date in the configured window, and no evidence that the trial has stopped | Yes, even with no observed results yet |
| Planned | Undeployed/uncompiled change or future `start_date` | No |
| Historical or paused | Past `end_date`, disabled workflow, removed trial or explicit stop; old state may still exist | No |
| Unknown | Cannot verify deployed configuration, enabled state or dates | No; note the gap separately |

- Control-only weights/ramp ≠ comparison. Exclude out-of-window controls.
- Cite source/reason. Separate inactivity and gaps from lifecycle. Branches/recommendations ≠ traffic.

## 2. Mine current results

Analyze per Git ledger; cross-check via audit/logs. Machine output → ignored scratch. Retain publishable aggregates only.

```bash
gh aw experiments analyze "$LEDGER_SUFFIX" --repo "$REPO" --json
# For an assigned run, independent of storage backend:
gh aw audit "$RUN_URL" --json --artifacts experiment,graders,evals,usage \
  -o .cracktro-work/logs
# For a bounded cache/broker sample or a cross-check of git-backed results:
gh aw logs "$WORKFLOW_ID" --repo "$REPO" --ref "$RUN_REF" \
  --start-date "$FROM" --end-date "$TO" --count 30 \
  --artifacts experiment,graders,evals,usage --json -o .cracktro-work/logs
```

**Storage**
- Git ledger: `state.jsonl` (legacy `state.json`) holds assignments, not all outcomes.
- Cache/broker: use activation summaries + `experiment` artifacts; never sum cumulative counters. No CLI broker dataset → use existing authorized read-only deployment report or label sample coverage. Never call broker assignment endpoint or read secrets.

**Sampling**
- Select branch/window + assignments, never `--graders`/`--evals` (hides exclusions).
- Match workflow, experiment, run ID, available attempt/invocation. Dedup retries.
- Record window, snapshot, retention, caps, access gaps, concurrent treatments, config changes. Unmatched → coverage only.

**Measurements**
- **Graders**: read deterministic session metrics from grader/conclusion `grader_results.json` (packaging varies). Report metric ID, unit, direction and valid observations including zero and threshold misses. Exclude missing/unavailable/error/invalid. Never substitute `gh aw graders run` regrades for original telemetry.
- **Evals**: read judge answers from `evals.jsonl` (run artifacts or `evals/*` state branch), not tests or landing evidence. Compare only matched YES/NO, never workflow totals. Separate UNKNOWN, not evaluated and missing.
- **Native**: success, duration, tokens, recorded AI credits; documented units. Preserve unknowns.
- **Adoption**: `analyze --adoption` (extra live GitHub reads) or unknown. Record maturity window; separate proposals from human decisions.

**Analyses**
- Per trial `analyses[]`: `variants[].count` (assigned), `observation_count` (usable if supported), `excluded`, `min_samples`, `readiness`, `decision`, `reason_code`, guardrails, effect/uncertainty.
- Verify resolved config/metric against defaults. Assignment readiness/ramp ≠ outcome readiness.
- Report missing/unsupported sources. Never guess scores or attribute default thresholds to authors.

**Decisions** (keep separate from readiness and lifecycle)
- `EXTEND`: more evidence or computation required. `INCONCLUSIVE`: no winner. `REJECT`: regression or failed mandatory guardrail. `PROMOTE`: advisory; the workflow hasn't changed.
- Give effect size, uncertainty, available method. Never infer winner from assignment balance, interim estimate or missing comparison.

## 3. Build and refresh the band

Add one **Experiments** band for all verified ongoing trials, including pending results. Keep workflow bands. Minimum three slides:

1. **What are we testing?** Workflows, hypotheses, controls, candidates, assignment rule (balanced, weighted or ramped).
2. **What have we learned so far?** Per trial: assigned/usable/excluded counts, primary metric, guardrails. Missing → name gap + collection stage, never zero bars.
3. **What would change our mind?** Decision/readiness reason, outstanding sample/guardrail evidence, author's next decision.

- Limit to seven slides.
- Pin the deployed declaration and representative public run evidence; label window, snapshot, denominator and gaps. Follow [content rules](content-rules.md) and [data refresh](data-refresh.md).
- Refresh → rediscover, update trials. None → omit band; distinguish empty vs blocked.

<!-- instruction-prefix-end -->

## Upstream references

- [Experiments and decision contract](https://github.github.com/gh-aw/reference/experiments/)
- [Grader catalog](https://github.com/github/gh-aw/blob/v1.4.4/.github/workflows/shared/graders/README.md)
- [BinEval configuration and outputs](https://github.com/github/gh-aw/blob/v1.4.4/.github/aw/evals.md)
- [Released CLI analysis implementation](https://github.com/github/gh-aw/blob/v1.4.4/pkg/cli/experiments_command.go)
