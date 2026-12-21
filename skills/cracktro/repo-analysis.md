# Analyze a GitHub repository: playbook

Load when: phase 1 to 3 research (`default-deck.md`); slide claims repo health, activity, team, code,
popularity, supply chain; analysis-only report. Output: question-led findings with window, snapshot,
validity notes; feed `context.md`, `inventory.json`, dossier `evidence[]` (`level: "context"` unless
attributed). Distilled from MSR/ICSE/FSE/EMSE work and industry tools; sources + pitfalls in
[references](https://github.com/githubnext/cracktro/blob/main/docs/references.md#repository-analysis).

Rules:
- Question first. Goal → question → 2 to 6 signals. Never dump every metric.
- Read-only: `git`, `gh`, public APIs. Never run repo code, dispatch workflows, read secrets.
- Repo ≠ project ≠ product. One repo may be mirror, fork, monorepo part, docs site.
- Aggregates only. No person rankings, no named "top contributors", no per-person productivity.
- Absent = unknown, not zero. Cap, rate limit, missing permission = coverage gap; say so.
- Correlation ≠ cause. Pattern = hypothesis + alternative explanation.

## 1. Frame the questions

Pick lenses the deck or report needs. Phase 1: product, activity, team shape. Phase 2: delivery,
automation, supply chain. Phase 3: lenses the story `intent.questions[]` asks.

| Lens | Question | Signals |
|---|---|---|
| Product | What is it, for whom, how mature? | README, docs, topics, releases, age, license |
| Activity + flow | Is work moving? Where does it wait? | commits/week, PR + issue flow (`github-usage-mining.md`) |
| Team shape | How many hands? Concentrated? Newcomers welcome? | active contributors, truck factor, first-time contributors, first response |
| Code | Where does change concentrate? How is it wired? | size, languages, churn hotspots, ownership (`CODEOWNERS`); definitions, references and call graphs from a language server (`lsp.md`); large codebases: hybrid search (`qmd.md`) and an off-the-shelf code graph with impact and affected tests (`codegraph.md`) |
| Delivery | How is change verified + shipped? | workflows, runs, releases, deploys (`github-actions.md`) |
| Automation | Who/what does the work? | bot + agent share of PRs, comments, commits |
| Supply chain + security | What does it depend on? How hardened? | SBOM, Dependabot, Scorecard checks, pinning, permissions |
| Adoption | Who uses it? | dependents, package downloads, forks; stars only as attention |

### Map the project before outlining

Start with the audience's question. Use an existing project ontology when available,
or sketch a few concepts and directed relationships from the README, code and
examples. Name the verbs: what calls, produces, constrains or verifies what?
Check each relationship against a primary source. A missing link is a research
question, not permission to invent a connection.

For example, "Why is the first token slow?" leads from inference to prefill,
then to the chunked execution path. Compare time to first token with decode
throughput before claiming an improvement. That contrast gives the story its
ending; the other kernels can stay in optional examples.

This is an authoring aid, not a requirement to publish a graph. Keep the working
map and tentative findings out of the deck. Only export a separately reviewed,
publication-approved [snapshot](bibliography.md#ontology-explorer) when requested.

## 2. Qualify the repository first

Perils of mining GitHub: most repos personal, inactive or mirrors; PRs merged outside GitHub look
unmerged; history rewritten; issues tracked elsewhere. Check before any count:

```bash
gh repo view "$REPO" --json isFork,isMirror,isArchived,isTemplate,pushedAt,createdAt,defaultBranchRef,hasIssuesEnabled,hasDiscussionsEnabled,squashMergeAllowed,rebaseMergeAllowed,mergeCommitAllowed
gh api "repos/$REPO/community/profile" --jq '{health_percentage, files: (.files | keys)}'
```

- Fork/mirror: upstream holds history + issues. Analyze upstream or say "mirror".
- Archived or stale `pushedAt`: retrospective window (`default-deck-context.md` §Window).
- Issues disabled or linked tracker (Jira, Azure Boards, mailing list): issue metrics N/A.
- Squash/rebase merges: `merged_at` reliable; commit authorship rewritten. PR closed unmerged but change
  landed (cherry-pick, external merge bot): check commit `(#123)` refs before "rejected".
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
| Issue + PR flow | `github-usage-mining.md` | closure ≠ fix; median hides tail |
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
- Bot: `user.type == "Bot"` or login ends `[bot]`. Also machine users with `User` type: check name
  patterns, comment templates, activity at all hours; BoDeGHa-style classifier when it matters.
- Agent-authored PR: author `Copilot` or other agent app, head branch `copilot/*`, agent footer, gh-aw
  footer `gh-aw-workflow-id:`. Separate cohort from humans + classic bots; humans who merge agent PRs stay human.
- Report shares (bot, agent, human, unknown); never fold unknown into human.

Cross-repo comparison (benchmark, "typical project"): never compare to all GitHub. Build matched sample
(language, age, size, activity) via SEART GitHub Search or GH Archive in BigQuery; state criteria.
GHTorrent stopped collection in 2019: history only. World of Code, Software Heritage: whole-ecosystem
code + identity questions, heavy; use only when question needs them.

## 4. Check validity

Before a number goes in the ledger:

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

SZZ (bug-introducing commits) and defect prediction: noisy; avoid on slides unless the story needs it,
then say "heuristic".

## 5. Report

Per finding: claim, lens, `level` (`story-evidence.md`), value, source query, window, snapshot,
uncertainty, alternative. Analysis-only report: **scope + coverage**, **qualification** (§2), **findings**
(≤5), **threats** (§4), **reproduction** (queries, filters, sample criteria). Follows ACM SIGSOFT Empirical
Standard for repository mining: sampling, data, filters, threats stated.

Never: health score from mixed metrics, universal targets, DORA without deployment data, causal claim
from repository-wide trend, leaderboard of people.

Deck use:
- `context.md`: Maturity, Team shape, Pain points from §1 to §3, labelled with window.
- Product band: features from README/docs/releases, not metrics.
- Story slides: lens signals as `context` evidence; credit a workflow only with attribution.
- Visual: hotspots or dependencies → `graph.md`; cadence → timeline; team shape → `aw.crew` (aggregate).
