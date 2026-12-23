# Default deck phase 5: synth

Load as the Synth designer ([default-deck.md](default-deck.md) §Synth designer; its §Rules apply), after the
theme commit is merged. Inputs: `context.md` sound mood and the moodboard's tone. Audio buses, isolation and
synth APIs: [mechanics-styling.md](mechanics-styling.md) (Themes, sound and audio isolation).

Compose [game music](soundtrack.md) for the deck, not a sequence of
entrance jingles. Hand slide authors the [brief](soundtrack-composition.md)
and the names of the actions they can trigger.

- The tutorial ships a declarative `CracktroDeck.synth` example: replace or adapt it to the context; never
  assume a silent starter.
- Use `synth({ muted: false, soundtrack, sounds })` in a deck.js `// ---------- sound: <summary> ----------` section, passed to
  `create({ sound })`.
- A custom implementation must satisfy `Sound` in `runtime.d.ts` (required `muted`, `toggle`, `cut`,
  `techno`, `slide`, `touch`, `step`; optional `theme`, `unlock`, `clock`, `notify`, `ui`).
- `synth` ships the break timer's `clock` (tick each second, chime at zero); `clock: false` drops it.
- Write the hook, answers and groove in `soundtrack.layers`. Return the last
  phrase to the first without a gap. Keep it playing across every band and hold.
- Vary the arrangement with `bands[group]` and `sync: "deck"`; don't layer
  a second sequencer, `techno` or legacy `music` over it.
- Give meaningful actions short, distinct `sounds`. Use `always: true` for
  player input and `gap` for a repeat limit. Keep stock feedback or replace it.
- No samples or fetched audio. Respect saved mute. [Grade and listen](soundtrack-grade.md)
  through loop seams, quick jumps, repeated input, speech and silent traversal.
