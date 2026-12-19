# Playbook: experiments in flight

Use during [default-deck](default-deck.md) inventory and band planning.
Inspect only: don't dispatch, replay, edit workflows or change variant traffic.
Check the deployed revision and installed `gh aw version` and `--help`.

## 1. Find active trials

Resolve `$REPO` with the repo helper from [the default deck](default-deck-context.md#repository-facts).
Record the UTC snapshot time, CLI version, default branch, deployed source SHA
and Actions workflow state:

```bash
gh api "repos/$REPO" --jq .default_branch
gh workflow list -R "$REPO" --all --limit 100 --json name,path,state
gh aw experiments list --repo "$REPO" --json
```

Page the Actions REST endpoint if the workflow list hits its limit.
`null` or `[]` means no git-backed ledger branches, not no trials.
On failure, mark coverage unknown and list refs independently with
`gh api --paginate "repos/$REPO/git/matching-refs/heads/experiments/"`.
Match the ledger suffix to the workflow ID (typically lowercase, no hyphens).

Parse frontmatter (`gh aw parse <file>` in a checkout at the deployed revision)
for each workflow Markdown file with a deployed `.lock.yml`. Check both the
compiled activation/picker and the authored configuration (including relevant
imports). Record named keys under `experiments:` apart from `storage` and
`broker-url`. Record variants, hypothesis, dates, storage, metric, guardrails,
minimum samples and policy when present. `graders:` or `evals:` alone do not
make a trial; generic artifact upload paths in a lock don't prove either ran.

| Lifecycle | Evidence | Include in band? |
|---|---|---|
| In flight | Enabled, deployed variant assignment, current date in the configured window, and no evidence that the trial has stopped | Yes, even with no observed results yet |
| Planned | Undeployed/uncompiled change or future `start_date` | No |
| Historical or paused | Past `end_date`, disabled workflow, removed trial or explicit stop; old state may still exist | No |
| Unknown | Cannot verify deployed configuration, enabled state or dates | No; note the gap separately |

Check weights and ramp stage: control-only traffic is not an active comparison.
Exclude out-of-window control selections. Record each classification's source
and reason. Label inactivity and missing coverage separately from lifecycle;
neither a state branch nor a CLI recommendation proves traffic is running.

## 2. Mine current results

For each git-backed workflow ledger, run the analyzer; use audit and logs to
cross-check or fill gaps. Save machine output to ignored scratch and retain only
publication-safe aggregates:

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

- A git ledger persists `state.jsonl` or legacy `state.json`. It holds
  assignments, not all outcomes. For cache/broker storage, use run activation
  summaries and `experiment` artifacts; don't sum cumulative counters across
  runs. The CLI doesn't query the broker dataset. Use an authorized,
  read-only deployment report if already available; otherwise label sampled
  coverage. Don't contact the broker's assignment endpoint or read secrets.
- For a sample, anchor on branch/window and recorded assignments, not
  `--graders` or `--evals` filters (they hide excluded runs). Match workflow,
  experiment, run ID and attempt/invocation when exposed; deduplicate retries.
  Record window, snapshot, retention, caps, access gaps, concurrent treatments
  and config changes. Show coverage only if a cohort cannot be matched.
- **Graders** are deterministic measurements over recorded session evidence.
  Read `grader_results.json` from the downloaded grader/conclusion artifacts
  (packaging varies by version). Report metric ID, unit, direction, and valid
  observations; missing, unavailable, error and invalid values are exclusions.
  A valid zero or numeric observation that missed a threshold can still be
  usable. `gh aw graders run` regrades separately; don't substitute new scores
  for original telemetry.
- **Evals** are judge answers about observable output, not deterministic
  tests or proof that work landed. Inspect `evals.jsonl` in run artifacts or the
  `evals/*` state branch when persisted. Report YES and NO over usable answers;
  show UNKNOWN, not evaluated and missing separately when distinguishable.
  Don't use workflow-wide totals as variant results. Only matched YES/NO
  observations enter the variant comparison.
- **Native metrics** include run success, duration, tokens and recorded AI
  credits. Use their documented units and retain unavailable observations as
  such. Adoption metrics need `analyze --adoption` (extra live GitHub reads);
  record the observation/maturity window, and distinguish proposals from
  decisions made by people. Without the opt-in collection, adoption is unknown.
- Use `analyses[]` for each named trial, not one verdict per workflow.
  Capture `variants[].count` (assigned), `observation_count` (usable when
  supported), `excluded`, `min_samples`, `readiness`, `decision`, `reason_code`,
  guardrails and effect/uncertainty when present. Verify the analyzer resolved
  the expected config and metric: it can fall back to defaults. Assignment
  readiness or a ramp advancing on assignments is not outcome readiness.
  If the source is unsupported or missing, report that rather than guessing
  a score or using a default threshold as if the authors set it.

Keep the CLI decision separate from readiness and lifecycle. `EXTEND` means
more evidence or computation is required; `INCONCLUSIVE` does not establish
a winner; `REJECT` indicates a regression or failed mandatory guardrail;
`PROMOTE` is advisory and has not changed the workflow. Report effect size and
its uncertainty with the method when available; don't announce a winner from
assignment balance, an interim point estimate, or a missing comparison.

## 3. Build and refresh the band

Use one **Experiments** band for all verified ongoing trials, even when some
results are pending. Keep the bands for the participating workflows intact.
The minimum three slides answer:

1. **What are we testing?** Show the workflows, hypotheses, controls,
   candidates and the assignment rule (balanced, weighted or ramped).
2. **What have we learned so far?** Compare each trial separately, with
   assigned/usable/excluded counts, the primary metric and available
   guardrail results. If measurements are unavailable, show the missing
   evidence and collection stage, not zero-height result bars.
3. **What would change our mind?** Show the decision/readiness reason,
   remaining sample or guardrail evidence, and the author's next decision.
   If needed, add topical slides up to the normal seven-slide limit.

Pin the deployed declaration and representative public run evidence. Label
window, snapshot, denominator and gaps. Follow [content rules](content-rules.md)
and [data refresh](data-refresh.md). On refresh, rerun discovery, add or remove
trials and omit the band if none qualifies. Record empty vs blocked discovery.

<!-- instruction-prefix-end -->

## Upstream references

- [Experiments and decision contract](https://github.github.com/gh-aw/reference/experiments/)
- [Grader catalog](https://github.com/github/gh-aw/blob/v1.4.4/.github/workflows/shared/graders/README.md)
- [BinEval configuration and outputs](https://github.com/github/gh-aw/blob/v1.4.4/.github/aw/evals.md)
- [Released CLI analysis implementation](https://github.com/github/gh-aw/blob/v1.4.4/pkg/cli/experiments_command.go)
