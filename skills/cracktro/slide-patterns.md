---
keywords: slide patterns, layout, archetypes, anti-patterns, composition
---

# Slide patterns: layouts that work

For workflow slides run `storytelling.md` first. Match the archetype to the
thesis, beats and selected concept. Reuse reference techniques, never content
(`content-rules.md`). Load only what you need:

| You need | Load |
|---|---|
| Select a layout for a scene's role in a band | [Adventure Design](adventure.md) |
| Choose an archetype for a message, or read an archetype's layout, mechanics and why (`layout` vocabulary, including "Archetypes") | [slide-patterns-archetypes.md](slide-patterns-archetypes.md) |
| Wire "Stepped timeline and crew clusters": `aw.history`, `aw.activity`, `aw.crew`, `aw.flock` | [slide-patterns-timeline.md](slide-patterns-timeline.md) |
| "Title slide: a demo opening" | [slide-patterns-title.md](slide-patterns-title.md) |
| Define a term as a dictionary entry (`definition(cfg)`, exempt from Story Rank) | [mechanics-slides.md](mechanics-slides.md#definition-slides) |
| Technique cookbook: DOM/SVG builders, icons, agents and people, tooltips and node evidence, timing, typing, sound, reduced motion, accessibility, shared class vocabularies | [slide-patterns-cookbook.md](slide-patterns-cookbook.md) |
| Numbers on the slide | `data-stories.md`, then `visual-language.md` |
| House styles | `concept-style.md` (manifesto rows), `guide-style.md` (usage boards), `mechanics-diagrams.md` (`EDGES`/`SEQ`/`LANE` flows), `mechanics-slides.md` (bands, columns), `brand.md` (colour, type), `perf.md` (animation cost) |

## Reference deck: gh-aw

Reference slides, prefixes and helpers named in these files come from the **gh-aw talk deck**, not your deck:

- Watch: open `https://github.github.com/gh-aw/cracktro/#<id>` (→/Space steps through it).
- Read it: `docs/public/cracktro/deck.js` and the per-slide `docs/public/cracktro/deck/<id>.js` files in https://github.com/github/gh-aw (slide list `docs/src/cracktro/slides.md`). Grep for the `// <Title>:` comment or the anchor in backticks; never read the file whole.
- Runtime (exists in every deck, from `runtime.js`): `h`, `letters`, `resetIndex`, `font`, `evidence`, slide
  parts `kbd`, `keys`, `head`, `card` (`.cr-kbd`, `.cr-keys`, `header.cr-head` with `.kicker`/`h2`/`.cr-lede`,
  `.cr-card` with `.cr-card-label`/`h3`; zero-specificity default styles, so deck CSS overrides them), the ANSI
  code panel `ansi` (`pre.cr-ansi`, `mechanics-styling.md` "Agentic source highlighting"), the dictionary-entry slide
  `definition` (`section.cr-def`, `mechanics-slides.md` "Definition slides"), `CracktroDeck.now()`,
  `CracktroDeck.reducedMotion()` and the agentic workflow kit `CracktroDeck.aw` (engines, Octicons, flow
  nodes, processes, concept slides, base `fm-`/`cn-` CSS).
- gh-aw deck code (reimplement under your own prefixes): `octicon`, `polishLoop`, `xSvg`/`xStage`/`xEsc`,
  `sfx`, and the `.slide-head`/`gd-`/`xsv`/`du-grow` CSS.
- Inside gh-aw the reference slides are local `slides.md` rows; link them as `#<id>`.

## What every strong slide shares

- **One message, one visual.** Heading → takeaway. Board, diagram or chart → proof. Support: one sentence or short fact list.
- **Show artefact.** Real-looking YAML, Markdown, terminals, PRs, issues and diffs, not "workflow" boxes.
- **Encode motion.** Moving dot → hand-off; lit node → active now; dim line → not this step; strike-out → rejected. No decoration-only motion.
- **Step, then loop.** Argument → presenter steps (→/Space); parked slide → idle loop. Reset all on `enter(dir)`; `dir < 0` → last step.
- **One step per state.** Show initial state on entry. Update same box (queued → running → complete); Back restores prior state. Use `onNext`, `onPrev`, `steps()` (`mechanics-steps.md`), never timers. Side by side only for comparison.
- **Honest labels.** Data visualizations carry a mono `SYNTHETIC · …` or `MEASURED · snapshot …` caption or tag; conceptual diagrams and flows need none. A flow node carrying `evidence` opens the real file it represents (`refresh/evidence.md`).
- **Legible labels.** Text cards use an opaque `var(--surface)` (tints mix into it, never `transparent`); never put `opacity` below 1 on a text box. SVG labels crossing marks get an opaque surface or a 4–6px `--surface` stroke halo.
- **Fixed geometry** on the 1920×1080 stage: titles from `left: 110px; top: 80px` (gh-aw `.slide-head`), content between ~`top: 300px` and ~`960px`, captions near `top: 972–1006px`, `110px` side margins.

## Anti-patterns

- Bullet lists or paragraphs as the main visual; more than one idea per slide.
- Competing chrome accents, rainbow gradients, red/green opposites (`brand.md`). Use vivid illustration.
- Looping `box-shadow`/`filter` animations, per-frame canvas `shadowBlur`, per-frame layout changes, unbounded timers (`perf.md`).
- Numbers without a `SYNTHETIC`/`MEASURED` label, or measured data without a refresh path.
- Real people, handles or avatars; copying another slide's content instead of its technique.
- Stage positions from `getBoundingClientRect` without converting from the scaled stage (draw overlays in a `viewBox 0 0 1920 1080` SVG instead).
- Hand-placed dozens of SVG nodes or a slide-local force layout; use `graph.js` (`graph.md`), and never show a large graph without focus steps.

## From pattern to slide

1. Choose the archetype; watch its gh-aw reference, then read its `deck/<id>.js` and grep its prefix in gh-aw's `deck.js` styles.
2. Pick an unused CSS prefix; write the `// <Title>: <summary>` comment, `resetIndex()`, and the slide object (`group`, `id`, `notes`, `el`, `enter`, `tick`, `onNext`/`onPrev`).
3. Add the `slides.md` section, voice clip and notes per `SKILL.md`; `node --check`, preview the `.stage` at the step carrying the message, run the tests and, for animated slides, the `perf.md` guard.
