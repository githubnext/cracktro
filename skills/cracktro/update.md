---
description: "Cracktro update playbook: new release, product changes, data refresh, all checks green, Story Rank re-run, before/after captures in PR."
keywords: update, upgrade, release notes, usage scan, data refresh, before and after, upgrade-graph.mjs
---

# Update an existing Cracktro

For `cracktro.workspace.json`, take the release baseline from the workspace,
review usage in every member, then use [workspace upgrade and rollback](workspaces.md#upgrade-and-rollback)
instead of repinning or scaffolding an individual runtime.

Update, upgrade, refresh or audit in one pass. Even at current pin, run usage scan, product review,
data refresh, checks and Story Rank.

`<skill-dir>` = install (usually `.agents/skills/cracktro`). `<deck>`, `<slides>`, `release`
← `.github/cracktro.md`. `<deck-url>` = preview.

- Follow `<skill-dir>/coordinator-card.md`. Logs/captures → disk. Reviewers get verified paths,
  return text only. PR media ≠ visual review.
- **Slide migration is child-session work, always** (`child-sessions.md`). Coordinator: edit only
  pins, install commands, config and CI; run scaffold. Never open, edit or check authored code
  (`deck/*.js`, slide blocks in `deck.js`, slide CSS).
- Scratch → ignored `.cracktro-work/update/`. Never commit installed skill, scratch or screenshots.
- `#### Frozen` slide: no touch unless user names it.
- No `.github/cracktro.md`: follow `setup.md`. Never guess paths, never scaffold replacement talk.
- Read layout `audience` summary and Audience section; [backfill](setup-layout.md#mine-the-audience)
  before authoring. Preserve audience unless asked. Match opportunities, evidence and complexity
  to goal, tone and familiarity. Inherit `## Creative direction` and storyboard
  cues in briefs and review. For a requested redirect, [revisit affected decisions](creative-direction.md)
  after research; don't require a new interview or contract for routine maintenance.
- Never invent data. Measured stays measured; label visualizations derived
  from synthetic data `SYNTHETIC` and leave conceptual visuals unlabelled.
- Check can't run (missing browser, token, prereq): report as **blocked**, not pass.

## 1. Release-notes differential

1. Baseline = layout pin. Record all three; report mismatch:
   - `release` in `.github/cracktro.md`
   - `grep cracktro-release <deck>/runtime.js`
   - `node <skill-dir>/scaffold.mjs --version` (if installed)

   Deck `README.md` update → target already installed. Review before bump.
2. Target:

   ```sh
   gh api repos/githubnext/cracktro/releases/latest --jq '{tag_name, immutable, html_url}'
   ```

   SAML blocks `gh` and anonymous access is permitted:

   ```sh
   curl --disable -fsSL --max-time 30 https://api.github.com/repos/githubnext/cracktro/releases/latest
   ```

   Require verified `"immutable": true` and clear baseline; else stop and report.
   No guessing, downgrade, branch, SHA or `--pin`.
3. Read **every** release, baseline (exclusive) → target (inclusive), oldest first:
   `gh release view <tag> -R githubnext/cracktro`. SAML blocks `gh`: read `body` from `curl --disable -fsSL --max-time 30 "https://api.github.com/repos/githubnext/cracktro/releases/tags/$tag"`
   using exact `tag`. Read matching [breaking changes](breaking-changes.md) from reviewed
   target skill. Not installed → fetch target tag:
   `gh api "repos/githubnext/cracktro/contents/skills/cracktro/breaking-changes.md?ref=$tag" -H "Accept: application/vnd.github.raw"`;
   SAML: `curl --disable -fsSL --max-time 30 "https://raw.githubusercontent.com/githubnext/cracktro/$tag/skills/cracktro/breaking-changes.md"`.
   Target predates file → linked changelog and merged PRs.
4. Since last documented deck update or evidence baseline: product release notes, changelog,
   docs, merges → shipped, changed, retired features. Missing sources → disclose, never "no changes".
5. Write `.cracktro-work/update/diff.md`, one row per change:
   `release | kind (breaking/capability/fix/tooling/product) | API or file | slides | migration | verify`.

## 2. Usage scan + before captures

Map each diff row to real code:

```sh
rg -o --no-filename "CracktroDeck\.\w+|Cracktro[A-Z]\w*\.\w+|\baw\.\w+" <deck> -g '!runtime.js' -g '!*.min.js' | sort | uniq -c | sort -rn
rg -n "CracktroDeck\.create\(" <deck>
node <skill-dir>/story/check.mjs --inventory
```

Record slide count, bands, `#### Visualization`/`Bibliography`/`Rank`/`Evidence`/`Frozen` in `<slides>`,
`<deck>/refresh/` plans, loaded engines and host build/test/CI hooks. Search deck, scripts and CI
for each changed API or command.

Write `.cracktro-work/update/usage.md`: each diff row → **affects deck** | **unused** | **unclear**.

No PR or GitHub attachment uploads unavailable, skip both PR capture passes.
Otherwise capture **before**: PR base, old runtime, all slides.

```sh
node <skill-dir>/verify/shoot.mjs <deck-url> --out .cracktro-work/update/before
```

Missing browser prerequisites → report blocked; fallback `.stage` preview capture per message step.

## 3. Opportunities + change plan

Compare usage vs target: diff capabilities + guides `visual-language.md`, `slide-patterns.md`,
`data-stories.md`, `graph.md`, `kinetic.md`, `treemap.md`, `uas-explorer.md`, `simulator.md`,
`staleness.md`, `a11y.md`, `voice.md`, `speaker-notes.md`.

Flag hand-rolled helpers, repeated in-band archetypes, static text better shown interactively
or through measurement, missing evidence/captions/notes and stale data. When crossing the
animation graph v2 boundary after v0.11.5, start the [migration playbook](animation-graph-v2.md)
before refreshing the runtime. Record a **breaking**
row for authored slide declarations and a separate row for shared `loopFor` or adapter code.
Scaffolding alone does not convert those sources.

Write `.cracktro-work/update/opportunities.md`: `slides | takeaway sharpened | capability | effort |
adopt/skip + reason`. Adopt only if takeaway clearer, evidence fits, layout `visualization` respected.
Never restyle just to use new thing.

Product rows: update affected slides first. Keep sequence and design unless a new takeaway,
obsolete claim or changed story order warrants adding, removing or reordering slides.

Always refresh due measurements per slide plan (`data-refresh.md`), including dates, notes,
affected evidence. Unverifiable → retain last verified dated snapshot, report gap, never call fresh.
Changed [citations](bibliography.md) → review all uses before reverification.
No silent edition swaps or network rewrites of unchanged records.

## 4. New runtime

### Runtime-only refresh

Refresh from installed skill without installing, rebuilding, migrating or changing HTML, slides,
captions or layout pin:

- `node <skill-dir>/update.mjs <deck>`: core and used modules; `--with <module,module>` adds optional modules.
- Shared `runtime`: `node <skill-dir>/scaffold.mjs --runtime-only --root . --root demos/example`.
  Include owner and `--root` per consumer; a consumer alone cannot refresh shared files.
- Both refresh literal deck-relative imports and worker model URLs. Omit `--runtime-only` to
  move or add page scripts.
- Legacy local mirrors: `update.mjs --shared-runtime <deck>` refreshes vendored engines only;
  completes the core set if a local `runtime.js` exists.

For a full release upgrade, continue with the reviewed target below.

```sh
gh skill install githubnext/cracktro "skills/cracktro@<target-tag>" --agent universal --force </dev/null
node <skill-dir>/scaffold.mjs --version
node <skill-dir>/scaffold.mjs
grep cracktro-release <deck>/runtime.js
```

- Use the actual installed `<skill-dir>`.
- SAML blocks repo: use the [anonymous `curl` fallback](setup-install.md#when-saml-blocks-github-cli), same tag.
  Install fails: stop + report; no method/tag switch.
- No silent overwrite of local skill/runtime customizations.
- Bump together: `release` in `.github/cracktro.md`, documented install command, CI/build/publish pins.
- Stamp must equal target.
- Scaffold refreshes engine only. Authored slides, shared deck code, HTML, captions kept → migrate in step 6.
- `optional: …`: scaffold copies `sim`, `pipeline`, `pde1d`, `physics2d`, `kinetic`, `treemap`,
  `graph`, `uas` only on global/file references (`CracktroSim`, `CracktroGraph`, `graph.js`)
  in `index.html`, `deck.js` or `deck/<id>.js`. `#feature-*` data (`assets/graph/gh-aw-go.*`,
  `assets/uas/synthetic-fan-out.jsonl`) requires exact slide path reference.
  Standalone → remove unused engines manually. Shared → scaffold switches links then removes
  verified copies. Review reported differences.
- Add module → reference global, add `<script>` (`sim.js` after `runtime.js`), rerun
  `node <skill-dir>/scaffold.mjs`. Or pre-copy: `node <skill-dir>/scaffold.mjs --with graph,uas`
  (comma-separated; `uas`, `pipeline`, `pde1d`, `physics2d` bring `sim`).
- Pin unchanged: reinstall pinned release / rerun scaffold only to fix missing or stale tooling + engine.

Before slide work run `node <skill-dir>/split-slides.mjs` even at unchanged pin (already split: validate only).
Preserve layout path and content. Commit index and `slides/<id>.md` together before child
branches. Switch host index parsers to target `loadSlides(file)` ([one file per slide](slides.md#one-file-per-slide)).
Save the monolith first:

```sh
mkdir -p .cracktro-work/update
cp path/to/slides.md .cracktro-work/update/slides.before.md
node <skill-dir>/split-slides.mjs
```

Save as `.cracktro-work/update/verify-split.mjs`; adjust import to actual install:

```js
import { readSlidesMarkdown } from "../../.agents/skills/cracktro/build/slides.js";

const [beforePath, splitPath] = process.argv.slice(2);
if (!beforePath || !splitPath) throw new Error("Pass the saved and split slide paths.");

if (readSlidesMarkdown(beforePath) !== readSlidesMarkdown(splitPath)) {
  console.error("Mismatch: split Markdown differs from the original.");
  process.exitCode = 1;
} else {
  console.log("Exact Markdown round-trip.");
}
```

Compare saved and configured `<slides>` immediately, before edits or reordering:

```sh
node .cracktro-work/update/verify-split.mjs .cracktro-work/update/slides.before.md path/to/slides.md
```

Any mismatch now fails preservation.

## 5. Lint, build, fix all

Run all applicable checks. Fix at source; never silence, ignore or loosen thresholds.
Only documented intentional-decoration opt-outs. Slide findings → migration child (§6.1), never coordinator.

```sh
node <skill-dir>/scaffold.mjs --reading   # static deck; host build regenerates captions itself
for f in <deck>/*.js <deck>/deck/*.js; do node --check "$f"; done
node <skill-dir>/scaffold.mjs --validate-sources
node <skill-dir>/build/cli.mjs --check --lint
node <skill-dir>/story/check.mjs
node <skill-dir>/refresh/evidence.mjs
node <skill-dir>/verify/arrows.mjs <deck>
node <skill-dir>/verify/smoke.mjs <deck-url>
node <skill-dir>/verify/overflow.mjs <deck-url>
```

Plus:

- Host build (captions, slide index, JSON-LD) + host tests.
- Recorded voice: regenerate affected clips, check sync (`voice.md`).
- Preview loop (`SKILL.md`): launch, navigation, step through changed slides, evidence links, clipping,
  `create` warnings, console errors.

## 6. Apply findings

1. **affects deck**: oldest first. Pins, config, CI, scaffold → coordinator. Authored code →
   **one Slide producer child per affected slide** with a `Migration` brief (`child-sessions-roles.md`
   §Brief template): diff rows, migration and verify steps, `rank.mjs locate` ranges, reviewed
   release, preview port. Up to four in parallel, distinct `--port 0` previews.
   Child applies rows, runs verify steps and card checklist, returns SHA/results. Log each in `diff.md`.
   - **unclear** → migration child checks code; never assume unused.
   - Target guides/starter = reference, never replacement.
   - **Animation graph v2** → assigned child runs
     `node <skill-dir>/engine/upgrade-graph.mjs --json <deck>/deck/<id>.js` first.
     Review `changes` and `manual`, repeat with `--write` on that file only, then follow
     [the v2 migration playbook](animation-graph-v2.md#3-convert-one-slide-at-a-time) and verify the rendered result.
     Assign shared `deck.js` separately. Don't bulk-write across frozen or unassigned slides.
   - `deck/one-file-per-slide` flags monolithic `deck.js` or multi-slide `deck/*.js` →
     dedicated child runs `node <skill-dir>/split-deck.mjs` (`--dry-run` first) before migration children.
     Split into `<deck>/deck/<id>.js`; lift shared helpers to `kit`; update `index.html` `<script>`
     tags. Preserve existing order over conflicting `<slides>`. Check builder styles/shared CSS
     for collisions (`scope: true` excludes both). Compare navigation, steps and styling in browser;
     `--check` alone insufficient.
   - SVG strings or `innerHTML`/`outerHTML` passed to `h()`/`s()` → startup error
     (`Pass DOM children instead of innerHTML` or `Pass SVG DOM children built with s() instead of markup strings`).
     [Migrate v0.1.15](breaking-changes.md#v0115); scaffold leaves authored modules untouched.
2. Apply **adopt** rows, product slide changes, data refresh.
   - Keep in sync: canonical slide list, deferred script tags, notes, captions, evidence
     (`SKILL.md` §Agent navigation and maintenance).
   - One child session per slide, up to four in parallel with distinct preview ports (`--port 0`): `child-sessions.md` +
     `story-rank-remake.md` §Remaking the selected slides. Keep slide id, `<slides>` section, voice,
     verified evidence.
3. Merge each child serially → regenerate and commit captions (`node <skill-dir>/scaffold.mjs --reading`
   or host build) → archive the finished child session (`archive_session`) → rerun step 5.
   Every merge or SHA-changing fix → fresh read-only Integrated verifier (`child-sessions-review.md`
   §Integrated revision verification). Supply full SHA, changed IDs and host checks.
   Never reuse earlier captures, results or scores.

## 7. Story Rank again

Always, even data-only refresh. Procedure: `<skill-dir>/story-rank-procedure.md`.

- Fresh full-motion extract (`?motion=1`). Preview serves stale metadata → regenerate first.
- Delegate the initial rank pass, like every later revision, to the Integrated verifier (step 6.3).
- Have the band reviewer confirm low scores against rendered captures. Flags ≠ scores.
- `signals --fresh` if diff changed runtime, extractor or rubric, or stored ranks predate target.
  Else judge `signals` list (includes every step-6 slide).

Remake, worst first, within the [shared refinement budget](story-rank-procedure.md#bounded-refinement),
one child session per slide. Record rounds and phases in the [generation journal](story-rank-procedure.md#generation-report):

- confirmed rubric score 0 or 1
- score dropped after update
- deferred **adopt** that explains a weak criterion
- `default-deck.md` decks: any non-frozen ranked slide below the **70/100** floor or fewer than 80% of slides at the **85/100** target

Last place alone ≠ failure. Every deck → check actual last slide against
[90/100 finale gate](story-rank-procedure.md#finale-gate) before handoff.

Child: compact inline brief, same reviewed local release, `remake-card.md` only preload,
current ranges/inputs (`child-sessions-handoff.md`). Ranking session alone merges, regenerates
captions and runs `rank.mjs store` (`story-rank-remake.md` §Parallel sessions).
Merge, archive, reverify per 6.3. Final merge → rerank remakes, store, rerun §5.
Missing preview/rank prerequisites → report blocker. No guessing or evidence-free remakes.

## 8. After captures + report

Skipped §2 PR captures → **Report**. Else capture **after** for code/data/runtime changes and
remakes, same viewport and theme:

```sh
node <skill-dir>/verify/shoot.mjs <deck-url> <changed-ids> --out .cracktro-work/update/after
```

Embed the **Before / after** table in the PR description.
Follow [PR screenshots](readme-gallery.md#pr-screenshots).

**Report**:

- old → new release (or "stayed pinned")
- each migration + verify result
- adopted / skipped opportunities
- Story Rank before → after totals, remaining weak slides
- reviewed diff: pins, engine files, authored changes, tracked generated outputs
- changed in talk vs only refreshed
- checks: passed / failed / blocked

Do not publish unless asked.
