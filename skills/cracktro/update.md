---
description: "Cracktro update playbook: new release, product changes, data refresh, all checks green, Story Rank re-run, before/after captures in PR."
---

# Update an existing Cracktro

Use for: update, upgrade or refresh a deck; pick up a new release/runtime; check the deck uses Cracktro well.
Update = upgrade = one pass. Pin already current: still run usage scan, product review, data refresh,
checks and Story Rank.

Terms: `<skill-dir>` = installed skill (usually `.agents/skills/cracktro`). `<deck>`, `<slides>`,
`release` = from `.github/cracktro.md`. `<deck-url>` = served preview URL.

Rules:

- Coordinate from `<skill-dir>/coordinator-card.md`. Keep logs and captures on disk; send
  reviewers verified paths and collect text only. PR media is separate from required visual review.
- **Slide migration is child-session work, always** (`child-sessions.md`), even for one small
  slide. The coordinator edits only pins, install commands, config and CI, and runs scaffold; it never
  opens, edits or checks authored slide code (`deck/*.js`, slide blocks in `deck.js`, slide CSS).
  Reading slide code and migration output fills the coordinator's context and forces compactions.
- Scratch → ignored `.cracktro-work/update/`. Never commit installed skill, scratch or screenshots.
- `#### Frozen` slide: no touch unless user names it.
- No `.github/cracktro.md`: follow `setup.md`. Never guess paths, never scaffold replacement talk.
- Read its `audience` summary and Audience section; backfill missing context via
  [Mine the audience](setup-layout.md#mine-the-audience) before authoring. Keep the intended readers unless
  the user changes them; judge opportunities, evidence and slide complexity by their goal, tone and familiarity.
- Never invent data. Measured stays measured; label visualizations derived
  from synthetic data `SYNTHETIC` and leave conceptual visuals unlabelled.
- Check can't run (missing browser, token, prereq): report as **blocked**, not pass.

## 1. Release-notes differential

1. Baseline. Record all three; report mismatch. Layout pin = baseline (not local install, not latest).
   - `release` in `.github/cracktro.md`
   - `grep cracktro-release <deck>/runtime.js`
   - `node <skill-dir>/scaffold.mjs --version` (if installed)

   Started from deck `README.md` update steps: installed skill = target already; review before pin bump.
2. Target:

   ```sh
   gh api repos/githubnext/cracktro/releases/latest --jq '{tag_name, immutable, html_url}'
   ```

   SAML blocks `gh` and anonymous access is permitted:

   ```sh
   curl --disable -fsSL --max-time 30 https://api.github.com/repos/githubnext/cracktro/releases/latest
   ```

   Stop + report if: unverifiable, not immutable (`"immutable": true` required), baseline unclear.
   Never guess pin, downgrade, branch, SHA or `--pin`.
3. Read **every** release, baseline (exclusive) → target (inclusive), oldest first:
   `gh release view <tag> -R githubnext/cracktro`. SAML blocks `gh`: read `body` from `curl --disable -fsSL --max-time 30 "https://api.github.com/repos/githubnext/cracktro/releases/tags/$tag"`
   with `tag` set to the exact release tag. Read the matching version entries in
   [breaking-changes.md](breaking-changes.md) from the reviewed target skill. If that file is not installed yet,
   fetch it from the target tag with
   `gh api "repos/githubnext/cracktro/contents/skills/cracktro/breaking-changes.md?ref=$tag" -H "Accept: application/vnd.github.raw"`;
   SAML: `curl --disable -fsSL --max-time 30 "https://raw.githubusercontent.com/githubnext/cracktro/$tag/skills/cracktro/breaking-changes.md"`.
   If the target predates the file, use the linked changelog and merged PRs for migration details.
4. Product the talk covers (not just Cracktro). Since deck's last documented update or evidence baseline:
   product release notes, changelog, docs, merged changes → shipped features, changed behavior, retired
   capabilities. Sources unavailable → say so; never "no changes".
5. Write `.cracktro-work/update/diff.md`, one row per change:
   `release | kind (breaking/capability/fix/tooling/product) | API or file | slides | migration | verify`.

## 2. Usage scan + before captures

Map each diff row to real code:

```sh
rg -o --no-filename "CracktroDeck\.\w+|Cracktro[A-Z]\w*\.\w+|\baw\.\w+" <deck> -g '!runtime.js' -g '!*.min.js' | sort | uniq -c | sort -rn
rg -n "CracktroDeck\.create\(" <deck>
node <skill-dir>/story/check.mjs --inventory
```

Also record: slide count, bands; `#### Visualization`/`Bibliography`/`Rank`/`Evidence`/`Frozen` in `<slides>`;
`<deck>/refresh/` plans; optional engines loaded (graph, kinetic, treemap, UAS explorer, simulation,
voice); host build/test/CI hooks. Search deck, scripts, CI for each API/command a diff row names
(breaking-change entries name affected APIs).

Write `.cracktro-work/update/usage.md`: each diff row → **affects deck** | **unused** | **unclear**.

If no PR is planned or GitHub user attachment uploads are unavailable, skip
both PR capture passes. Otherwise capture **before** from the PR base with the old runtime.
Capture all slides (changed set unknown):

```sh
node <skill-dir>/verify/shoot.mjs <deck-url> --out .cracktro-work/update/before
```

No browser prereqs: report blocked; fall back to preview-loop `.stage` capture of each slide's message step.

## 3. Opportunities + change plan

Compare usage vs target: diff capabilities + guides `visual-language.md`, `slide-patterns.md`,
`data-stories.md`, `graph.md`, `kinetic.md`, `treemap.md`, `uas-explorer.md`, `simulator.md`,
`staleness.md`, `a11y.md`, `voice.md`, `speaker-notes.md`.

Look for slides that:

- manually chain graph, simulation, shader, 3D or soundtrack adapters. Give
  the slide owner the [experience migration guide](experience/upgrade.md);
  existing APIs remain supported, so don't rewrite single-purpose slides.
- hand-roll what a helper now does
- repeat an archetype inside a band
- show static text where interaction or measured data story makes takeaway clearer
- lack evidence, captions or notes
- carry stale data

Write `.cracktro-work/update/opportunities.md`: `slides | takeaway sharpened | capability | effort |
adopt/skip + reason`. Adopt only if takeaway clearer, evidence fits, layout `visualization` respected.
Never restyle just to use new thing.

Product rows:

- Update affected slide first.
- Add/remove/reorder only if: distinct new takeaway, claim now obsolete, or story sequence changed.
- No real story change: keep sequence + design.

Data (always): refresh due measurements via the host's per-slide plans (`data-refresh.md`), incl. dates, notes,
evidence touched by changed values. Source unverifiable: keep last verified snapshot + date, report gap,
never call it fresh.
For [cited sources](bibliography.md), review changed records against all citing slides before
re-verifying. Don't silently replace editions or rewrite unchanged records from the network.

## 4. New runtime

### Runtime-only refresh

To copy runtime files from the skill already on disk without rebuilding or
migrating a deck, run `node <skill-dir>/update.mjs <deck>`. It refreshes core
files and optional modules used by the deck, preserving the HTML, slides,
captions, and layout pin. It does not install a release or add script tags.
Use `--with <module,module>` to include optional modules explicitly.
For layouts sharing a `runtime` directory, refresh the combined module set without editing HTML:
`node <skill-dir>/scaffold.mjs --runtime-only --root . --root demos/example`
(include the runtime owner and repeat `--root` for all consumers). A consumer alone never refreshes
the shared directory. Both modes refresh dependencies referenced by literal deck-relative imports
and worker model URLs. Omit `--runtime-only` when changing script locations or adding page scripts.
To refresh only legacy local mirrors of a shared runtime, use `update.mjs --shared-runtime <deck>`:
it refreshes only vendored engine files and completes the core file set
if a local `runtime.js` mirror already exists.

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
- Optional modules (`sim`, `pipeline`, `pde1d`, `physics2d`, `kinetic`, `treemap`, `graph`, `uas`) are copied
  only when `index.html`, `deck.js` or `deck/<id>.js` reference their global or file (`CracktroSim`,
  `CracktroGraph`, `graph.js`, …); Cracktro's `#feature-*` demo data (`assets/graph/gh-aw-go.*`,
  `assets/uas/synthetic-fan-out.jsonl`) only while a slide loads it by that path. The scaffold prints
  `optional: …`. For a standalone deck, remove unused engine files manually. For shared decks,
  scaffold automatically removes verified local copies after switching the script links; review
  any files it reports as different from the installed engine.
- Add a module: write the slide using its global (plus its `<script>` tag, e.g. `sim.js` after `runtime.js`)
  and rerun `node <skill-dir>/scaffold.mjs`, or copy it ahead with `node <skill-dir>/scaffold.mjs --with graph,uas`
  (comma-separated; `uas`, `pipeline`, `pde1d` and `physics2d` bring `sim`).
- Pin unchanged: reinstall pinned release / rerun scaffold only to fix missing or stale tooling + engine.

Even when the pin is unchanged, run `node <skill-dir>/split-slides.mjs` before
starting slide work. This mechanical conversion keeps the layout path and slide
contents intact. Commit the ordered index and sibling `slides/<id>.md` files
together before branching children. Already split: validates without rewriting.
Update any host code parsing raw index text to use `loadSlides(file)` from the
target build package. See [one file per slide](slides.md#one-file-per-slide).

To verify preservation before making slide edits, save the original monolithic
file before splitting:

```sh
mkdir -p .cracktro-work/update
cp path/to/slides.md .cracktro-work/update/slides.before.md
node <skill-dir>/split-slides.mjs
```

Save this as `.cracktro-work/update/verify-split.mjs` to compare the saved file
with the expanded split list. Adjust the import if Cracktro is installed
somewhere other than `.agents/skills/cracktro`:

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

Run it with the saved path and configured `<slides>` path immediately after
splitting, before intentional slide edits:

```sh
node .cracktro-work/update/verify-split.mjs .cracktro-work/update/slides.before.md path/to/slides.md
```

At that point any mismatch is a failed preservation check. Later fragment edits
or index reordering intentionally produce a mismatch.

## 5. Lint, build, fix all

Run every applicable check. Fix each finding at source. No silencing, no loosened threshold, no ignore —
except guide-documented opt-out for intentional decoration. Findings in slide code go to that slide's
migration child (§6.1), never an inline coordinator fix.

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

1. Each **affects deck** row, oldest release first. Deck-wide rows (pins, config, CI, scaffold output):
   coordinator applies them. Rows touching authored slide code: group by slide and dispatch **one
   Slide producer child per affected slide** with a `Migration` brief (`child-sessions-roles.md`
   §Brief template): its diff rows with migration and verify steps, `rank.mjs locate` ranges, reviewed
   release, distinct preview port. Up to four in parallel with distinct preview ports (`--port 0`);
   the child applies them, runs each verify check and the card checklist, and replies with SHA and
   results. Record each result in `diff.md`.
   - **unclear** row: dispatch it to the slide's migration child to resolve from code; never assume unused.
   - Target guides/starter = reference, never replacement for talk.
   - Monolithic `deck.js` or multi-slide `deck/*.js` flagged by `deck/one-file-per-slide`: one dedicated
     child runs `node <skill-dir>/split-deck.mjs` (preview with `--dry-run`) before any per-slide
     migration child starts, to split into `<deck>/deck/<id>.js`,
     lift shared helpers into `kit` and update `index.html` `<script>` tags. It keeps
     existing slide order, not a conflicting `<slides>` order. `scope: true` does not scope styles inserted
     inside a builder or shared CSS; review those for collisions. `--check` alone does not prove
     equivalence: compare navigation, steps and styling in the browser.
   - Deck composing SVG markup strings or passing `innerHTML`/`outerHTML` to `h()`/`s()`: the runtime
     throws at startup (`Pass DOM children instead of innerHTML` or `Pass SVG DOM children built with
     s() instead of markup strings`). Migrate per [breaking changes v0.1.15](breaking-changes.md#v0115);
     scaffold never rewrites authored modules.
2. Apply **adopt** rows, product slide changes, data refresh.
   - Keep in sync: canonical slide list, deferred script tags, notes, captions, evidence
     (`SKILL.md` §Agent navigation and maintenance).
   - One child session per slide, up to four in parallel with distinct preview ports (`--port 0`): `child-sessions.md` +
     `story-rank-remake.md` §Remaking the selected slides. Keep slide id, `<slides>` section, voice,
     verified evidence.
3. Merge each child serially → regenerate and commit captions (`node <skill-dir>/scaffold.mjs --reading`
   or host build) → archive the finished child session (`archive_session`) → rerun step 5.
   After each merge, and after any fix that changes the integrated SHA, dispatch a fresh read-only
   Integrated verifier (`child-sessions-review.md` §Integrated revision verification) with the full SHA,
   changed slide IDs and required host checks; never reuse earlier captures, check results or reviewer scores.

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

Not: slide ranked last with sound scores. For every deck, check the actual final slide separately
and apply the [90/100 finale gate](story-rank-procedure.md#finale-gate) before handing off the update.

Child gets: compact inline brief, same reviewed release for child-local install, `remake-card.md`
as its only skill preload, current source ranges and inputs (`child-sessions-handoff.md`). Ranking session
alone merges, regenerates captions and runs `rank.mjs store` (`story-rank-remake.md` §Parallel sessions); merge,
archive and re-verify as in step 6.3. Re-rank remade slides, store, rerun step 5 after the last merge.
Preview or rank prereqs missing: report blocker; no guessed scores, no evidence-free remakes.

## 8. After captures + report

Skipped PR captures in §2? Go straight to **Report**. Otherwise capture **after** for slides changed by
code, data, runtime or remake, same viewport and theme:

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
