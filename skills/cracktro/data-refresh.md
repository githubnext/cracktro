# Cracktro data-slide refresh convention

Load when adding, changing or refreshing a slide that shows measured data. Every such slide has a refresh plan; load
only the plan for the slide you are refreshing. Read its `## Story` section for the thesis and reconsider conditions.

| Task | Load |
|---|---|
| Live data on stage (`Slide.liveData`, `--live-repo`, registered queries, verifying both modes) | [data-refresh-live.md](data-refresh-live.md) |
| Show evidence excerpts (not measured data): add, check, re-pin | [refresh/evidence.md](refresh/evidence.md) |
| Cite a dataset or method alongside its reproducible measurement | [Bibliography](bibliography.md); keep the refresh plan and check the cited version when refreshing |
| Proving derived figures | [lean.md](lean.md) and "Formalize refresh math in Lean" below |

## Log downloads and scratch

`gh aw logs --json` still downloads artifacts and writes local files (default `.github/aw/logs`); `--json` only
changes the report format. Check `gh aw logs --help` for the installed flags.

```bash
mkdir -p .cracktro-work/logs
gh aw logs <workflow> --repo "$REPO" -c 10 --json \
  -o .cracktro-work/logs > .cracktro-work/runs.json
```

- Bound workflow, count and dates to the refresh window. Request only needed artifact sets with `--artifacts` when
  supported; no `--no-download` flag exists.
- After recording the reproducible query and validated aggregate, delete only the disposable run folders/reports.
- Never commit raw logs or expose private content on a public slide.

## Convention (required for any new or changed data slide)

**Files**

- Plan: `refresh/<slug>.md`; slug = kebab-case slide heading without slide number (e.g. `scan-fix-learn`).
- Location: the `refresh/` folder beside the layout's `slides` file (e.g. `.github/cracktro/refresh/<slug>.md`), never
  the skill folder (`gh skill update` overwrites it). Plans and per-slide helpers source shared helpers from the
  installed skill.
- Optional helper `refresh/<slug>.sh` or `.mjs`: read-only (gh, git and jq only; plus the read-only `az`/`ado-aw`
  commands in `ado-pipelines.md` §2 for Azure DevOps, or `adx/dashboard.mjs` with Kusto via the MCP per
  `adx-dashboard.md` §8 for ADX), no secrets, prints JSON. Run it once and confirm it reproduces the baseline.
- Work IQ snapshots: refresh manually in a confirmed private or internal checkout per
  [workiq.md](workiq.md#5-snapshots-and-refresh). Save only cleared, non-sensitive aggregates and provenance. Never
  write PII, private or sensitive data, or raw results to files, even scratch. Never script MCP calls or register Work
  IQ as a live feed.

**Repository**

- Never hard-code the slug. After `. <skill-dir>/refresh/repo.sh`, write `-R "$REPO"`, `repos/$REPO/...` and
  `repo:$REPO` (double-quoted).
- `.sh` helpers source the skill's `refresh/repo.sh`; `.mjs` helpers import `repo` from `refresh/repo.mjs` and call
  `repo()` only where needed (importing has no side effects). Resolution order: `$REPO`, `$GH_REPO`,
  `$GITHUB_REPOSITORY`, `gh repo view`, `origin` remote.
- The `Repo` column says `$REPO`; name another repository only when the slide measures it (`scan-fix-learn`).

**Front matter**

- `name: cracktro-refresh-<slug>`
- `description: Recompute the measured data on the cracktro "<Title>" slide and update deck.js.`

**Sections, in this order**

- `## Workflows mined`: table `Workflow file | Repo | Role in the slide's flow | Signal mined`, one row per agentic
  workflow whose output was counted, including indirect ones (assigners, reviewers identified by footer). Use the real
  file name and check it exists. Add a "Copilot coding agent (not a workflow)" row when its work is counted.
- `## 1. Slide`: the `// <Title>` marker, CSS prefix, and the exact constants and strings holding data.
- `## 2. Window & snapshot`: window dates, snapshot date, how to roll them forward; for new or reworked measured
  slides, the [data delivery choice](#choose-snapshot-or-live-at-design-time) and rationale.
- `## 3. Sources`
- `## 4. Queries`: exact copy-paste commands with filters, output shape, and current values as baseline.
- `## 5. Update steps`: numbers, the slide's window label, speaker notes (disclose synthetic data only when
  visualized), the slide's Exception bullet in `content-rules.md`, baselines in the companion Lean file.
- `## 6. Validation`: `node --check`, a preview screenshot, the content rules, `lean <slide-id>.lean` plus the
  intent/math review.
- `## 7. Pitfalls`: result caps (gh search stops at 1,000), fuzzy title search (filter with `startswith`), any number
  that doesn't reproduce and why.
- `## Lean` (required when the slide shows any formula, threshold or derived figure; omit for pure counts): the
  companion `.lean` path and a table `Claim on slide | Lean theorem | Code (path:line)`, one row per derived figure.
- `## Story` (required for slides built or reworked with `storytelling.md`, optional otherwise): one fenced block with
  info string `json story` holding the dossier. Keep it after every refresh procedure section so long dossiers can't
  push queries, update steps or validation beyond the 8,000-byte prompt-file prefix.

**Rules**

- Plans stay ≤ ~150 lines, imperative and token-efficient.
- The slide states its data window and snapshot date in a caption or panel label.
- When adding or changing a data slide, update its refresh plan, its `content-rules.md` Exception bullet and the
  host's refresh-plan table in the same change.
- When a refresh shows a published number is wrong (result cap, parsing bug), fix the slide, notes, Exception bullet
  and plan baseline together.
- Story on refresh: follow `storytelling.md` "Refresh policy": update `## Story` evidence values and windows, keep the
  narrative while thesis and beats stay true, rerun the story stages when a `reconsider` condition fires or evidence
  contradicts the thesis. Run `node .github/skills/cracktro/story/check.mjs` (exit 0).
- Derived math: formalize and validate in Lean on every add and refresh (below). Report unchecked proofs as unverified.
- Repo widgets (`repoWidget(id, name, stars, cls)` in `deck.js`) show the hard-coded `stars` default and fetch live
  counts on https pages only. Refresh the default with `gh api repositories/<id> --jq .stargazers_count` and update the
  snapshot date in the slide's Exception bullet.

## Choose snapshot or live at design time

Before selecting a visualization, record `Data delivery: snapshot` or `Data delivery: snapshot + live` with a
one-sentence rationale under the plan's `## 2. Window & snapshot`. Slides without measured data skip this.

- **Snapshot only (default):** a reviewed, bundled dataset. Choose it when exact values, cohort, comparison or threshold
  support the headline, evidence, captions or narration, or when the query is slow, unbounded or can't return
  audience-safe data. Refresh before presenting; revisit the story if the new snapshot contradicts it.
- **Snapshot + live:** always render the complete bundled snapshot first, even on an authenticated preview. Add a
  clearly labelled live region only when a valid result arrives and freshness helps the audience; never overwrite the
  snapshot or its provenance. Name the live fields, query id and reviewed miner, and record window and as-of labels per
  region. Check that empty, longer or larger valid results still fit, comparisons stay honest and the reveal step is
  preserved. Use only a registered query on the authenticated local preview server. Implement and verify per
  [data-refresh-live.md](data-refresh-live.md).

## Slide refresh plans

Keep the deck's plan table (`| Slide | Refresh skill |`, one row per measured slide) in the host's own
`data-refresh.md` beside its `refresh/` folder, not in the skill. Worked example: the gh-aw deck's
[refresh plans](https://github.com/github/gh-aw/blob/main/docs/src/cracktro/data-refresh.md) and
[recipes](https://github.com/github/gh-aw/tree/main/docs/src/cracktro/refresh).

## Formalize refresh math in Lean

A refresh can silently break the math or falsify wording (a "grows" that now shrinks, a share past 100%, a median
flipped by an even count). Formalize once, revalidate every refresh, following [lean.md](lean.md):

1. **Inventory** every formula, threshold and derived figure on the slide, its notes and its `## Story` ledger, with
   the wording that states it and the code that computes it (`refresh/<slug>.mjs`, a `jq` expression in
   `## 4. Queries`, the `deck.js` constant). Pure counts need no proof.
2. **Formalize** in `<slide-id>.lean` next to the plan: a `def` per formula mirroring the code exactly (rounding,
   integer division, clamping, empty windows), a general `theorem` per property the wording relies on, and a baseline
   `theorem` per shown figure, each with `-- intent:` and `-- code:` comments.
3. **Validate**: `lean <slide-id>.lean` exits 0 with no `sorry`; run `lean.md` "Review intent, Lean and code".
4. **On every refresh**: update baseline theorems in the same change as `deck.js`, recheck and re-read the wording.
   When a value breaks a theorem or falsifies the wording, fix the slide text, notes and ledger; never adjust numbers,
   weaken the theorem or add an unstated hypothesis. When refresh code or a query changes, update the mirroring `def`
   and repeat the review.
5. **Report** per figure: claim, theorem, code location, and whether intent, Lean and code agree; list unverified
   claims separately.
