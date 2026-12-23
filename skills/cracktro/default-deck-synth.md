# Default deck phase 5: synth

Load as the Synth designer ([default-deck.md](default-deck.md) §Synth designer; its §Rules apply), after the
theme commit is merged. Inputs: `context.md` sound mood and the moodboard's tone. Audio buses, isolation and
synth APIs: [mechanics-styling.md](mechanics-styling.md) (Themes, sound and audio isolation).

If the room should evolve through holds or model changes, use the
[adaptive score](soundtrack.md) instead of the short band loops below.
Do not stack both beds. Preserve an unscored route through the entire talk.

- The tutorial ships a declarative `CracktroDeck.synth` example: replace or adapt it to the context; never
  assume a silent starter.
- Prefer `synth({ music, sounds })` in a deck.js `// ---------- sound: <summary> ----------` section, passed to
  `create({ sound })`.
- A custom implementation must satisfy `Sound` in `runtime.d.ts` (required `muted`, `toggle`, `cut`,
  `techno`, `slide`, `touch`, `step`; optional `theme`, `unlock`, `clock`, `notify`, `ui`).
- `synth` ships the break timer's `clock` (tick each second, chime at zero); `clock: false` drops it.
- `MUSIC`: one short loop per band from the sound mood (tempo, mode, texture); `title` and `finale` themes
  bookend; each band's `THEME.prog` shifts semitones along its slides so the band evolves.
- Mood map: calm or mature → slow pads, major or lydian; fast-moving → arpeggios, minor pentatonic; security →
  low drone with sparse bells; playful → square-wave plucks.
- Volume low; no samples, no fetched audio. Respect the persisted mute state.
- Techno: set a slide's `techno` level (0..1) for an acceleration or celebration moment, sparingly; it rolls
  on until a slide without it.
