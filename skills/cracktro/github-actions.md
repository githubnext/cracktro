---
keywords: GitHub Actions, CI/CD, pipeline, workflow YAML, jobs, triggers
---

# GitHub Actions CI/CD: understand and explain

Actions-only decks (`default-deck.md` "Repository modes"), AW overviews, CI/deploy/release slides →
one `inventory.json` `actions[]` entry + dossier per pipeline.

- Read-only: no dispatch, rerun, cancel, enable, disable or secret reads. Fetch needed logs only.
- Hidden branch protection, required checks, environment reviewers, org policy → unknown.

## 1. Read one workflow

YAML-parse `.github/workflows/*.yml|*.yaml` (no regex); reserve `*.lock.yml` from `gh aw compile` for AW.
Trace triggers, filters, workflow/job permissions, concurrency, dependencies, gates, matrix, environments,
steps, hand-offs and products. Check called scripts and release/deploy docs for roles and human steps.

Verify pinning, checkout credentials, permissions, OIDC vs secrets, provenance and untrusted inputs/checkouts
in privileged workflows. Confirm offline `actionlint`, `zizmor` and Scorecard (`repo-analysis.md` §3)
findings in source; never claim unconfirmed vulnerabilities.

## 2. Map the pipeline

Group by role: verify, deliver, release, protect, maintain, agent setup. Trace events, reusable calls,
artifacts; never infer edges from names.
Record `actions[]`: `{ file, name, role, triggers, jobs: [{ id, needs, permissions, environment }], products,
edges, pinned, evidence }`. Cite trigger, permission and key job lines. Separate dynamic workflows
(Dependabot, Copilot); exclude from repo counts.

## 3. Intent and evidence

Skip `story-intent.md` sources 1–2. Infer intent (`source: "inferred"`) from names, comments, docs, linked
issues and `git log --follow --format='%h %ad %s' --date=short -- <file>`.
Describe `mechanism` as trigger → jobs → gates → products and `success[]` as the pipeline's promise.

Bound read-only queries to story/window. Cache in `.cracktro-work/raw/`; log queries in `refresh/<slug>.md` (`data-refresh.md`):

| Signal | Command | Use |
|---|---|---|
| Runs | `gh run list -R "$REPO" --workflow <file> --created ">=<date>" --limit 1000 --json databaseId,event,status,conclusion,createdAt,updatedAt,startedAt,attempt,headBranch` | volume, conclusions, reruns |
| Busy/old windows | `gh api "repos/$REPO/actions/workflows/<file>/runs?created=<YYYY-MM-DD>&per_page=100" --paginate` | one UTC day per call past 1,000 cap |
| Jobs | `gh api "repos/$REPO/actions/runs/<id>/jobs"` | per-job time, failing job, matrix spread |
| Failures | `gh run view <id> -R "$REPO" --log-failed` (few samples) | failure classes |
| Releases | `gh release list -R "$REPO" --limit 100 --json tagName,publishedAt,isPrerelease`; `gh release view <tag> --json assets` | cadence, assets, notes |
| Deploys | `gh api "repos/$REPO/deployments?per_page=100"`; `.../deployments/<id>/statuses` | frequency, environments, lead time |
| Provenance | `gh attestation verify <file> -R "$REPO"` on public asset | attestation exists + verifies |

Separate `skipped`, `cancelled`, `action_required`, `startup_failure` from test failures.
Success denominator: executed runs. Duration: median/p90 `updatedAt - startedAt`. Lead time: trigger →
publication. Omit unavailable costs and unreproducible figures.

## 4. Explain it to newcomers

One pipeline per slide, 3–6 beats. Promise → workflow name → trigger → job graph → product.
Show gates and read/write boundary. Animate via `aw.lanes`, `aw.process`, `aw.cues`; Right/Space per stage.

Attach 3–10 commit-pinned YAML lines to relevant node (`refresh/evidence.mjs`, `refresh/evidence.md`,
`kind: "yaml"`). Keywords: file, trigger, job, action names. Captions: `voice.md`.
Samples without recorded query → `SYNTHETIC`.

## 5. Story strategies for Actions

Run `storytelling.md` stages 3–8 per pipeline: one dossier per slide, `workflows[]` = workflow files.
Choose a shape supported by evidence:

- **Path of a change:** one PR push → production; each band beat = workflow it crosses.
- **Release ritual:** human decision → automated gate → reproducible artefact → public promise.
- **Safety net:** what CI catches by failure class; what slips through (honest limits).
- **Speed:** duration/queue trend; dated change explains step (cache, matrix split).
- **Guardrails:** permissions, pinning, provenance, environments across fleet, with evidence.

Actions-only `deck.json` `thesis`: how repo verifies and ships. One question per pipeline-role band.
Sparse evidence → fewer bands (`default-deck-arc.md` "Few AWs or none").
