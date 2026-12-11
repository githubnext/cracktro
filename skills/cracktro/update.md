---
description: "Cracktro update playbook: move a deck to a newer Cracktro release, follow product changes, refresh data, fix every check and re-rank the slides."
applyTo: "<deck>/**,<slides>,.github/cracktro.md"
---

# Update an existing Cracktro

Follow this playbook when asked to update, upgrade or refresh an existing deck,
pick up a new Cracktro release or runtime, or check whether a deck uses
Cracktro well. Update and upgrade are the same pass: a deck whose pin is
already current still gets the usage scan, product review, data refresh,
checks and Story Rank.

`<skill-dir>` is the installed skill directory (usually
`.agents/skills/cracktro`). `<deck>`, `<slides>` and `release` come from
`.github/cracktro.md`. Work from the repository root and keep scratch notes in
the ignored `.cracktro-work/update/`. Never commit the installed skill or the
scratch folder. Preserve existing worktree changes. Leave frozen slides (a
`#### Frozen` field) alone unless the user names them. If `.github/cracktro.md`
is missing, follow `setup.md` instead of guessing paths or scaffolding a
replacement talk.

## 1. Read the release-notes differential

1. Record the baseline: `release` from `.github/cracktro.md`, the deck stamp
   (`grep cracktro-release <deck>/runtime.js`) and, if installed,
   `node <skill-dir>/scaffold.mjs --version`. Report any mismatch; the layout
   pin is the baseline, not the local installation or the latest release.
   When started from the deck `README.md` update steps, the installed skill is
   already the target: review it before changing the pin.
2. Find the target:

   ```sh
   gh api repos/githubnext/cracktro/releases/latest --jq '{tag_name, immutable, html_url}'
   ```

   If an enterprise SAML token cannot read the public repository, verify it on
   the [public releases page](https://github.com/githubnext/cracktro/releases)
   without the restricted account. Stop and report if no release can be
   verified, it is not immutable or the baseline is unclear. Never guess a pin,
   downgrade, or use a branch, SHA or `--pin`.
3. Read **every** release after the baseline (exclusive) through the target
   (inclusive) with `gh release view <tag> -R githubnext/cracktro`, oldest
   first, plus the target's `<skill-dir>/release-notes.md` breaking-change
   entries; follow linked changelogs or PRs for missing details. Write
   `.cracktro-work/update/diff.md` with one row per change: release, kind
   (breaking, new capability, fix, tooling), affected API or file, and the
   entry's migration and verification steps.

4. Review the **product covered by the talk**, not just Cracktro's releases.
   From the deck's last documented update or evidence baseline, check the
   product's release notes, changelog, docs or merged changes for shipped
   features, changed behavior and retired capabilities, and add each verified
   change to `diff.md` with the slides it touches. If sources are unavailable,
   say so rather than reporting no changes.

If the pin is already current, keep the release rows empty, skip step 4's
version bump and continue: the rest of the playbook still applies.

## 2. Scan current usage

Inventory what the deck uses today so each diff row maps to real code:

```sh
rg -o --no-filename "CracktroDeck\.\w+|Cracktro[A-Z]\w*\.\w+|\baw\.\w+" <deck> -g '!runtime.js' -g '!*.min.js' | sort | uniq -c | sort -rn
rg -n "CracktroDeck\.create\(" <deck>
node <skill-dir>/story/check.mjs --inventory
```

Also record the slide count, bands and `#### Visualization`, `#### Rank`,
`#### Evidence` and `#### Frozen` fields in `<slides>`, refresh plans under
`<deck>/refresh/`, optional engines the deck loads (graph, kinetic, treemap,
UAS explorer, simulation, voice) and host build, test and CI integrations.
Search the deck, scripts and CI for every API or command named by a diff row
(each release-notes entry says where to look). Save the result as
`.cracktro-work/update/usage.md`, marking each diff row **affects deck**,
**unused** or **unclear**.

Before changing anything, serve the deck and capture the **before** baseline
of every slide, still on the old runtime:

```sh
node <skill-dir>/verify/shoot.mjs <deck-url> --out .cracktro-work/update/before
```

Slides changed later in the update are not known yet, so capture them all.
If the browser prerequisites are missing, report it and use preview-loop
`.stage` captures of each slide's message step instead.

## 3. Identify opportunities and decide what to change

Compare the usage scan with what the target release offers: the diff's new
capabilities and the current guides (`visual-language.md`, `slide-patterns.md`,
`data-stories.md`, `graph.md`, `kinetic.md`, `treemap.md`, `uas-explorer.md`,
`simulator.md`, `staleness.md`, `a11y.md`, `voice.md`, `speaker-notes.md`).
Look for slides that hand-roll something a helper now does, repeat an
archetype within a band, show static text where an interaction or measured
data story would make the takeaway clearer, miss evidence, captions or notes,
or carry stale data.

Write `.cracktro-work/update/opportunities.md` with one row per candidate:
slide ids, the takeaway it would sharpen, the capability, effort and a
decision (**adopt** or **skip** with a reason). Adopt only where it makes an
existing takeaway clearer, fits the evidence and respects the layout's
`visualization` preference; never restyle the deck just to use something new.

For each product row, update the affected slide first. Add, remove or reorder
slides only when a change adds a distinct takeaway, makes a claim obsolete or
changes the story's sequence. With no meaningful story change, leave the slide
sequence and design alone. Either way, refresh due measurements with the
existing per-slide plans in `data-refresh.md`, including dates, notes and
evidence affected by changed values; if a source cannot be verified, keep the
last verified snapshot with its date and report the gap, never presenting it
as fresh.

## 4. Pick up the new runtime

Install the verified target tag as local tooling, then refresh the engine:

```sh
gh skill install githubnext/cracktro "skills/cracktro@<target-tag>" --agent universal --force </dev/null
node <skill-dir>/scaffold.mjs --version
node <skill-dir>/scaffold.mjs
grep cracktro-release <deck>/runtime.js
```

Use the actual installed `<skill-dir>`. If the SAML token cannot read the
repository, use the Git-based install in `setup.md` with the same tag; if the
chosen install fails, stop and report rather than switching methods or tags.
Do not silently overwrite local skill or runtime customizations. Update
`release` in `.github/cracktro.md`, the documented install command and any CI,
build or publishing pins together. Confirm the runtime stamp matches the
target. Scaffold refreshes engine files but preserves authored slides, shared
deck code, HTML and existing captions; migrate those in step 6. If the pin is
unchanged, reinstall the pinned release or rerun scaffold only to reconcile
missing or stale tooling and engine files.

## 5. Lint, build and fix all issues

Run every check that applies and fix each finding at its source before moving
on. Do not silence a check, loosen a threshold or add an ignore to pass it,
except where a guide documents the opt-out for intentional decoration.

```sh
node <skill-dir>/scaffold.mjs --reading   # static deck; host builds regenerate captions themselves
for f in <deck>/*.js <deck>/deck/*.js; do node --check "$f"; done
node <skill-dir>/scaffold.mjs --validate-sources
node <skill-dir>/build/cli.mjs --check
node <skill-dir>/story/check.mjs
node <skill-dir>/refresh/evidence.mjs
node <skill-dir>/verify/arrows.mjs <deck>
node <skill-dir>/verify/smoke.mjs <deck-url>
node <skill-dir>/verify/overflow.mjs <deck-url>
```

Also run the host's configured build (it regenerates captions, slide index and
JSON-LD) and tests; with recorded voice, regenerate affected clips and check
synchronization per `voice.md`. Open the deck in the preview loop (`SKILL.md`):
check launch and navigation, step through changed slides, verify evidence
links and look for clipping and `create` warnings or console errors. The browser checks need a served deck URL and
their documented prerequisites; report any check that could not run
separately from checks that passed.

## 6. Apply the release-notes findings

1. For each **affects deck** row, oldest release first, apply the entry's
   migration by hand where scaffolding does not, then run its verification
   check and record the result in `diff.md`. Resolve every **unclear** row by
   reading the code; do not assume it is unused. Use the target's guides or
   starter as a reference, never as a replacement for the talk. A deck that
   composed SVG markup strings must also migrate: `aw` drawing helpers return
   DOM nodes, so pass them to `aw.svg(options, ...nodes)` or
   `s("svg", attrs, ...nodes)` instead of interpolating or joining them, build
   custom SVG children with `s()` and pass labels as plain text.
2. Apply the **adopt** rows from `opportunities.md`, the product-driven slide
   changes and the data refresh. Keep the canonical slide list, deferred script
   tags, notes, captions and evidence in sync per `SKILL.md` §Agent navigation
   and maintenance. Each slide change goes to
   its own child session (at most two at a time) per `child-sessions.md` and
   `story-rank.md` §Remaking the selected slides, keeping the slide id, its
   `<slides>` section, captions, notes, voice and verified evidence in sync.
   Never invent data: keep measured numbers measured and label illustrative
   ones.
3. Merge each child, regenerate captions (`node <skill-dir>/scaffold.mjs
   --reading` or the host build) and rerun step 5.

## 7. Run Story Rank again

Run it even for a data-only refresh. Rank the updated deck per `<skill-dir>/story-rank.md` from a fresh
full-motion extract (`?motion=1`); regenerate a preview that serves stale
metadata first. Confirm low scores from the rubric and rendered captures:
flags alone are not scores. Use `signals --fresh` when the diff changed
the runtime, extractor or rubric, or when stored ranks predate the target
release; otherwise judge the slides `signals` lists, which include every slide
changed in step 6. Then:

- Remake eligible slides with a confirmed rubric score of 0 or 1, worst first,
  within the guide's per-pass limits, one child session per slide. Do not
  remake a slide only because it ranked last when its scores are sound.
- Remake slides whose score dropped after the upgrade, and slides where an
  **adopt** opportunity was deferred but now explains a weak criterion.
- For decks built with `default-deck.md`, every non-frozen slide must also
  keep a stored total of **80/100** or higher.

Each child gets the complete brief, the same reviewed release for a
child-local install and its inputs per `child-sessions.md` (including its
shared-checkout fallback); the ranking session alone merges, regenerates
captions and stores ranks (`story-rank.md` §Parallel sessions). Re-rank the
remade slides, store scores with `rank.mjs store`, and rerun step 5 after the
last merge. If the preview or ranking prerequisites are unavailable, report
the blocker rather than guessing scores or remaking slides without evidence.

## 8. Capture after and report

Capture the **after** state of every slide whose code, data, runtime rendering
or Story Rank remake changed, with the same command and viewport, into
`.cracktro-work/update/after` (pass the changed ids to limit the run). Pick
the step that carries each slide's message and pair it with the same step from
the baseline; a new slide has no before, a removed slide no after.

In the pull request, add a **Before / after** table with one row per changed
slide (id, before, after, one-line reason). Upload and embed the images inline
as PR attachments; never commit screenshots. If attachment upload is
unavailable, say so in the PR and list the local capture paths.


Report the old and new release (or that it stayed pinned), each applied
migration with its verification result, adopted and skipped opportunities,
Story Rank before and after totals with any remaining weak slides, the
reviewed diff (pins, engine files, authored changes, tracked generated
outputs), and every check that passed, failed or was blocked by a missing
prerequisite. Separate what changed in the talk from what was only refreshed.
Do not publish unless asked.
