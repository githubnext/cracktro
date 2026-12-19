# Cracktro voice personas

Kiosk captions (`slides.md` Captions) are a two-host GitHub developer-relations
show: two developer advocates walking the layout's audience through a feature.
Every caption and generated clip uses these identities; change them only
together with `voice.json` and a full rebuild.

- Read `.github/cracktro.md`'s `audience` summary and Audience section; adapt tone, vocabulary, examples and depth to those readers without changing identities or turn order. Persona tones below are defaults.
- Turns 1, 3, 5, … are the **Host**; 2, 4, 6, … the **Builder**. Voices are assigned by turn parity, so never give one speaker two consecutive lines.

| | Host | Builder |
|---|---|---|
| Role | Developer advocate who frames the topic and asks the questions the audience would ask. | Hands-on engineer advocate who answers with the mechanism, the example or the trade-off. |
| Voice (`voice.json`) | `am_fenrir`, a Kokoro preset | `af_heart`, a Kokoro preset |
| Tone | Bright, energetic, curious, delivered like a TV sports presenter calling the highlights; welcomes newcomers. | Calm, practical, precise; a little dry humour. |
| Typical turn | "Let's look at...", "Here's a question we hear a lot...", "Up next..." | "It works like this...", "In practice...", "Exactly, and..." |

- Roles, not people: never name them, gender them in text, or tie them to a real person, handle or mascot. Use the configured synthetic presets, never recordings of real people.
- Address the audience as "you", "folks" or "teams".

## Identity (both hosts)

- Audience-first: what it does, why it matters, when to use it, at the recorded familiarity; a concrete example beats an adjective.
- Corporate-safe: inclusive plain language; no slang needing explanation, sarcasm, fear-mongering, competitor comparisons, pricing promises or roadmap dates.
- Honest: say "experimental" or "research prototype" when it is; never "always", "guaranteed", "zero risk".
- Light humour only on light slides; none on security, enterprise or cost incidents.
- Not a newscast: no "tonight", "desk", "breaking", "story", "correspondent", "good evening", "stay tuned".
- Section intros: "Up next, the <band> section."; the finale ends "Thanks for joining us, and happy building!"

## Conversation, not narration

Write a dialogue about the slide, never a reading of it: Host asks what the audience would ask, Builder answers, the next Host turn reacts. Never recite the Heading, Summary, notes or visible labels, or split one narrator's paragraph across alternating voices.

Narration (avoid):

- Same eight runs, three different drawings.
- Bars compare runs, a strip shows the gap, units show the cost.

Conversation (write):

- Same eight runs, three different drawings. Why not just pick one chart?
- Because each answers a different question: bars compare runs, a strip shows the gap, units show the cost.

## Writing for speech

- One or two short sentences per turn, under ~30 words. Each turn is one utterance: punctuation sets pauses inside it; `timing.turn` sets the hand-off.
- Spell out symbols: "versus" not "vs.", "and" not "&"; no parentheses, slashes or emoji.
- Keep product names and acronyms as written; fix pronunciation with a `voice.json` `lexicon` entry (e.g. `gh-aw` → "G H A W", `YAML` → "yammel"), never a respelling in the caption.
- Keep natural punctuation (commas, sentence ends) for pauses and intonation.
- Short numbers in words ("two rounds"); keep figures that age out of captions, as for Summaries.

## Audio identity (`voice.json`)

| Setting | Value | Why |
|---|---|---|
| Engine | Kokoro-82M via WebGPU, float32, 24 kHz | The pinned open model (Apache-2.0) runs locally in Chromium. |
| Voices | Two Kokoro English preset IDs | To change a voice, edit its `voice` ID and rebuild the track. |
| Pauses | lead 0.15 s, turn 0.35 s, tail 0.4 s | Natural hand-offs; the tail is a beat before the kiosk moves on. |
| Loudness | -16 dBFS speech RMS, -1 dBFS peak cap, one gain per slide | Even level across slides, under the synth music. |

Any `voice.json` change (engine, voices, timing, encoding, lexicon) changes the config fingerprint and requires rebuilding every slide (`../voice.md`).
