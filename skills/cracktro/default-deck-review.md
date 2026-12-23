# Default deck phase 7: review, verify and publish

Load as an Editor, Rank reviewer or the coordinator's final check ([default-deck.md](default-deck.md) phase 7;
its §Rules and §Construction gates apply). Keep captures on disk; return text findings and paths, not
images. Editors inspect every step and compare slides within their band; rank reviewers confirm scores on
rendered frames.

## Editorial review

- Per slide in a fresh Editor session (`story-review.md`), then the deck pass; apply its change requests.
- `node <skill-dir>/story/check.mjs ".cracktro-work/stories"` and `node <skill-dir>/story/check.mjs` (host
  dossiers and persisted `refresh/` blocks); check the printed absolute source paths. Discovery order:
  `storytelling.md`. Without a host layout: `node <skill-dir>/story/check.mjs --deck <deck>`.
- After the Editor records `review.stage: slide`, `node <skill-dir>/story/check.mjs --publish` requires that
  review and must exit 0.
- With slide metadata and `deck.json`, the checker warns about unknown band slide ids and checks the title
  (first slide) and finale (last slide, plus `finale`/`finale-*` ids) solo bands. Bundled skill examples are
  not the host's story inventory.

## Rank

Aim for **85/100**, with at least **80%** of ranked slides at 85+ and every remaining slide at **70/100**
required for completion: judge rendered slides with [the procedure](story-rank-procedure.md#procedure),
revise and re-rank slides below 70 and enough slides below 85 to meet the distribution, store passing scores with
`story/rank.mjs store`. `rank --all` covers the title and band headers too; missing or stale scores fail.
Check that the finale lands the deck's central message in its final frame and passes the separate
[90/100 gate](story-rank-procedure.md#finale-gate).
Use the [shared refinement budget](story-rank-procedure.md#bounded-refinement) and record
unmet gates in the [generation report](story-rank-procedure.md#generation-report).
Pages staging is separate from Rank completion.

## Checks

- Render the mosaic of all impacted slides with
  `node <skill-dir>/verify/shoot.mjs <deck-url> <impacted-slide-ids> --out screenshots --image-width 640 --mosaic screenshots/deck-mosaic.png --mosaic-width 960`
  (omit ids for a new deck). The verifier opens the single reduced PNG with its image-viewing tool and reviews those slides
  together for pacing, variety, consistency and blank content. Fix and regenerate on the final
  revision; hand off the image path and text findings. Missing prerequisites block this construction
  gate ([details](setup-verify.md#required-impacted-slide-mosaic)). Use full-resolution captures to
  inspect fine text, citations, contrast or a flagged defect; a reduced mosaic is only an overview.
- `node --check` each edited JS file; `node <skill-dir>/refresh/evidence.mjs` exits 0.
- Re-run each refresh query once and compare with the slide's numbers.
- Structure in preview (fail and fix, do not report):
  - `CracktroDeck.deck().slides[0].group` is used by no other slide, and its row has no band header.
  - The second slide is the [seven-second hook](story-craft.md#the-hook-slide), alone in a header-less group.
  - After the hook comes the product band: a header and 3 to 5 slides on the product and its headline
    features, no workflow names.
  - One header-less inspiration interlude before the first workflow band.
  - At least one flow explainer steps through activation → agent → detection → safe outputs → human gate;
    each band with a distinct mechanism has its own.
  - A slide → band → archetype table (from `--inventory`) shows no archetype twice in a band and no two
    adjacent slides alike; captures of a band side by side do not look like one template.
  - Every headed band answers its `deck.json` question; inspect [coverage and pacing](adventure-profile.md) on the complete route.
  - `document.querySelector('link[rel~="icon"]')` resolves to the deck's `favicon.svg`, which loads, is not
    the starter's glyph (unless that is the product's identity) and uses the skin's `base` and hero hue
    ([Favicon](default-deck-theme.md#favicon)).
- Preview loop (`SKILL.md`): open every slide, step to its last step, capture `.stage`; on each
  evidence-backed slide click each evidence node (or button) and verify its highlighted excerpt and source
  link. Check the skin cycle (T) and sound toggle; no console warnings from `create` (tours, ids, deprecated
  slide `evidence`).
- Legibility: inspect every step in light and dark; text boxes have opaque backgrounds, opacity stays off
  text containers, and SVG labels crossing chart marks use an opaque surface or a `--surface` halo.
- `node <skill-dir>/verify/arrows.mjs <deck>` exits 0; fix each skewed or detached arrowhead per
  [arrows](arrows.md), then check the rendered arrows.
- With browser prerequisites, `node <skill-dir>/verify/overflow.mjs <deck-url>` across all initial and
  consumed steps exits 0. Exit 1: fix overflow, obvious text overlap, text crossed by a graphic or text bleeding out of its card. Exit 2:
  investigate the tool or runtime failure. Missing prerequisites: report as not run. Opt out only intentional
  decoration, never text ([options and limits](setup-verify.md#optional-overflow-verification)); it does not
  replace the preview loop.
- Tests (the layout's optional `tests` path and documented runner) and the performance guard (`perf.md`)
  when available; otherwise report them as not run. Do not assume a `docs/` application or gh-aw's browser
  spec.

## Publish

- Update installed instructions per construction gate 5.
- PR per `SKILL.md` §Tests and pull requests: inline captures of the title, inventory, one slide per band and the finale;
  list the context brief, cluster table, deck arc and story inventory in the description; name every strip
  derived from synthetic data.
