---
keywords: default deck, phase 5, synth designer, music, sound design, minimal mode
---

# Default deck phase 5: synth

Skip this role for `--minimal`: leave audio unchanged. For other decks with
a custom sound brief, after theme merge ([default-deck.md](default-deck.md) §Rules):
compose continuous [game music](soundtrack.md) from `context.md` sound mood and moodboard tone.
Follow [mechanics-styling.md](mechanics-styling.md) §Themes, sound and audio isolation.
Give authors the [brief](soundtrack-composition.md) and action names.

- Replace or adapt the tutorial's `CracktroDeck.synth`.
- deck.js `// ---------- sound: <summary> ----------`: `synth({ muted: false, soundtrack, sounds })` → `create({ sound })`.
- Custom → satisfy `Sound` in `runtime.d.ts` (required `muted`, `toggle`, `cut`,
  `techno`, `slide`, `touch`, `step`; optional `theme`, `unlock`, `clock`, `notify`, `ui`).
- `synth` break `clock`: second ticks, zero chime. Disable via `clock: false`.
- `soundtrack.layers`: hook, answers, groove. Loop seamlessly across bands and holds.
- Vary via `bands[group]`, `sync: "deck"`. No second sequencer, `techno` or legacy `music` overlay.
- Actions → short distinct `sounds`. Player input → `always: true`; repeat limit → `gap`.
  Keep or replace stock feedback.
- No samples or fetched audio. Respect saved mute. [Grade and listen](soundtrack-grade.md)
  through loop seams, quick jumps, repeated input, speech and silent traversal.
