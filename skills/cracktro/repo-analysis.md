---
keywords: repository analysis, GitHub research, qualification, evidence collection, lenses, project ontology
---

# Analyze a GitHub repository: playbook

`default-deck.md` phases 1–3, repo claims, analysis-only reports: record findings,
window, snapshot, validity in `context.md`, `inventory.json`, dossier `evidence[]`
(`level: "context"` unless attributed). See
[references](https://github.com/githubnext/cracktro/blob/main/docs/references.md#repository-analysis).

Rules:
- Question first. Goal → question → 2 to 6 signals. Never dump every metric.
- Read-only: `git`, `gh`, public APIs. Never run repo code, dispatch workflows, read secrets.
- Repo ≠ project ≠ product. One repo may be mirror, fork, monorepo part, docs site.
- Aggregates only. No person rankings, no named "top contributors", no per-person productivity.
- Absent = unknown, not zero. Cap, rate limit, missing permission = coverage gap; say so.
- Correlation ≠ cause. Pattern = hypothesis + alternative explanation.

## 1. Frame the questions

For a **repository story**, begin research with [architecture discovery](architecture.md)
before the inventory and outline. Keep the source-backed journey and open questions
for the pitches; don't turn every discovered system into a slide. Skip this scan
for metrics-only analysis.

Phase 1 → product, activity, team shape. Phase 2 → delivery, automation, supply chain.
Phase 3 → follow `intent.questions[]`.

| Lens | Question | Signals |
|---|---|---|
| Product | What is it, for whom, how mature? | README, docs, topics, releases, age, license |
| Activity + flow | Is work moving? Where does it wait? | commits/week, [PR + issue flow](github-usage-lifecycle.md) |
| Team shape | How many hands? Concentrated? Newcomers welcome? | active contributors, truck factor, first-time contributors, first response |
| Code | Hotspots? Dependencies? | size, languages, churn, ownership (`CODEOWNERS`); definitions, references, calls (`lsp.md`); large repos → hybrid search (`qmd.md`), impact graph + affected tests (`codegraph.md`) |
| Delivery | How is change verified + shipped? | workflows, runs, releases, deploys (`github-actions.md`) |
| Automation | Who/what does the work? | bot + agent share of PRs, comments, commits |
| Supply chain + security | What does it depend on? How hardened? | SBOM, Dependabot, Scorecard checks, pinning, permissions |
| Adoption | Who uses it? | dependents, package downloads, forks; stars only as attention |

### Map the project before outlining

Map the reviewed journey onto the project ontology or sketch edges from README/code/examples.
Label (calls, produces, constrains, verifies). Verify via primary sources; never invent links.

"Why is the first token slow?" → inference → prefill → chunked execution.
Compare first-token time vs decode throughput before claiming improvement. Other kernels optional.

No working map or tentative findings in deck. Export only requested, separately reviewed,
publication-approved [snapshot](bibliography.md#ontology-explorer). With `checkpoints: on`
its relationships also become deck-wide [checkpoint](checkpoints.md) questions: label edges with specific verbs.

## 2. Qualify the repository first

Check before counting:

```bash
gh repo view "$REPO" --json isFork,isMirror,isArchived,isTemplate,pushedAt,createdAt,defaultBranchRef,hasIssuesEnabled,hasDiscussionsEnabled,squashMergeAllowed,rebaseMergeAllowed,mergeCommitAllowed
gh api "repos/$REPO/community/profile" --jq '{health_percentage, files: (.files | keys)}'
```

- Fork/mirror: upstream holds history + issues. Analyze upstream or say "mirror".
- Archived or stale `pushedAt`: retrospective window (`default-deck-context.md` §Window).
- Issues disabled or linked tracker (Jira, Azure Boards, mailing list): issue metrics N/A.
- Squash/rebase → use `merged_at`; authorship rewritten. Closed unmerged → check `(#123)` refs
  for cherry-picks/external merge bots before "rejected".
- Monorepo: scope by path (`git log -- <dir>`), not whole repo.
- Generated, vendored, lock files: exclude from size + churn (`linguist-generated`, `vendor/`, `dist/`,
  `*.lock`, `package-lock.json`).
- Identity: `.mailmap` merges aliases; `Co-authored-by:` adds hands; bots + agents (§3 Automation).

## 3. Collect per lens

Window `[start, end)` UTC, snapshot date, raw JSON in `.cracktro-work/raw/`, each query in
`refresh/<slug>.md` (`data-refresh.md`). Clone once, read-only, blobless: `git clone --filter=blob:none`.

| Lens | Command (read-only) | Pitfall |
|---|---|---|
| Size, languages | `gh api "repos/$REPO/languages"`; `scc --format json` on checkout | bytes ≠ effort; exclude generated/vendored |
| Commit activity | `git log --since=<start> --until=<end> --no-merges --format='%ad' --date=short`; `gh api "repos/$REPO/stats/commit_activity"` | stats API: last year, no merges, `202` = retry; default branch only; rebases move dates |
| Active contributors | `git shortlog -sne --no-merges --since=<start> HEAD` → count, never names on slide | aliases (`.mailmap`), bots, co-authors; commits ≠ contribution (reviews, issues, docs) |
| Truck factor | file authorship degree over checkout (Avelino); CHAOSS bus factor | estimate; ignores tacit knowledge; never name people |
| Newcomers | first PR per author in window vs prior history | prior history outside window or other repos unknown |
| Churn hotspots | `git log --since=<start> --no-merges --numstat --format=` → sum per file × current size | renames (`-M`), generated files, formatting sweeps; hotspot ≠ defect |
| Ownership | `CODEOWNERS`, `git log --format=%ae -- <path>` share (aggregate) | file present ≠ review enforced (branch rules not visible) |
| Issue + PR flow | [Issue and PR lifecycle](github-usage-lifecycle.md) | closure ≠ fix; median hides tail |
| CI/CD | `github-actions.md` §1 to §3 | `skipped`/`cancelled` ≠ failure |
| Releases | `gh release list -R "$REPO" --limit 100 --json tagName,publishedAt,isPrerelease`; `git tag --sort=creatordate` | tags without releases; package registry may differ |
| Dependencies | `gh api "repos/$REPO/dependency-graph/sbom" --jq '.sbom.packages | length'`; manifests + lock files | direct vs transitive; dev deps; graph disabled = unknown |
| Update bots | `.github/dependabot.yml`, `renovate.json`; PRs by `dependabot[bot]`/`renovate[bot]` | merged ≠ safe; ignored PRs = backlog signal |
| Security posture | `curl -s "https://api.securityscorecards.dev/projects/github.com/$REPO"` (404 = not scanned, unknown); `scorecard --repo=github.com/$REPO --format=json` | heuristic checks; score ≠ secure; branch protection invisible without admin |
| Workflow hardening | `actionlint`, `zizmor` on `.github/workflows/` (offline) | findings = candidates; confirm before claim |
| Adoption | `curl -s "https://api.deps.dev/v3/projects/github.com%2F<owner>%2F<repo>"`; registry downloads; `gh api "repos/$REPO" --jq '{forks_count, subscribers_count}'` | downloads include CI + mirrors; dependents undercounted |
| Attention | `gh api -H "Accept: application/vnd.github.star+json" "repos/$REPO/stargazers?per_page=100" --paginate --jq '.[].starred_at'` | stars ≠ use; fake-star campaigns; spikes = launches, HN, lists |
| Traffic | `repos/$REPO/traffic/views` | push access only, 14 days, private: never publish |

Automation and agents:
- Bot: `user.type == "Bot"` or `[bot]` suffix. Machine `User` → check names, templated comments,
  round-the-clock activity; use BoDeGHa-style classifier if needed.
- Agent PR: `Copilot`/agent app, `copilot/*` head, agent footer or `gh-aw-workflow-id:`.
  Human mergers stay human.
- Report separate bot/agent/human/unknown shares. Unknown ≠ human.

Benchmark against a matched sample, never all GitHub. State criteria (language, age, size, activity).
Use SEART GitHub Search or GH Archive in BigQuery; GHTorrent only through 2019.
Reserve World of Code and Software Heritage for ecosystem code/identity questions.

## 4. Check validity

Before ledger entry:

| Threat | Check |
|---|---|
| Construct | Does signal answer question? closure ≠ fix, star ≠ use, commits ≠ effort, activity ≠ productivity (SPACE) |
| Coverage | pages complete, caps (search 1,000, runs 1,000), rate limits, permission gaps recorded |
| Identity | aliases merged, bots + agents split, deleted accounts (`ghost`) counted as unknown |
| Classification | labels, bug/feature, failure class: hand-check ~10 samples; misclassification common |
| Mix + time | compare equal windows, equal follow-up; launches, holidays, release crunch, migrations shift mix |
| Inference | one repo = case, not law; correlation ≠ cause; name alternative explanation |
| Reliability | rerun query; drop figure that changes beyond snapshot drift |
| Ethics | public aggregates only; no person ranking; private data stays private (`content-rules.md`) |

Avoid SZZ (bug-introducing commits) and defect prediction. Essential → label "heuristic".

## 5. Report

Per finding: claim, lens, `level` (`story-evidence.md`), value, query, window, snapshot,
uncertainty, alternative. Analysis-only (ACM SIGSOFT Empirical Standard): scope/coverage, qualification
(§2), ≤5 findings, threats (§4), reproduction (queries, filters, sample criteria).

Never: health score from mixed metrics, universal targets, DORA without deployment data, causal claim
from repository-wide trend, leaderboard of people.

Deck use:
- `context.md`: Maturity, Team shape, Pain points from §1 to §3, labelled with window.
- Product band: features from README/docs/releases, not metrics.
- Story slides: lens signals as `context` evidence; credit a workflow only with attribution.
- Visual: hotspots or dependencies → `graph.md`; cadence → timeline; team shape → `aw.crew` (aggregate).
