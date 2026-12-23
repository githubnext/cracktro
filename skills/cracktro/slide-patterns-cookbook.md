---
keywords: slide cookbook, DOM, SVG, tooltips, icons, avatars, timing
---

# Slide technique cookbook

Shared rules, gh-aw references: [slide-patterns.md](slide-patterns.md).

## Technique cookbook

- **DOM:** `h(tag, attrs, ...kids)`. Stagger via CSS attrs (`{ "--i": 3 }`).
- **Footer credits:** `hbib(ref, label)` per cited [bibliography](bibliography.md) ID.
- **SVG:** `s("svg", { viewBox }, ...nodes)` or `aw.svg`. Graphics → `s()` (`s("rect", attrs)`); labels → plain text children. Prefix ids per slide (`${P}Lane0`); query by id.
- **Icons:** `aw.icon(name, x, y, size, fill)` (runtime) emits `<g transform="translate(...) scale(size / grid)">` from `aw.icons` (Octicons plus engine marks; add paths there when a slide needs another); gh-aw slides alias it as `ico` and its table as `OCTI`. Canvases use the deck code `octicon(ctx, "repo-16", …)`.
- **Agents** (runtime `aw`): draw one engine per slide from `aw.pickEngine()` (gh-aw: `pickAgent()`), calling it with the workflow's declared engine (`pick(row.engine)`): the default layout `engines: workflow` returns that engine, `engines: random` (gh-aw) a seeded draw for engine diversity; as `aw.agent({ id, x, y, w, label, engine })` (a bare disc and mark, or disc plus icon, via `aw.badge`); nodes for the Copilot coding agent itself (assignee, PR author) keep `engine: "copilot"`. **People:** `aw.developer`/`aw.maintainer`/`aw.contributor` draw only the mascots `assets/avatars/<mascot>.jpg` (Mona by default for developers and maintainers, Ducky for contributors; `avatar` picks any of `aw.avatars`, including the RepoTown residents), clipped to a circle (pass `clip` to share one `aw.avatarClip(id)`); output boxes `aw.box`, edges `aw.wire` with `aw.arrows(prefix)` markers (a single custom marker: `aw.arrow(id, fill, size)`).
- **Tooltips:** add `tooltip: { title, text, math }` to `aw.agent`, person or `aw.box`. Explain node role in 1–2 sentences, not headline. Plain text; newlines kept. Optional `math` → MathML per `CracktroDeck.explain` (simulator.md); prove each in Lean per lean.md. Node becomes button. Hover/focus → halo, lift, glow. Click/Enter/Space → Show evidence, UI click if enabled, pause slide tick and CSS animations. Node copy heads panel; matching label replaces title. Esc/Close/backdrop click → close, restore focus.
- **Node evidence:** source excerpt → `evidence: { kind, title, ... }` instead of `tooltip` (exclusive; dashed halo; starter `#feature-tooltips`). Same config/validation as `CracktroDeck.evidence(cfg)`. Avoid deprecated slide `evidence`.
- **Travelling dot:** cache `len ||= path.getTotalLength()`, then `getPointAtLength(u * len)` each tick.
- **Timing:** drive everything from `tick(t)` (absolute slide-clock milliseconds, not elapsed time). Capture `start = CracktroDeck.now()` on entry and subtract it for elapsed time; tour parks and evidence dialogs hold that clock (`mechanics-lifecycle.md`). Hidden slides are not ticked. Throttle discrete changes (`if (t - last < 110) return;`). Phase tables (`PH`, `SEQ`, `STEPS`) beat nested timeouts; if you must `setTimeout`, guard with a generation counter.
- **Typing effect:** store `{ el, text, start, n }`, and in `tick` reveal `text.slice(0, (now - start) / msPerChar)`.
- **Restart a CSS animation:** remove the class, read `offsetWidth`, add it back.
- **[Game sound](soundtrack.md):** let the deck tune run. Give a meaningful action one short effect (e.g. `sound.send()` on dispatch) or a local step cue. Skip sounds when the slide is not `.active`.
- **Reduced motion:** check `CracktroDeck.reducedMotion()`, never `matchMedia` directly. Drop motion, keep steps. Forward → first step (`enter(dir)`, never `enter(-1)` or jump to last); backward → last. `onNext` → finished step instantly. No steps → finished frame. Reserve `still()` for static exports.
- **Accessibility:** composite visuals get `role="img"` and a full `aria-label` sentence; decorative line numbers and arrows `aria-hidden`; interactive parts are real buttons.
- **Shared vocabularies:** build one class family per recurring element and reuse it before inventing another. gh-aw's: `.slide-head` + `.kicker` (title block), `gd-*` (guide boards, wires, ✓/✗), `fm-*` (runtime base: lanes, wires, tasks, pills, outputs, dots) / `mra-*`, `xsv` / `xcap` (staged enterprise SVG and caption), `cn-l`/`cn-r`/`cn-lo`/`cn-ro` (runtime horizontal enter/exit keyframes), `du-grow` (bar growth).
