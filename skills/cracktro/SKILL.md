---
name: cracktro
description: Create, update, preview, and verify an interactive cracktro talk deck (slides, SVG diagrams, transitions, WebAudio sound, skins, voice track, speaker notes); turn papers into interactive research decks (Paper2Cracktro), playtest or optimize narratives; export static PDFs or LinkedIn carousels; on first deck use, discover the repository's docs layout and generate a default deck of its agentic workflows, or of its GitHub Actions CI/CD when it has none. Mine GitHub issues and pull requests for workflow metrics such as time to merge, or Central Agentic Ops (CAO) for campaign and workflow behavior.
license: MIT
---

# Cracktro talk deck

A dependency-free browser deck of horizontal bands, published at the layout's `url`; the
skill is separate from the consuming repository's talk. Load only the routed file for the
task ([routing](#routing-load-one-file-per-task)).

**Every band is an adventure. Every deck is a journey. Every slide serves a purpose.**
End every deck with a punchy final slide that makes its central message stick:
one short takeaway and one memorable visual that carries it. Never end on a
generic thank-you, link list or recap.

Default to exuberant, vibrant, over-the-top visuals. Design the splash first: what
could someone sketch from memory after a glance? Make the mechanism fill the stage.
For a bottleneck, pile a mountain of parcels against one tiny gate, not three KPI cards.
Even a still needs a striking silhouette; animated headings don't rescue a dull scene.
**Before choosing a medium**, ask the [six spatial questions](cracktro3d-storytelling.md#spatial-check):
would a new viewpoint uncover something, do parts fit together or inside, must we feel scale,
does an actor travel a meaningful path, does the evidence occupy space, or is a camera change
a story beat? Any yes: include one [Cracktro3D recipe](cracktro3d-recipes.md) among the
concepts. Record `spatial` in every dossier. Choose on explanatory value, never novelty or
quota. Keep precise comparisons, lookup, ordinary charts, code, tables and long arguments in 2D.
If a flat mark must pass through depth to explain a different precise flat reading,
try a [hybrid transition](cracktro3d-recipes.md#hybrid-transitions) on the same presenter graph.
Use [Adventure Design](adventure.md) when planning or reviewing bands and decks.
Run [image direction](images.md) before slide handoff. Choose imagery for a narrative
job, not a quota. **Draw vector graphics directly in SVG.** Reserve raster
artwork for photographs and realistic renderings, not diagrams or icons.
Pass the brief and both layout flags to every child. `imageGeneration` governs slide
artwork; `thumbnailGeneration` (`on` by default) independently governs social and
loading-screen covers. `off` or a user opt-out means **no tool discovery, generation
or AI edits** for that use, including brand tools. Reuse approved assets instead.
Require [provenance](image-assets.md) and independent [render review](image-quality.md);
generated and materially AI-edited slide images must visibly say **Made by AI**.
Explain hidden mechanisms through [living metaphors](metaphors.md): recognizable miniature
worlds governed by executable rules, where the audience predicts, intervenes and observes.
Run the metaphor pass for every substantive band before designing its slides.
Choose a still when it serves the scene best. Plan the visual change that makes each turning
point click: let a queue build, a trace fork or a chart reveal the outlier. Use stillness for
contrast, not a procession of static cards with animated headings.
At story and metaphor review, decide what stays alive while the presenter waits.
For coordinated motion, simulation, visuals or music, start with the
[experience engine](experience.md): declare a signal once and bind each output.
Use [ambient motion](ambient.md) on characters, machinery or scenery, never
on measured positions or prose. Compare with Q off in the browser. Idle motion
does not satisfy the step, interaction, simulation or liveness requirements.
Give every deck an original [game soundtrack](soundtrack.md). Write the
[hook, groove and action sounds](soundtrack-composition.md) before band
design. Keep one tune running through holds and navigation. Slide authors
add parts and one-shots, never restart the tune. Keep every action clear on mute.

Make story-bearing boxes, cards and comparison choices [presenter steps](mechanics-steps.md#boxes-and-changing-readouts)
by default. Animate replacement text in place rather than swapping it instantly; keep the same
steps and complete text in reduced motion.

## Start here

- **Paper, arXiv or PDF to deck**: [Paper2Cracktro](paper/SKILL.md) replaces the
  repository inventory and default arc. **Any deck**: [playtest](playtest/SKILL.md)
  for diagnosis; [optimize](optimize/SKILL.md) for bounded revisions.
- **Viewing without JavaScript**: preserve the scaffold's `<noscript>` landing page.
  It shows the talk title and reload instructions, not interactive slides. For a
  [static alternative](pdf.md#viewing-without-javascript), run `node <skill-dir>/pdf.mjs`
  before staging or building only when requested or already part of publishing.
  Regenerate `<deck>/slides.pdf` after slide changes; the build never renders it.

- **Analysis only** ([CAO](cao-mining.md), [GitHub issues and PRs](github-usage-mining.md),
  Work IQ): return findings without deck setup or authoring.
- **ADX/Kusto**: read [adx-dashboard.md](adx-dashboard.md) before choosing a story; refuse ADX
  work in a public repository ([§1](adx-dashboard.md#1-tools-and-access)).
- **Work IQ**: run [workiq.md](workiq.md)'s repository check **before any Work IQ call**; refuse
  unless the checkout is private or internal. HBI: never write PII, private data or raw results
  to files, even temporarily; decks keep only cleared aggregates.
- **Any simulation change**: read [simulator.md](simulator.md) before choosing or writing a model.
- **Planning a band**: search the [metaphor catalog](metaphors/catalog.md) with
  `node metaphors/catalog.mjs search` during the [metaphor pass](metaphors.md#metaphor-pass).
- **Running skill scripts**: use the narrowest applicable profile in
  [script isolation](script-isolation.md). Node permissions are a guardrail for trusted code,
  not a sandbox for untrusted decks or scripts.
- Reserve Opus or Astra with high reasoning for story planning. Use cheaper models for other work.
  Follow the [role hints](child-sessions-roles.md#roles-and-preloads)
  and [model mapping](child-sessions-coordinate.md#model-and-reasoning).
- **One assigned slide**: after the brief's version check, preload only `remake-card.md` plus the
  supplied layout and audience. **Rank reviewer**: only `story-rank.md` §Rubric and §Flags.
  Neither restarts this guide.
- **Coordinating a deck** (create, remake, update or upgrade with slide migration): use or inline this kickoff:

  > Read §Deck layout and §Audience, then `coordinator-card.md` before any phase guide.
  > Before choosing an arc or look, sniff [addons](addons.md) once from the host root:
  > `node <skill-dir>/addons.mjs`. Route relevant recipes to their authors, not reviewers.
  > Load only the current gate's sections, never the producer card or whole playbooks.
  > Keep logs and images on disk. Reuse each band reviewer for confirmation on the same
  > revision; collect text only. Re-extract and use fresh reviewers after merging changes.

  Each discovery, research, story, skin, slide and review task runs in its own child session
  (`child-sessions.md`). Run up to four independent slide producers in parallel, each with its
  own preview port (`--port 0`); merge serially. The coordinator never produces or migrates slides
  inline when children or fresh subagents are available, even for one slide.
- Delegate research, graph/layout precomputation and verification early, before large outputs
  fill the coordinator's context; do not wait for compaction to split the work. Children get
  their own inputs and release install, never coordinator paths (`child-sessions-handoff.md`).

## Deck layout (mandatory, first)

- Read `.github/cracktro.md` at the repository root: front matter `deck` (deck folder), `slides`
  (slide list), `serve` (static preview root), `url` (published deck), `audience`, then the
  Audience section, docs system, deployment, preview, integrations and publishing.
- Missing: follow `setup.md` to discover and confirm a layout before creating a deck. Never
  guess a docs framework, static folder, deployment base or tests. Prefer GitHub Pages
  ([setup-publish.md](setup-publish.md)).
- `<skill-dir>` is the active installed skill directory; `<deck>`, `<slides>`, `<serve>` are
  layout values; `<tests>` is the host's optional browser-spec path. Run commands from the
  consuming repository root unless stated otherwise.
- Skip unavailable integrations and report them as not run. Generic hosts do not inherit
  gh-aw's voice requirements, asset/URL allowlists or test suite.
- Before the first commit, even in a single session, check `git config user.name`
  and `git config user.email`. Preserve a configured identity. If either is missing, use the
  user's confirmed identity; `gh api user` can supply their name (or login) and
  `<id>+<login>@users.noreply.github.com` only when the
  authenticated account is the intended author. Otherwise ask. Use repository-local config or `git -c user.name=... -c user.email=...`;
  never borrow another author's identity from Git history.

## Audience (authoring context)

Use the layout's `audience` summary and `## Audience` section throughout research, structure,
design, evidence, captions, notes and review. If it is missing or incomplete, mine it and
backfill the layout before planning (`setup-layout.md` "Mine the audience"); do not wait for the
user. Explicit user direction overrides mined assumptions.

- Structure around the readers' goal or decision; introduce prerequisites before use.
- Unfamiliar acronyms: [link the first on-slide use only](acronym-definitions.md).
  Name the introduction slide in producer briefs.
- Use a [project ontology](repo-analysis.md#map-the-project-before-outlining) to understand unfamiliar terms,
  trace dependencies and choose a story path, even when the public explorer is off.
- Match tone, terminology, code depth, chart literacy, text density and pacing to their
  recorded familiarity, not the agent's. Mixed readers: serve the primary group on the main
  line; put specialist detail in optional exploration.
- Simplify the explanation, never the truth: keep sources, uncertainty, limitations and the
  measured/synthetic distinction.
- Put the audience and its assumptions in every child brief. The audience is the deck's
  readers, not necessarily the product's users.

## Construction gates

Before calling a deck complete, in order, even for an unpublished demo. Start
and update the [generation report](story-rank-procedure.md#generation-report)
throughout; track completion separately from Pages publishing.

1. Public repository: at least one measured data story with a committed `refresh/<slug>.md`
   plan; keep source excerpts distinct from measured figures. Optional live data:
   [data-refresh-live.md](data-refresh-live.md#optional-live-data-on-the-presentation-stage).
2. `story/rank.mjs` on every non-frozen slide, including the title and band headers. Store every
   score in `<slides>`: at least **80%** of ranked slides must score **85/100 or higher**, every
   other slide must score at least **70/100**, and **boringness must be ≤1/3**. Revise and re-rank
   failures. A missing or stale score does not pass. Require `rank --summary --require-ranks` on
   a full, current extract and confirm `below`, boringness failures and `missing` are empty and
   the 85+ distribution passes. The final slide must have a current Story Rank of
   **90/100 or higher**; check it separately using the [finale gate](story-rank-procedure.md#finale-gate).
   Also require and report full-deck liveness
   ([story-rank.md](story-rank.md#deck-liveness)); revise quiet stretches even when the score distribution passes.
   A requested higher score is an acceptance threshold, not a score to supply.
   Use one [three-round refinement budget](story-rank-procedure.md#bounded-refinement) for all
   Rank gates. Redesign stalled slides around a different concept
   instead of repeatedly polishing them. On exhaustion, preserve the deck and report the unmet gates;
   do not waive them or call the deck complete. Missing browser or reviewer evidence blocks the gate;
   never invent scores or substitute `score --store` or `--no-rank` for the procedure.
3. `story/check.mjs` and the evidence check. `--no-rank` is a reported opt-out, not a passing
   Rank gate; `story/rank.mjs signals` checks stored-rank freshness.
4. Update `favicon.svg` to match the deck's identity and check it at 16 × 16
   (`default-deck-theme.md` §Favicon). Ship a [deck-specific social card](setup-layout.md#favicon-and-social-card)
   unless `thumbnailGeneration: off` and no cover is supplied. Run
   `node <skill-dir>/verify/social-card.mjs --write` before staging, inspect the card at thumbnail
   size, and verify the final revision without `--write`. Check `--live` after deployment.
   AI-generated or AI-edited thumbnails must visibly say **Made with AI** on the image itself.
5. Render and inspect a **single-image mosaic of all impacted slides** using
   `node <skill-dir>/verify/shoot.mjs <deck-url> <impacted-slide-ids> --out screenshots --image-width 640 --mosaic screenshots/deck-mosaic.png --mosaic-width 960`.
   Include every slide affected directly or indirectly, not just edited slide files. For a new deck,
   all slides are impacted: omit ids to include title and band headers too. Shared styling, runtime or
   ordering changes may affect the whole deck ([scope](setup-verify.md#required-impacted-slide-mosaic)). Open the PNG
   with the agent's image-viewing tool; check overall pacing, visual variety, consistency and missing or
   blank slides at a glance. These widths resample after the normal viewport render; use `--image-width`
   without `--mosaic` for individual reduced frames. For detailed legibility, citations or interaction
   findings, recapture the affected slides at full resolution. Fix defects and regenerate after the final
   edit. Keep the image on disk and include its path in the handoff; never commit captures. This
   complements, not replaces, per-slide and per-step review. Missing browser prerequisites block this
   gate; report it as not run.
6. Report minimum, median, the 85+ share and required count, slide ids below 85 (flag those below 70),
   plus the measured-data source and snapshot.
   A zero-item evidence check is never a pass.

`verify/ci.mjs` covers source/build/lint/voice and optional smoke/overflow, not gates 2-5.

## Repository context

- Resolve the repository, never hard-code it: `. <skill-dir>/refresh/repo.sh` or `repo()` from
  `refresh/repo.mjs`. Published URLs come from layout `url`, never a reference deck.
- Installed skill paths vary by agent (examples use `.agents/skills/cracktro`). If missing, rerun
  the layout's pinned install ([tarball](setup-install.md#fast-install-from-a-release-tarball),
  [SAML fallback](setup-install.md#when-saml-blocks-github-cli)).

## Version and source

- Only [githubnext/cracktro releases](https://github.com/githubnext/cracktro/releases) are
  versions; reinstall vendored copies from upstream.
- The version is front-matter `metadata.github-ref` (with `metadata.github-repo`);
  `node <skill-dir>/scaffold.mjs --version` prints it or `unversioned`. Never infer it from HEAD
  or the latest release. Decks expose it as `CracktroDeck.release` and in the slide map (G).

## Agent navigation and maintenance

- Find slides in `<slides>` by Id and Summary before opening `<deck>/deck/<id>.js`; link `#<id>`,
  never `#N`. File ownership and the slide object: [deck-files.md](deck-files.md).
- `#### Frozen` locks a slide until a request names it. `#### Rank` is written only by
  `story/rank.mjs store`; `#### Evidence` tracks staleness (`staleness.md`).
- Every add/move/rename/reword updates its `<slides>` entry in the same change
  ([slides.md](slides.md)). When `<slides>` is an index, edit the linked `slides/<id>.md`;
  change the index only for membership or order. Summaries are durable takeaways, not counts or dates.
- Never start a content heading with its band title (**Tokens expire after one hour**, not
  **Security: Tokens expire after one hour**).
- Captions are a Host/Builder voice script (`voice.md`), never a reading of on-slide text;
  with recorded voice, caption changes need a voice update.

## Routing: load one file per task

For a router row, load the router only when the task spans several parts; otherwise load
`<prefix>-<part>.md` directly (for example `setup-publish.md`).

| File | Load when |
|---|---|
| `coordinator-card.md` | Coordinating a deck: dispatch, text-only review, integration, reports. |
| `remake-card.md` | Producing one assigned slide end to end. |
| `child-sessions.md` | `child-sessions-*`: **coordinate** rules, ports · **handoff** inputs, skill · **roles** preloads, brief · **review** visual, integrated · **restart** checkpoints. |
| `default-deck.md` | Gates and phase order for a repository's default talk; `default-deck-*` per phase: **context** · **inventory** · **evidence** · **arc** · **theme** · **synth** · **slides** · **review**. |
| `paper/SKILL.md` · `playtest/SKILL.md` · `optimize/SKILL.md` | Scientific storytelling · blind browser sessions · controlled narrative experiments. |
| `update.md` | Updating or upgrading a deck. |
| `setup.md` | `setup-*`: **install** pin, SAML · **discover** docs, preview · **layout** `.github/cracktro.md`, scaffold, favicon · **publish** Pages · **build** host build, bundle · **verify** smoke, overflow. |
| `storytelling.md` | `story-*`: **intent** · **evidence** · **craft** · **delight** · **review** · **dossier** storage, `check.mjs`. |
| `survey-design.md` | Band entry and exit questions, silent predictions, live votes, reveals and research. |
| `story-rank.md` | Rubric, flags; `story-rank-*`: **procedure** extract, judge, store · **remake** band passes. |
| `mechanics.md` | `mechanics-*`: **slides** files · **steps** · **lifecycle** transitions · **diagrams** · **styling** CSS · **ui** · **automation** `whenSettled`, verify CLIs. |
| `slide-patterns.md` | `slide-patterns-*`: **archetypes** · **timeline** `aw.*` · **title** · **cookbook** builders, icons, sound. |
| `visual-language.md` | `visual-language-*`: **intents** · **techniques** · **motion** · **record** Visualization field. |
| [experience.md](experience.md) | Combine motion, simulation, shaders, 3D and sound on one slide · [migrate existing slides](experience/upgrade.md). |
| `animation-graph.md` | Animate a slide: `loop` or worker `graph`, tracks, beat expressions, synchronized CSS and MSAGL diagrams, still frames and references. |
| `ambient.md` | Secondary motion during holds: HTML/SVG, Canvas, 3D, simulation weights, shader uniforms and [recipes](ambient/catalog.md). |
| [soundtrack.md](soundtrack.md) | Game audio: [composition](soundtrack-composition.md), continuous music, action sounds, [recipes](soundtrack-recipes.md), listening checks and [sources](soundtrack-references.md). |
| `data-stories.md` | `data-story-*`: **apis** `CracktroMeasurements`, `CracktroPlot` · **recipes**. |
| `theme.md` | `theme-*`: **skins** built-in, GitHub templates · **design** new skin · **schemes** light, color-vision. |
| `metaphors.md` | Metaphor pass, living metaphor vs illustration, band liveness; searchable [catalog](metaphors/catalog.md) of runnable recipes (`metaphors/catalog.mjs`, `metaphors/run.mjs`). |
| `simulator.md` | Every simulation. `simulator-*`: **catalog** · **engineering** · **statistics** (`sim/catalog.md`) · **pde** · **physics** · **authoring** · **slides** · **knobs** · **protocol**; concepts `simulation/SKILL.md`. |
| `graph.md` | Graphs beyond ~40 nodes. `graph-*`: **slide** options, lazy · **input** nodes, `.cgl` · **layout** routing, precompute · **tours** · **viewer** API, skins · **demos**; engine `msagl/SKILL.md`. |
| `diagram-layout.md` | Static routed SVG. `diagram-*`: **spec** · **fixed** placement · **output** formats, `--emit js`. |
| `room.md` | Live audience. `room-*`: **setup** tunnel, QR · **api** · **activities** quizzes, votes · **pipe** · **security**. |
| `uas-explorer.md` | Recorded agent sessions. `uas-explorer-*`: **slide** · **data** · **modules**; acquire: `refresh/uas-recordings.md`. |
| `repotown.md` | RepoTown cutscenes or game; `repotown-release.md` vendoring, upgrades. |
| `data-refresh.md` | Measurements and refresh plans; `data-refresh-live.md` live data on stage. |
| `bibliography.md` | Research, cite or audit public sources; CSL-JSON registry, slide citations, `hbib(ref, label)` credit links and migration, bibliography index and optional reviewed Ontology explorer. |
| `brand.md` · `brand-grid.md` | Colour, accent, typography · logo grids. |
| `concept-style.md` · `guide-style.md` | Concept interludes · guide-slide examples. |
| `interaction-design.md` | Choosing the reader's action on a slide. |
| `content-rules.md` | Before public copy, data, people, images or links. |
| `speaker-notes.md` · `voice.md` | Speaker notes · recorded voice, caption sync. |
| `a11y.md` · `diagnose.md` | Accessibility · rendering or step defects. |
| `localization.md` | JSON language resources, picker and corrected layouts. Start a second session as an independent LLM judge; fix and recheck translations before acceptance. |
| `perf.md` · `debug.md` | Runtime budgets · `CracktroDebug` logging. |
| `arrows.md` · [shaders.md](shaders.md) | SVG arrows, wires · [shader presets and operations](shaders/catalog.md), graph bindings, simulation, GLSL and 3D materials. |
| [cracktro3d-storytelling.md](cracktro3d-storytelling.md) | Concept selection before layout · spatial check, staging, camera beats and stills. |
| [cracktro3d-recipes.md](cracktro3d-recipes.md) | Match a story question to one [recipe and running example](cracktro3d/recipes/). |
| [Art direction](art-direction.md) | Claim → flat alternative → roles → relationships → composition → staging → style → capability → motion → reduced/export state → quality report. Optional for native 2D, spatial and hybrid scenes. |
| [Hybrid 2D/3D](cracktro3d-recipes.md#hybrid-transitions) | Choose a verb and preserve identity from plan through depth to a precise flat answer. |
| [cracktro3d.md](cracktro3d.md) | WebGL2 API · lifecycle, graph, simulation, materials, native passes and performance. |
| [voxels.md](voxels.md) | CracktroVoxels · build layers, cut sections or show propagation with bounded GPU volumes in Cracktro3D. |
| `kinetic.md` · `treemap.md` | Animated code · weighted trees. |
| `github-usage-mining.md` | Issue/PR metrics. Analysis-only reports skip deck layout and authoring. |
| `cao-mining.md` | CAO campaigns, failures, AI Credits. Analysis-only reports skip deck layout and authoring. |
| `github-actions.md` | GitHub Actions CI/CD decks. |
| `gh-aw-data.md` · `gh-aw-experiments.md` | gh-aw run/cost data · experiments in flight. |
| `ado-pipelines.md` · `adx-dashboard.md` · `workiq.md` | Azure DevOps ado-aw · ADX/Kusto · Microsoft 365. |
| `repo-analysis.md` · `git-history-visualization.md` | Repository analysis · Git heatmaps. |
| `refresh/evidence.md` · `refresh/README.md` · `staleness.md` | Show excerpts · refresh paths · staleness. |
| `temporal-charts/research.md` · `trace-exploration.md` | Playback vs history · recorded traces. |
| `lsp.md` · `codegraph.md` · `qmd.md` | Call graphs · code graph without servers · semantic search. |
| `lean.md` · `learning/SKILL.md` | Lean 4 proofs · workshops only. |
| `workflow-prompts.md` · `asset-generator.md` | Prompt lines · GitHub-skin artwork MCP. |
| `images.md` · `image-patterns.md` · `image-generation.md` | Art direction, composition and optional authoring tools. |
| `pdf.md` · `readme-gallery.md` | No-JavaScript fallback, PDF export, LinkedIn (`linkedin/README.md`) · PR screenshots. |
| `deck-files.md` · `runtime-bugs.md` | File ownership, slide object · runtime defects, reflection. |

## People, content and colour

- `people: mascots` (default) draws Mona and Ducky; `people: github` needs host consent. Never
  generate or redraw GitHub mascots ([content-rules.md](content-rules.md)).
- `engines: random` is a seeded diversity mode, not a claim about a workflow's engine.
- One accent for chrome, vivid stage art (`brand.md`); resolved typography variables.
- `scheme: "auto"` follows the viewer; force `"light"`/`"dark"` only when asked; configure every
  colour for both ([theme-schemes.md](theme-schemes.md)).
- Never make text wavy. Never distinguish opposing states by red/green alone: use blue/orange
  plus a label, icon or dash.
- Open with a demo-style title slide ([slide-patterns-title.md](slide-patterns-title.md)), then a
  seven-second hook slide in its own solo band ([story-craft.md](story-craft.md#the-hook-slide)).

## Preview loop

**When generating a deck**, start the [dedicated user preview](setup-discover.md#dedicated-user-preview)
from the integrated checkout as soon as scaffolding creates `<deck>/index.html`. Verify and share
its URL immediately, before continuing authoring. Keep it running through handoff; use a different
server and browser tab for agent work.

```bash
node <skill-dir>/serve.mjs --port 0
# Agent verification only: open the URL printed by this process, then navigate to #<id>.
```

- Loopback, `no-store`, no metadata injection. Always open the exact printed URL so you never
  inspect another agent's preview. No layout: `--dir DIR` (plus `--serve ROOT` when the deck
  loads files above it). Also check the host's integrated preview.
- Before publishing, disable JavaScript and reload the built deck. Check that the
  landing page replaces the loader and **View slides (PDF)** appears only when
  `slides.pdf` is beside `index.html`. Open the link and verify the slides are current.
- Before handing off a standalone ZIP, check a fresh extraction in the recipient's launch mode;
  archive integrity alone does not verify the deck ([handoff checklist](verify/smoke.md#standalone-archive-handoff)).

After each edit:

1. `node --check` `<deck>/deck.js` and each edited JavaScript file.
2. Reload; check console and network failures.
3. Jump by `#<id>`; Right/Space steps, Cmd/Alt+Right skips steps.
4. Await `CracktroDeck.deck().whenSettled({ timeout: 10000 })`, never a fixed sleep
   ([mechanics-automation.md](mechanics-automation.md)).
5. Find defects with `node <skill-dir>/verify/diagnose.mjs <url> scan <id> --errors`, then
   `explain` and fix the named `source` ([diagnose.md](diagnose.md)).
6. Capture `.stage` (1920×1080); verify the hash did not advance.

One slide, one browser launch: `node <skill-dir>/verify/slide.mjs <id> --out <dir> --sheet
--diagnose --signals --brief --json report.json` ([output guide](verify/smoke.md)).
Check text contrast in both themes: `node <skill-dir>/a11y/lint-contrast.mjs <url> --slides <id>`
([first-use setup is automatic](a11y.md#lint-slide-contrast)).

## Tests and pull requests

- Run the layout's integrations, the host's runner against `<tests>`, and
  `node <skill-dir>/verify/ci.mjs --serve --tests`. Never duplicate engine unit tests in the host.
- Missing dependencies, layout, browser or voice assets are blocked checks, not passes.
- Slide PRs: if GitHub user attachment uploads are unavailable, skip screenshots. Otherwise embed
  [screenshots](readme-gallery.md#pr-screenshots) in the **PR description**: one per new slide,
  **before and after** side by side for updates. Never commit screenshots.
