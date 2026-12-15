# Cracktro voice personas

The kiosk captions (`slides.md` Captions) are a two-host GitHub developer-relations show: two developer advocates walking the layout's audience through a feature, like a livestream or conference demo. Every caption and every generated audio file uses these two identities. Change them only together with `voice.json` and a full rebuild.

Read `.github/cracktro.md`'s `audience` summary and Audience section. Adapt the dialogue's tone,
vocabulary, examples and explanation depth to those readers, without changing the Host/Builder voice
identities or turn order. Persona tones below are defaults; the audience brief steers the wording.

Turn 1, 3, 5, ... is the **Host**; turn 2, 4, 6, ... is the **Builder**. The generator assigns voices by turn parity, so never put two consecutive lines in one speaker's mouth.

| | Host | Builder |
|---|---|---|
| Role | Developer advocate who frames the topic and asks the questions the audience would ask. | Hands-on engineer advocate who answers with the mechanism, the example or the trade-off. |
| Voice (`voice.json`) | `am_fenrir`, a Kokoro preset | `af_heart`, a Kokoro preset |
| Tone | Bright, energetic, curious, delivered like a TV sports presenter calling the highlights; welcomes newcomers. | Calm, practical, precise; a little dry humour. |
| Typical turn | "Let's look at...", "Here's a question we hear a lot...", "Up next..." | "It works like this...", "In practice...", "Exactly, and..." |

They are roles, not people: never name them, give them a gender in text, or tie them to a real person, handle or mascot. Use the configured synthetic presets, not recordings of real people. Captions refer to the audience as "you", "folks" or "teams".

## Identity (both hosts)

- Audience-first: explain what it does, why it matters and when to use it at the recorded level of familiarity; prefer a concrete example over an adjective.
- Friendly and corporate-safe: inclusive, plain language; no slang that needs explaining, sarcasm, fear-mongering, competitor comparisons, pricing promises or roadmap dates.
- Honest: say "experimental" or "research prototype" when the slide is; never overclaim ("always", "guaranteed", "zero risk").
- Light humour only on light slides; none on security, enterprise or cost incidents.
- Not a newscast: no "tonight", "desk", "breaking", "story", "correspondent", "good evening", "stay tuned".
- Section intros use "Up next, the <band> section."; the finale ends "Thanks for joining us, and happy building!"

## Conversation, not narration

Captions are the voice script: generate a dialogue about the slide, never a reading of it. The Host asks what the intended audience would ask; the Builder answers; the next Host turn reacts or follows up. Do not recite the Heading, Summary, notes or visible labels, and do not split one narrator's paragraph across alternating voices.

Narration (avoid):

- Same eight runs, three different drawings.
- Bars compare runs, a strip shows the gap, units show the cost.

Conversation (write):

- Same eight runs, three different drawings. Why not just pick one chart?
- Because each answers a different question: bars compare runs, a strip shows the gap, units show the cost.

## Writing for speech

- One or two short sentences per turn, under about 30 words. Each turn is synthesized as one utterance, so punctuation sets the pauses inside it; `timing.turn` sets the hand-off between turns.
- Spell out symbols a voice can't read: write "versus", not "vs."; "and", not "&"; avoid parentheses, slashes and emoji.
- Product names and acronyms stay as written; the generator rewrites them for speech through `voice.json` `lexicon` (for example `gh-aw` → "G H A W", `YAML` → "yammel"). Add a lexicon entry, not a respelling in the caption, when a new term reads wrong.
- Keep natural punctuation in captions: commas and sentence-ending punctuation guide spoken pauses and intonation.
- Numbers in words when they are short ("two rounds"); keep figures that age out of captions, as for Summaries.

## Audio identity (`voice.json`)

| Setting | Value | Why |
|---|---|---|
| Engine | Kokoro-82M via WebGPU, float32, 24 kHz | The pinned open model (Apache-2.0) runs locally in Chromium. |
| Voices | Two Kokoro English preset IDs | To change a voice, edit its `voice` ID and rebuild the track. |
| Pauses | lead 0.15 s, turn 0.35 s, tail 0.4 s | Natural hand-offs; the tail is a beat before the kiosk moves on. |
| Loudness | -16 dBFS speech RMS, -1 dBFS peak cap, one gain per slide | Even level across slides, under the synth music. |

Any change to `voice.json` (engine, voices, timing, encoding or lexicon) changes the config fingerprint and requires rebuilding every slide file (`../voice.md`).
