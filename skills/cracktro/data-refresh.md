---
keywords: data refresh, reproducibility, logs, scratch files, provenance, regeneration
---

# Cracktro data-slide refresh convention

Require a plan per measured slide. Load only the current plan; check `## Story` for thesis and reconsider conditions.

| Task | Load |
|---|---|
| Live data on stage (`Slide.liveData`, `--live-repo`, registered queries, verifying both modes) | [data-refresh-live.md](data-refresh-live.md) |
| Show evidence excerpts (not measured data): add, check, re-pin | [refresh/evidence.md](refresh/evidence.md) |
| Cite a dataset or method alongside its reproducible measurement | [Bibliography](bibliography.md); keep the refresh plan and check the cited version when refreshing |
| Proving derived figures | [lean.md](lean.md) and "Formalize refresh math in Lean" below |
| Analytical queries, including SQL and KQL | [Query intent](adx/query-intent.md): contracts, lineage, synthetic fixtures, mutations and metamorphic tests within source permissions. [CAO](cao-mining.md): named queries only. |
| ADX/Kusto snapshots | [ADX refresh](adx-refresh.md): compose offline, query via MCP, validate the batch before replacing the snapshot |

## Snapshot opt-out

Read `dataSnapshots` in the deck layout front matter (`.github/cracktro.md`, or `Cracktro.md`
for a workspace member) before collecting or producing data. `on` is the default.
When `dataSnapshots: off`, do not create, refresh, commit, bundle or embed data snapshots,
including cached query results or generated datasets. Tell every researcher and slide author.
Do not silently substitute synthetic data, or enable live access as a workaround; use a
non-data explanation or mark the evidence blocked. Never delete existing files without
authorization; report existing bundled snapshots for removal or user review.

This is an authoring instruction and validated layout field, not a sandbox: external scripts
and tools must also honor it. Source citations and non-data findings notes are not snapshots.

## Source visibility

- For a public project, use only public sources for data snapshots. Do not copy private-source data
  into a public project, even as a derived snapshot.
- A private project has no public-source-only restriction: use public or private sources within
  the access granted to the project. Verify visibility before choosing a source; if unknown,
  treat the project as public until confirmed.
- Repository visibility does not grant source access or redistribution rights. Honor source terms,
  authorization, data-handling rules and any more restrictive source-specific instructions. Check the
  visibility of the published site and artifacts separately before sharing a snapshot.

## Log downloads and scratch

`gh aw logs --json` still downloads artifacts (default `.github/aw/logs`). Check `gh aw logs --help`.

```bash
mkdir -p .cracktro-work/logs
gh aw logs <workflow> --repo "$REPO" -c 10 --json \
  -o .cracktro-work/logs > .cracktro-work/runs.json
```

- Bound workflow, count, dates. Limit `--artifacts` where supported; no `--no-download`.
- Record reproducible query + validated aggregate; delete only disposable run folders/reports.
- Never commit raw logs or expose private content on a public slide.
- Never mutate production databases. Apply source permissions to each read-only
  query variant. [Test database creation and fixture loads](adx/query-fixtures.md)
  require an isolated, local-only deployment.

## Convention (required for any new or changed data slide)

**Files**

- Plan: `refresh/<slug>.md`; slug = kebab-case slide heading without slide number (e.g. `scan-fix-learn`).
- Put `refresh/` beside layout `slides` (e.g. `.github/cracktro/refresh/<slug>.md`), never inside skill
  (`gh skill update` overwrites). Source shared helpers from installed skill.
- Optional `refresh/<slug>.sh` or `.mjs`: read-only gh/git/jq; Azure DevOps → only approved `az`/`ado-aw`
  (`ado-pipelines.md` §2); ADX → offline compose/validate/build only, Kusto via MCP ([ADX refresh](adx-refresh.md)).
  No secrets. Print JSON; run once to reproduce baseline.
- [Work IQ](workiq.md#5-snapshots-and-refresh): manual snapshots, confirmed private/internal checkout only.
  Save only cleared non-sensitive aggregates and provenance. Never write PII, private/sensitive data or raw
  results, even to scratch. No scripted MCP or live Work IQ feeds.

**Repository**

- Never hard-code the slug. After `. <skill-dir>/refresh/repo.sh`, write `-R "$REPO"`, `repos/$REPO/...` and
  `repo:$REPO` (double-quoted).
- `.sh` → source `refresh/repo.sh`; `.mjs` → import `repo` from `refresh/repo.mjs`, call `repo()` on demand.
  Order: `$REPO`, `$GH_REPO`,
  `$GITHUB_REPOSITORY`, `gh repo view`, `origin` remote.
- `Repo` = `$REPO` unless measuring another repository (`scan-fix-learn`).

**Front matter**

- `name: cracktro-refresh-<slug>`
- `description: Recompute the measured data on the cracktro "<Title>" slide and update deck.js.`

**Sections, in this order**

- `## Workflows mined`: `Workflow file | Repo | Role in the slide's flow | Signal mined`. Verify filenames.
  Include every counted workflow, even indirect (assigners, reviewers by footer).
  Counted Copilot work → add "Copilot coding agent (not a workflow)" row.
- `## 1. Slide`: `// <Title>` marker, CSS prefix, exact data constants/strings.
- `## 2. Window & snapshot`: dates, rollover; new/reworked measured slides →
  [data delivery choice](#choose-snapshot-or-live-at-design-time) + rationale.
- `## 3. Sources`
- `## 4. Queries`: exact copy-paste commands with filters, output shape, and current values as baseline.
  For ADX, keep sensitive commands and inputs in an authorized private runbook.
  Before reading analytical queries, write one [measurement contract](adx/query-intent.md#first-read)
  per active ID or reference a shared contract. Include diagnostics and controls.
  Keep original intent, rule IDs, provenance and open choices separate from commands and results.
  [Classify material claims](#statistical-review-on-refresh) before results.
- `## 5. Update steps`: numbers, the slide's window label, speaker notes (disclose synthetic data only when
  visualized), the slide's Exception bullet in `content-rules.md`, baselines in the companion Lean file.
- `## 6. Validation`: `node --check`, a preview screenshot, the content rules, `lean <slide-id>.lean` plus the
  intent/math review.
  Reconcile active IDs and link [per-query evidence](adx/query-intent.md#evidence-on-refresh).
  Include the reconstruction, discrepancies, distinguishing fixtures, supported
  claim, [statistical findings](#statistical-review-on-refresh) and limits.
  Recheck affected dependencies from question to narrative, even for wording-only
  changes that alter meaning. List blocked tiles outside tested counts.
- `## 7. Pitfalls`: result caps (gh search stops at 1,000), fuzzy title search (filter with `startswith`), any number
  that doesn't reproduce and why.
- `## Lean`: formulas, thresholds or derived figures only. Give `.lean` path and
  `Claim on slide | Lean theorem | Code (path:line)` per figure.
- `## Story`: required for `storytelling.md` builds/reworks, optional otherwise. One fenced `json story`
  dossier last; keep queries, updates and validation within 8,000-byte prompt-file prefix.

**Rules**

- Plans stay ≤ ~150 lines, imperative and token-efficient.
- The slide states its data window and snapshot date in a caption or panel label.
- Update slide, plan, `content-rules.md` Exception bullet and host plan table together. For wrong published
  numbers (result cap, parsing bug), also correct notes and plan baseline.
- `storytelling.md` "Refresh policy": update `## Story` values/windows. Keep valid thesis and beats;
  `reconsider` triggered or thesis contradicted → rerun story stages.
  Require `node .github/skills/cracktro/story/check.mjs` exit 0.
- Prove derived math on add/refresh. Report unchecked proofs as unverified.
- `deck.js` `repoWidget(id, name, stars, cls)`: live only over https. Refresh `stars` default via
  `gh api repositories/<id> --jq .stargazers_count`; date Exception bullet.

## Statistical review on refresh

Link by claim ID. Exact census count: scope and coverage suffice.

- **§4:** [Claim type, estimand, population, units, baseline, scope](statistical-validity.md#classify-before-selecting-checks).
  Prespecify relevant alternatives, primary analysis, decision threshold and search family.
- **§6:** Observed population, losses/missingness, observations vs independent
  units, estimate and uncertainty, alternatives, drivers, counterexamples,
  [verdicts and supported wording](statistical-validity.md#record-the-decision).
- **§7 / Story `reconsider`:** sign reversal, threshold crossing, mix shift,
  excessive uncertainty, changed key assumption, contradictory subgroup,
  instrumentation or sampling change.

Recheck §6 on fresh data. Trigger → [invalidate dependent findings](adx/query-intent.md#evidence-on-refresh)
even if query unchanged. Recheck headlines, charts, annotations, recommendations,
captions, notes and ledger before snapshot replacement. Required validation
fails → keep last approved snapshot.

## Choose snapshot or live at design time

Before visualizing measured data, record `Data delivery: snapshot` or `Data delivery: snapshot + live`
and one sentence explaining why under `## 2. Window & snapshot`.

- **Snapshot only (default):** exact values, cohorts, comparisons or thresholds underpin claims, evidence,
  captions or narration → bundle reviewed data. Slow, unbounded or unsafe queries → snapshot only.
  Refresh pre-show; revisit contradicted stories.
- **Snapshot + live:** render complete bundle first, even authenticated. Useful freshness + valid result →
  add labelled region; never overwrite snapshot/provenance. Record fields, query id, reviewed miner,
  per-region window/as-of labels. Test empty/longer/larger results: fit, fair comparisons, stable step.
  Registered queries on authenticated local preview only. Follow
  [data-refresh-live.md](data-refresh-live.md).

## Slide refresh plans

Host `data-refresh.md` beside `refresh/`, never skill: `| Slide | Refresh skill |` per measured slide. See gh-aw
[refresh plans](https://github.com/github/gh-aw/blob/main/docs/src/cracktro/data-refresh.md) and
[recipes](https://github.com/github/gh-aw/tree/main/docs/src/cracktro/refresh).

## Formalize refresh math in Lean

Formalize once; revalidate every refresh per [lean.md](lean.md) (check reversed growth, shares past 100%, even-count medians):

1. Inventory formulas, thresholds and derived figures across slide, notes and `## Story`. Pair wording with
   `refresh/<slug>.mjs`, `jq` in `## 4. Queries` or `deck.js` constant. Skip pure counts.
2. Beside plan: `<slide-id>.lean`. Mirror code per `def` (rounding, integer division, clamping, empty windows).
   Prove each claimed property generally and each displayed baseline separately; annotate every `theorem`
   with `-- intent:` and `-- code:`.
3. Require `lean <slide-id>.lean` exit 0, no `sorry`; run `lean.md` "Review intent, Lean and code".
4. Refresh → update baseline theorems with `deck.js`; changed code/query → update `def`. Repeat review.
   Contradiction → correct slide, notes, ledger. Never change numbers, weaken theorem or add unstated hypotheses.
5. Report claim, theorem, code location, agreement per figure. Separate unverified claims.
