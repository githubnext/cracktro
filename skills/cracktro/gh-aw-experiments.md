# Playbook: experiments in flight

Use during [default-deck](default-deck.md) inventory and band planning.

- Inspect only: don't dispatch, replay, edit workflows or change variant traffic.
- Check the deployed revision, installed `gh aw version` and `--help`.

## 1. Find active trials

Resolve `$REPO` with the repo helper from [the default deck](default-deck-context.md#repository-facts). Record UTC snapshot time, CLI version, default branch, deployed source SHA and Actions workflow state:

```bash
gh api "repos/$REPO" --jq .default_branch
gh workflow list -R "$REPO" --all --limit 100 --json name,path,state
gh aw experiments list --repo "$REPO" --json
```

- Page the Actions REST endpoint if the workflow list hits its limit.
- `null`/`[]` means no git-backed ledger branches, not no trials. On failure, mark coverage unknown and list refs with `gh api --paginate "repos/$REPO/git/matching-refs/heads/experiments/"`.
- Ledger suffix ≈ workflow ID (typically lowercase, no hyphens).
- For each workflow `.md` with a deployed `.lock.yml`, parse frontmatter (`gh aw parse <file>` at the deployed revision). Check both the compiled activation/picker and authored config (including imports).
- Record named keys under `experiments:` except `storage` and `broker-url`, with variants, hypothesis, dates, storage, metric, guardrails, minimum samples and policy when present.
- `graders:` or `evals:` alone don't make a trial; generic artifact upload paths in a lock don't prove either ran.

| Lifecycle | Evidence | Include in band? |
|---|---|---|
| In flight | Enabled, deployed variant assignment, current date in the configured window, and no evidence that the trial has stopped | Yes, even with no observed results yet |
| Planned | Undeployed/uncompiled change or future `start_date` | No |
| Historical or paused | Past `end_date`, disabled workflow, removed trial or explicit stop; old state may still exist | No |
| Unknown | Cannot verify deployed configuration, enabled state or dates | No; note the gap separately |

- Control-only traffic (weights, ramp stage) isn't an active comparison; exclude out-of-window control selections.
- Record each classification's source and reason. Label inactivity and missing coverage separately from lifecycle; neither a state branch nor a CLI recommendation proves traffic is running.

## 2. Mine current results

Run the analyzer per git-backed ledger; cross-check or fill gaps with audit and logs. Machine output goes to ignored scratch; retain only publication-safe aggregates.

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
- Cache/broker: use run activation summaries and `experiment` artifacts; don't sum cumulative counters across runs. The CLI doesn't query the broker dataset: use an already-available authorized read-only deployment report, else label sampled coverage. Never call the broker assignment endpoint or read secrets.

**Sampling**
- Anchor on branch/window and recorded assignments, not `--graders`/`--evals` filters (they hide excluded runs).
- Match workflow, experiment, run ID and attempt/invocation when exposed; deduplicate retries.
- Record window, snapshot, retention, caps, access gaps, concurrent treatments and config changes. Show coverage only if a cohort can't be matched.

**Measurements**
- **Graders**: deterministic measurements over recorded session evidence. Read `grader_results.json` from grader/conclusion artifacts (packaging varies by version). Report metric ID, unit, direction and valid observations; missing/unavailable/error/invalid are exclusions; a valid zero or threshold miss is usable. `gh aw graders run` regrades separately; never substitute it for original telemetry.
- **Evals**: judge answers about observable output, not tests or proof work landed. Read `evals.jsonl` (run artifacts or `evals/*` state branch). Report YES/NO over usable answers; show UNKNOWN, not evaluated and missing separately. Only matched YES/NO observations enter the variant comparison; never workflow-wide totals.
- **Native metrics**: run success, duration, tokens, recorded AI credits in documented units; keep unavailable observations as such.
- **Adoption** needs `analyze --adoption` (extra live GitHub reads); record observation/maturity window; distinguish proposals from human decisions. Without it, adoption is unknown.

**Analyses**
- Use `analyses[]` per named trial, not one verdict per workflow. Capture `variants[].count` (assigned), `observation_count` (usable when supported), `excluded`, `min_samples`, `readiness`, `decision`, `reason_code`, guardrails and effect/uncertainty.
- Verify the analyzer resolved the expected config and metric (it can fall back to defaults).
- Assignment readiness, or a ramp advancing on assignments, isn't outcome readiness.
- Unsupported/missing source → report it; never guess a score or present a default threshold as the authors'.

**Decisions** (keep separate from readiness and lifecycle)
- `EXTEND`: more evidence or computation required. `INCONCLUSIVE`: no winner. `REJECT`: regression or failed mandatory guardrail. `PROMOTE`: advisory; the workflow hasn't changed.
- Report effect size and uncertainty with method when available; never announce a winner from assignment balance, an interim point estimate or a missing comparison.

## 3. Build and refresh the band

One **Experiments** band covers all verified ongoing trials, even with pending results; keep participating workflows' bands intact. Minimum three slides:

1. **What are we testing?** Workflows, hypotheses, controls, candidates, assignment rule (balanced, weighted or ramped).
2. **What have we learned so far?** Each trial separately: assigned/usable/excluded counts, primary metric, available guardrails. Missing measurements → show the missing evidence and collection stage, not zero-height bars.
3. **What would change our mind?** Decision/readiness reason, remaining sample or guardrail evidence, the author's next decision.

- Add topical slides up to the normal seven-slide limit.
- Pin the deployed declaration and representative public run evidence; label window, snapshot, denominator and gaps. Follow [content rules](content-rules.md) and [data refresh](data-refresh.md).
- On refresh: rerun discovery, add/remove trials, omit the band if none qualifies; record empty vs blocked discovery.

<!-- instruction-prefix-end -->

## Upstream references

- [Experiments and decision contract](https://github.github.com/gh-aw/reference/experiments/)
- [Grader catalog](https://github.com/github/gh-aw/blob/v1.4.4/.github/workflows/shared/graders/README.md)
- [BinEval configuration and outputs](https://github.com/github/gh-aw/blob/v1.4.4/.github/aw/evals.md)
- [Released CLI analysis implementation](https://github.com/github/gh-aw/blob/v1.4.4/pkg/cli/experiments_command.go)
