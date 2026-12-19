# Simulator knob control kit

Load to build hardware-style controls (knobs, dials, faders, bands, switches, buttons) for
simulator inputs or standalone use.

## Knob control kit

`engine/knobs.js` (`window.CracktroKnobs`): githubnext.com-style control panel (dark enclosure,
speaker grille, dividers, spaced uppercase mono labels, lit accents). Themed by the deck (slide
group accent `--ac`/`--ac2`, `--mono` labels, light variant under `data-scheme="light"`); respects
`prefers-reduced-motion`; builds DOM without markup strings.

| Control | Fits | Mechanics |
|---|---|---|
| `knob` | `RANGE`, `CHOICE` | Rotary, −135° to 135°, lit tick ring; with `choices` it clicks through detents and shows the end labels; `size: "sm"` |
| `dial` | `RANGE` | Knob with a coloured ring: `ring: "level"` (lit arc) or `"spectrum"` (hue ring, readout swatch) |
| `fader` | `RANGE` | Ribbed jog strip that scrolls with the value, plus a fill meter |
| `band` | two `RANGE`s | Two thumbs over a gradient (visible spectrum by default); thumbs never cross |
| `switch` | `TOGGLE`, `CHOICE` | Segmented switch with an LED above each position; options may carry an `icon` |
| `button` | `TRIGGER` | Round push button with an icon (`reset`, `play`, `pause`, `bolt`, `sun`, `moon`) |
| `panel` | layout | The enclosure: `rows` of controls, optional `title`, `grille: false` |

- **Input**: focusable and keyboard operable (arrows, PageUp/PageDown, Home/End; Space/Enter on
  switches), `role="slider"` or `role="radiogroup"` with value text, keeps its keys from deck
  navigation, pointer operable.
- **Drag**: a knob points at the mouse (crossing the bottom dead zone pins the nearer end;
  `drag: "linear"` turns by drag distance); clicking left/right of centre steps one tick
  (`clickStep: false` disables). Faders and bands drag sideways. Double-click a knob, fader or band
  to restore its default.
- Each returns `{ el, value, default, set(v, {silent}), on(fn), editing(), disable(), close() }`.
- **Sound** through the deck's sound (silent when muted, embedded or in presenter view): detent
  clicks, stepped ratchet, fader rub pitched by position, band slide, switch snap, button clack, a
  dull bump past either end. Only user edits sound, never model-reflected values. `sound: false`
  silences one control; a skin or `synth({ ui })` can replace the `knob`, `dial`, `fader`, `band`,
  `switch`, `button` and `stop` kinds.
- **Hints**: a model input's `control` may be `slider`, `knob`, `dial`, `fader` (`RANGE`);
  `checkbox`, `switch` (`TOGGLE`); `select`, `knob`, `switch` (`CHOICE`); `button` (`TRIGGER`).
  Other values fail with `INVALID_ARGUMENT`. The hint travels in `InputDescriptor.control`; the
  slide may override with `as`. Defaults: numbers → knobs, toggles → switches, triggers → buttons,
  enums → switch up to 3 choices, stepped knob above.

```js
await sim.ready;
await CracktroSim.knobs();                           // loads knobs.js beside sim.js once
const panel = sim.panel([
  ["clouds", { name: "style", size: "sm" }, "hue"],  // names or { name, ...options }
  [{ band: ["low", "high"], label: "Visible spectrum" }, "stars"],
  [{ name: "night", options: [{ value: false, label: "day", icon: "sun" }, { value: true, label: "night", icon: "moon" }] }],
], { title: "Sky" });                                // adds a RESET button unless reset: false
stage.append(panel.el);
// on exit: panel.close() (the simulator's close also stops delivery)
```

- `sim.knob(name, opts)` and `sim.band([low, high], opts)` build single wired controls. Wired
  controls send edits through `input()` (latest wins), reflect `snapshot.inputs` when the reader is
  not mid-edit; RESET sends every declared default.
- Standalone: `CracktroKnobs.knob({ label, min, max, value }).on(v => …)`.
- The `sim-sky` slide in `sim/example.js` uses every control.
