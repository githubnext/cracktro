---
keywords: guide slide, blue, gh-aw, usage pattern, step by step, columns
---

# Guide slide style

Teach one gh-aw usage pattern step by step in blue (not `concept-style.md` green).
Include measured data if useful. Never label a conceptual process or diagram.
Follow `brand.md` and `mechanics-slides.md` (columns, `under`).

References under Turn Intent to Workflows: `gdr-` (Ask once. The agent picks the guide),
`gdl-` (The compiler corrects the agent), `gdp-` (Personas test the guide).
Next on the main line: `gde-` (Workflows evolve. Runs select.).

## Ingredients

1. **Column.** `group: "platform"`, `under: "intent"` (head `key: "intent"`).
   Children in source order; `slides.md` sections after head. Other band → matching head.
2. **Theme.** Inherit band `THEME`. Dark-only styles; light band → add `body.light` overrides.
3. **Title block (`gd-head`).** `.kicker` naming tool and topic (`/agentic-workflows · authoring
   loop`), an `h2` equal to the `slides.md` Heading whose second sentence is a blue `<em>` answer,
   then one 30px `p` explaining the mechanism with inline `code`.
4. **Board (`gd-board`).** 1700×600 rounded panel at `left: 110px; top: 340px`, children positioned
   in board pixels. Wires: one `s("svg", { viewBox: "0 0 1700 600" }, ...)` of `s("path", { d })`.
   Shared parts: `gd-lab` (mono uppercase label), `gd-box` (+`.on`), `gd-wire` (+`.on`: blue flowing
   dash), `gd-ok` (blue `✓`), `gd-bad` (orange `✗`).
5. **One clock.** Set the [graph](animation-graph.md) to start the phase table
   about 1 s after entry. Use `render(frame)` to show real guide names,
   `gh aw compile` messages and measured counts at each phase.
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
