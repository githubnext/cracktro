---
keywords: default deck, phase 7, editorial review, story rank, verification, publish
---

# Default deck phase 7: review, verify and publish

Apply [phase 7](default-deck.md) §Rules and §Construction gates. Editors inspect every step
and compare band slides; Rank reviewers confirm on renders. Return findings and paths, never images.

## Editorial review

- [Review the joined transcript and repair flagged copy](child-sessions-coordinate.md#rig-production-handoff)
  in the existing Rig workspace. Keep it through final handoff.
- Per slide in a fresh Editor session (`story-review.md`), then the deck pass;
  [record dispositions](rig/README.md#review-and-adjudicate) and apply accepted changes.
- Compare all bands in order against `.github/cracktro.md` and the storyboard.
  After verification, [review the whole experience](creative-direction.md#review-the-complete-experience)
  with blind playtest observations before final handoff.
- `node <skill-dir>/story/check.mjs ".cracktro-work/stories"` and `node <skill-dir>/story/check.mjs` (host
  dossiers and persisted `refresh/` blocks); check the printed absolute source paths. Discovery order:
  `storytelling.md`. Without a host layout: `node <skill-dir>/story/check.mjs --deck <deck>`.
- Editor records `review.stage: slide` → require `node <skill-dir>/story/check.mjs --publish` exit 0.
- Slide metadata + `deck.json` → check unknown band id warnings and solo title/finale
  (first, last, `finale`/`finale-*`). Never substitute bundled examples.

## Rank

[Judge renders](story-rank-procedure.md#procedure) with `rank --all`, including title and band headers.
Record each band's integrated reviewer ID. On revision, send fresh records and
captures to [that reviewer](child-sessions-review.md#visual-handoff) for fresh scores.
Replace only if unavailable; record the reason.
Require at least **80%** at **85/100** or higher and all at **70/100** or higher. Revise and re-rank
within budget. Missing or stale scores fail. Store passes with `story/rank.mjs store`.
Final frame: central message and [90/100 gate](story-rank-procedure.md#finale-gate).
Respect [shared budget](story-rank-procedure.md#bounded-refinement);
[report](story-rank-procedure.md#generation-report) unmet gates. Pages staging ≠ Rank completion.

## Checks

- Render the mosaic of all impacted authored slides with
  `node <skill-dir>/verify/shoot.mjs <deck-url> <impacted-slide-ids> --out screenshots --image-width 640 --mosaic screenshots/deck-mosaic.png --mosaic-width 960`
  (omit ids for initial and final new-deck overviews only). The tool excludes
  built-in Bibliography and Ontology tiles automatically. During improvements use
  `--refine` with only this round's repair IDs; skip if none.
  Verifier: inspect the PNG for pacing, variety, consistency and blanks;
  use full resolution for fine text, citations, contrast and flagged defects. Fix and regenerate
  on final revision. Return path and findings. Missing prerequisites [block](setup-verify.md#required-impacted-slide-mosaic).
- `node --check` each edited JS file; `node <skill-dir>/refresh/evidence.mjs` exits 0.
- Re-run each refresh query once and compare with the slide's numbers.
- Structure in preview (fail and fix, do not report):
  - `CracktroDeck.deck().slides[0].group` unique, header-less.
  - Second: solo header-less [seven-second hook](story-craft.md#the-hook-slide).
  - Next: product header and 3–5 product/feature slides. No workflow names.
  - One header-less inspiration before first workflow band.
  - ≥1 stepped flow: activation → agent → detection → safe outputs → human gate.
    Distinct mechanism → own flow.
  - `--inventory` slide → band → archetype table: no in-band or adjacent repeats.
    Compare captures side by side for template reuse.
  - Each headed band answers `deck.json` question. Inspect full-route [coverage and pacing](adventure-profile.md).
  - `document.querySelector('link[rel~="icon"]')` loads themed `favicon.svg` using `base`
    and hero hue. Starter glyph only for matching identity ([Favicon](default-deck-theme.md#favicon)).
- Preview (`SKILL.md`): step every slide to end, capture `.stage`. Click every evidence node/button;
  verify highlighted excerpt and source link. Test skin cycle (T), sound toggle.
  No `create` warnings (tours, ids, deprecated slide `evidence`).
- Every step, both schemes: opaque text surfaces, no opacity on text containers.
  SVG labels crossing marks → opaque surface or `--surface` halo.
- `node <skill-dir>/verify/arrows.mjs <deck>` exits 0; fix each skewed or detached arrowhead per
  [arrows](arrows.md), then check the rendered arrows.
- `node <skill-dir>/verify/overflow.mjs <deck-url>`: require exit 0 across initial and consumed steps.
  1 → fix overflow, overlap, graphics crossing text or card bleed. 2 → investigate tool/runtime.
  Missing browser prerequisites → report not run. [Opt out](setup-verify.md#optional-overflow-verification)
  only intentional decoration, never text. Still preview.
- Run layout `tests` via documented runner and performance guard (`perf.md`) or report not run.
  Never assume `docs/` app or gh-aw browser spec.

## Publish

- Update installed instructions per construction gate 5.
- PR (`SKILL.md` §Tests and pull requests): inline title, inventory, one slide/band and finale
  captures. Description: context, cluster table, deck arc, story inventory, every synthetic strip.
