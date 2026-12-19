# Guide slide style

Load to add or restyle a slide that explains **how to use** a gh-aw tool or process. Reference
slides: `gdr-` (Ask once. The agent picks the guide), `gdl-` (The compiler corrects the agent) and
`gdp-` (Personas test the guide) hang under Turn Intent to Workflows; `gde-` (Workflows evolve.
Runs select.) uses the style on the main line right after it. Also follow `brand.md` and
`mechanics-slides.md` (columns, `under`).

A guide slide teaches one usage pattern step by step, may carry measured data and uses blue
(versus green in `concept-style.md`). Never label a conceptual process or diagram.

## Ingredients

1. **Column.** `group: "platform"`, `under: "intent"` (head `key: "intent"`); kids follow source
   order and their `slides.md` sections follow the head's. In another band, hang under that band's
   matching column head.
2. **Theme.** Inherit the band `THEME`. Guide styles are dark-only; add `body.light` overrides if a
   guide slide moves to a light band.
3. **Title block (`gd-head`).** `.kicker` naming tool and topic (`/agentic-workflows · authoring
   loop`), an `h2` equal to the `slides.md` Heading whose second sentence is a blue `<em>` answer,
   then one 30px `p` explaining the mechanism with inline `code`.
4. **Board (`gd-board`).** 1700×600 rounded panel at `left: 110px; top: 340px`, children positioned
   in board pixels. Wires: one `s("svg", { viewBox: "0 0 1700 600" }, ...)` of `s("path", { d })`.
   Shared parts: `gd-lab` (mono uppercase label), `gd-box` (+`.on`), `gd-wire` (+`.on`: blue flowing
   dash), `gd-ok` (blue `✓`), `gd-bad` (orange `✗`).
5. **One looping process.** `tick(t)` drives a timed phase table, throttled to 110 ms, starting
   ~1 s after entry; `enter()` resets every element. Show real artefacts (guide names, real
   `gh aw compile` messages, measured counts), revealed one step at a time.
6. **Caption (`gd-cap`).** Mono uppercase at `top: 972px`, left of the sound button. Measured data:
   `MEASURED · snapshot <date> · <window>`; synthetic-derived visualization: `SYNTHETIC`.
7. **Notes.** What/Why/When per `speaker-notes.md`. Only when the slide visualizes synthetic data,
   disclose it and set Notes `illustrative` in `slides.md`. Measured numbers need a
   `content-rules.md` exception and a refresh step.

## Layouts

| Archetype | Reference | Board geometry |
|---|---|---|
| Router | `gdr` | Request bubble (left) → hub with numbered steps → stacked route rows (right) joined by curved wires; the active route lights up. |
| Ring loop | `gdl` | Three nodes on a ring (`CX 360, CY 290, R 196`) with a dot turning clockwise (`gdl-spin`) and a centre counter; dark editor + terminal panel on the right. |
| Stats | `gdp` | Input column (chips) → numbered loop steps → 2×2 KPI tiles counting up and one labelled proportion bar. |
| Lineage | `gde` | Origin card and a mutating genome (left) → dated lineage rows on a spine (middle) → small three-node selection ring with a generation counter and fitness list (right). |

## Colour

One blue accent on neutral canvas/text; orange only for errors, always with `✗`/`✓` or a text label.

| Role | Dark |
|---|---|
| Heading / answer `em` | `#f0f6fc` / `#4493f8` |
| Muted | `#9198a1` |
| Board | `#161b22` |
| Box / active box | `#0d1117` / blue border, tint |
| Error | `#ffa657` |

## Motion

Reuse concept keyframes (`cn-l`, `cn-r`, `cn-lo`, `cn-ro`): title block from the left (staggered `.12s`), board from the right (`.1s`), caption last (`.36s`); exits mirror them. Slide-level `up-in`/`down-in`/`leaving` are disabled. State changes use `.25s` colour transitions; never animate layout per frame.

## Checklist

- Column head's `group`/`under`, explicit `id`, an unused per-slide prefix (`gd<x>-`) over the shared `gd-` parts.
- `tick` loops indefinitely; `enter` resets.
- Preview `.stage` mid-loop and at the message step ([Preview loop](SKILL.md#preview-loop)); nothing overflows the board.
