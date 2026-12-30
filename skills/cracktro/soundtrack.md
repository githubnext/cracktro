---
keywords: soundtrack, CracktroDeck.synth, graph.soundtrack, game music, action sounds, create-sound-config, drum call, playback, audio preview, offline audio
---

# Game music and action sounds

**One deck, one infinite tune.** Check uninterrupted playback at idle,
across bands and on backtracking. Layer actions over the tune. Keep the
whole deck playable on mute.

`CracktroDeck.create()` supplies a playable default: a Dorian chip lead
with three different replies, a syncopated bass and a kick. For a new
deck, write a [brief](soundtrack-composition.md), choose a [play style](soundtrack-recipes.md)
and give it its own hook in `deck.js`. Use three kinds of sound:

| What the player hears | Where to put it | Lifetime |
| --- | --- | --- |
| Theme and groove | `soundtrack.layers` | Repeat across the whole deck, independent of slide duration and input |
| Change of arrangement | `bands[group]` or [graph.soundtrack](animation-graph.md#choose-the-outputs) | Join or leave the running tune; `sync: "deck"` aligns repeating parts |
| Action | `sounds`, `ui` or a local `cue` | Respond once to an accepted action or observed milestone |

For instance, a routing game can start with the same tune on any slide.
Entering the lab adds a ratchet; the second reveal gets one accent. A
player can send a parcel at any time, even after a long pause.

```js
const soundtrack = {
  seed: 42, bpm: 116, key: "D", scale: "dorian",
  motifs: {
    call:   { degrees: [8, null, 12, 13, null, 12, 10, 9, 8, null, 5, null, 7, 8, null, 9] },
    reply:  { degrees: [12, 13, null, 15, 13, null, 12, null, 10, 9, 8, null, 5, null, 7, null] },
    stride: { degrees: [1, null, 5, null, 8, null, 5, 7] },
  },
  layers: {
    lead: { instrument: "chip", motif: ["call", "reply"], everyBars: 2, beats: .5, gain: .05 },
    bass: { instrument: "bass", motif: "stride", beats: .5, transpose: -12, gain: .035 },
    beat: { instrument: "kick", everyBars: .5, gain: .03 },
  },
  bands: { lab: {
    ratchet: { instrument: "mechanical", everyBars: .25, sync: "deck", gain: .012 },
  } },
};
// In the sorting slide's build(), include this in the returned graph.
const graph = {
  soundtrack: { ready: { instrument: "pluck", notes: [74, 81], cue: { step: 2 } } },
};
const sounds = {
  send: { always: true, gap: .08, events: [
    { voice: "osc", type: "triangle", hz: 440, to: 880, dur: .12, vol: .05, dry: true },
  ] },
};
const sound = CracktroDeck.synth({ muted: false, soundtrack, sounds });
// Pass sound to create({ sound, ... }). Call sound.send() when a send succeeds.
```

Pass the `CracktroDeck.synth({ soundtrack, sounds, ui, muted })` handle as `sound`
in `CracktroDeck.create({ sound })` (or `sound: false` to disable audio). Never pass
top-level `soundtrack` or `sounds` directly to `CracktroDeck.create(...)`, wrap
`sound: { score }`, or call nonexistent `CracktroDeck.sounds(...)` — `build/lint.js`
(`deck/create-sound-config`) rejects these statically and `CracktroDeck.create` warns
at runtime instead of silently falling back to the stock tune.

## Actions

`synth({ sounds })` keeps the default tune. Name effects after actions,
not instruments. Use `always: true` for player input; otherwise the
15-second slide/step window protects against repeating animations. `gap`
limits bursts in seconds. Use the slide's `sound` service, not a new
AudioContext, and don't trigger audio from a render loop.

On scored decks `ui.step` glides up or down; `ui.slide` plays an ascending
or descending pair. Buttons, toggles and simulator controls have their
own voices. Override a kind with an event list or a `(t, kind, opts)`
function (`opts.dir` for navigation); use `ui: false` for music and
authored effects only. A synchronous named sound in a step handler or
an authored step cue takes the place of the stock step sound. A trusted
button click that already made a sound doesn't get an extra tick.

Keep `runtime.js`, `soundtrack.js`, `operators/` and `worker/` together
via the scaffold. Serve over HTTP(S). No external audio, library, slide
script injection or new worker. See the [starter](starter/deck.js) and
[game audio references](soundtrack-references.md#game-music-and-film-scoring).

## Score contract

- `layers` spans the deck, `bands[group]` survives consecutive slides of
  the same group, `graph.soundtrack` starts fresh each visit. Each is a map of
  stable layer IDs to declarations (up to 12 per scope). They add, not
  override. `graph.soundtrack: false` retires **all** score layers; returning
  starts them anew. Reserve this for an explicit rest. An empty object
  only omits local parts. Keep `soundtrack.slides[id]` for generated band
  headers and appendices. The compiled score also exposes authored layers
  under `slides[id]` for inspection and grading.
- `sync: "deck"` on a repeating articulation joins the phase of the
  running score. Enter halfway through a phrase and hear the remaining
  notes, not a replay or a burst. Omit it for a local phrase starting at
  entry. Sustains and one-shot cues have no repeating grid to join.
- Integer `seed` (0) and stable scope and layer names determine variation.
  `bpm` 30–240 (120), four beats per bar. `key` C through B, sharps not
  flats, rooted at MIDI 48–59. `scale`: major (default), minor, dorian,
  pentatonic. `notes` is a simultaneous chord of 1–8 MIDI integers, or use
  `motif` naming a phrase of 1–64 one-based degrees (1–24, `null` rests).
  `transpose` shifts a layer up or down at most 24 semitones. Keep final
  pitches within MIDI 0–127. Noise takes no pitches.
  `delay` (seconds, 0–.05, default 0) plays a repeating part behind the grid.
- `chip` plays a clipped square lead; `bass` a gated triangle (transpose
  down an octave for a bass line). `kick` is an unpitched sine sweep:
  omit both `notes` and `motif`. `pad`, `drone`, `air` sustain.
  `bloom`, `pluck`, `pulse`, `glass`, `bell`,
  `texture` and `mechanical` articulate. Air and texture use filtered
  seeded noise; mechanical is a short dry burst. `tambour` is a
  [rope-tensioned field drum](#write-a-drum-call). `bloom` is a soft sine
  with a 180 ms attack and a 1.85 s total envelope. Space notes about a
  second apart for overlapping melodic lines; leave rests between phrases.
  Articulations repeat
  every `everyBars` (.0625–64, default 1), with `beats` (.25–64, default
  1) between degrees. Fit the phrase inside the interval. `probability`
  (0–1, default 1) admits a whole phrase or chord, not each note.
  `motif: ["question", "answer"]` rotates alternatives from a seeded
  starting point. With `bind.intensity`, list them from quiet to active:
  intensity chooses a phrase at the next boundary and scales gain live.
  **There is no time limit.** Start the lead on the first
  beat after activation. Aim for three distinct pitches in four seconds,
  and leave no more than four seconds between lead notes, including across
  repeats. Reserve probability for accents: the seed can skip entire phrases.
  Before listening, print the visit with `soundtrackPlan(score,
  { id, group }, { seconds: 60, intensity })` from `engine/soundtrack.js`
  in Node. This is a fresh start, not a simulation of the previous slide's
  phase. It lists sustained layers at 0 and each repeating layer's
  admitted note starts (seconds from entry) at that fixed intensity. It
  ignores bindings by default, so two mutually exclusive voices can both
  appear. If the entry is late, shorten the rests or remove the probability
  gate; never add a catch-up note.
- For a **fixed snapshot**, pass `frame` instead of `intensity` to
  `soundtrackPlan`. Supply `frame.values` with the accepted input values
  and graph slots, and any bound `t`, `ambientTime` or `ambient`
  poses. The plan uses the player's mappings to select phrases and omit
  layers with missing scalars or zero target gain or intensity. For example,
  on [Night Shift](images/examples/README.md), compare
  `soundtrackPlan(score, { id: "dispatch" }, { frame: { values:
  { "--bay-busy": 1, "--sort-wait": 5, "--load-wait": 0 } } })`
  with the waits changed to 0 and 6. The bay and tune stay; the queue voice changes.
  Check actual level and stereo changes with the live meter below.
- For **presenter cues**, add `stepTimes` to either plan: map each one-based
  step to the first second you reach it on this visit. For example,
  `soundtrackPlan(score, { id: "kinetic-safe-outputs" }, { seconds: 9,
  stepTimes: { 1: 2, 2: 4.25, 3: 6.75 } })` puts the [writer's fifth](kinetic.md#choreography-presets)
  at 4.25 s, not on the scan or the API result. Count from slide entry;
  the initial state is step zero, not the first advance. Omitted steps
  and times at or beyond `seconds` produce no cue. Without `stepTimes`,
  the tune plays without step accents. Neither mode simulates other
  triggers, scheduling latency, smoothing, the skin or the voice cap.
- `gain` 0–.1 (.025, shared across chord notes), `pan` −1–1 (0), `cutoff`
  40–16000 Hz (1800). `bind` maps these and `intensity` (0–1) from a host
  `source` (`"--energy"`, `"t"` or `"ambientTime"`) or `ambient` target ID
  plus `component` (e.g. `x`, `rz`, `scale`, `strength`, `intensity`).
  `input` increases (default `[0,1]`); values clamp, then map linearly to
  required `range`. Reverse the output pair to invert. `smooth` is an
  AudioParam time constant (.005–5 seconds, default .08); gain smoothing
  wins over intensity smoothing. The OS or Q neutralizes motion, **not**
  music. Center motion mappings on the neutral pose and keep a separate
  audible bed if mapping strength to zero.
- Use [graph signals and tracks](animation-graph.md) to produce host
  slots; never read back CSS. Use `graph.inputs()` for a pure read of
  accepted observations, not simulator calls. Missing scalar
  bindings silence that layer without consuming upcoming notes. When a
  sample arrives, the player skips missed notes and can still play a cue
  whose condition holds. Absent poses leave the layer's base values.
  Share a named pose with SVG, Canvas, [3D](cracktro3d.md), lights and
  [shader adapters](ambient.md#apply-one-sample); for a `sync` group use
  one member's ID, not the group name. Never allocate per particle.
- For **slide-local** accents, replace repetition with a chord or noise
  plus exactly one `cue`: `{ row: 240 }`, `{ beat: 2 }`, `{ step: 1 }` or
  `{ source: "--load", above: .8, hysteresis: .1, cooldown: 3 }`.
  Rows and beats follow the applied graph's track document, not music BPM;
  steps are one-based. Each fires once per visit when observed. Thresholds
  fire on the first high sample, then require a fall below threshold minus
  hysteresis (.05) and a new rise outside cooldown (1 s, minimum .1).
  For a completed reveal, use `--reveal-1` and its actual final value.
  Prefer a single transition to narrating every click. These are sampled
  events, not a lossless queue: don't use for a sub-frame spike or evidence.

### Slide-local scores

Keep the deck-wide lead, groove, tempo, seed and motifs in `deck.js`.
Use `graph.soundtrack` for the slide's own layers. Keep generated appendix
mutes in `soundtrack.slides` on the deck. Check IDs with `deck.list()`.
Pass only shared layers through `kit` and treat them as read-only:

| Intent | `graph.soundtrack` |
|---|---|
| Reuse a map or combine layers ([GAN](../../demos/gan/deck.js)) | `inks` or `{ press, handoff }` |
| Extend a whole map ([title](../../demos/wanninkhof/deck/title.js)) | `{ ...sea, gusts }` |
| Adapt one layer ([gust lab](../../demos/wanninkhof/deck/gust-lab.js)) | `{ mean: { ...sea.mean, bind: { intensity: prediction } }, lull, gust }` |

In [one band](../../demos/attention/deck.js), compare local voices
(`multi-head`), `graph.soundtrack: false` (`attention`, full rest)
and no local declaration (`architecture`, inherited music only).
For a step, slider or selector, expose the value that paints the chart:

```js
return { el, group: "dark", graph: {
  inputs: () => ({ "--dial": dial }),
  signals: { load: { source: "input", key: "--dial" } },
  soundtrack: { motor: { instrument: "drone", notes: [45],
    bind: { gain: { source: "--load", range: [0, .025] } } } },
} };
```

Check changes beyond the final still. In [radio shadow](../../demos/odyssey/deck/radio-shadow.js),
follow `--bandwidth` (120, 40, 120); only the local voice dips. Try all
four [switch combinations](../../demos/tokengeist/deck/trace-lab.js).
Mute and resume on a non-default [selection](../../demos/self-determination/deck/support.js).
For [aggregates](../../demos/path-dependence/deck/urn-lab.js) compare the
actual shares after the same seed and interventions, not rounded labels.
Listen from step zero: `copies` on advance 2 in [copy-number](../../demos/cyp2d6/deck/copy-number.js),
`pinned` on advance 3 in [alignment](../../demos/cyp2d6/deck/alignment.js),
neither on entry. Silent traversal can't verify timing.

## Write a drum call

`tambour` is the one unpitched instrument that takes a `motif`. It reads
the degrees as strokes, whatever the key or scale:

| Degree | Stroke | Sound |
|---|---|---|
| 1 | Tap | Soft single stroke |
| 2 | Coup | Accented stroke |
| 3 | Fla | Grace note 25 ms ahead of an accent on the beat |
| 4 | Ra | Short roll, at most .2 s |
| 5 | Roulement | Roll held through the following rests |
| `null` | Rest | |

```js
motifs: { march: { degrees: [3, null, 1, 1, 2, null, 5, null] } },
layers: {
  drum: { instrument: "tambour", motif: "march", beats: .5, gain: .05 },
  corps: { instrument: "tambour", motif: "march", beats: .5, gain: .025,
    pan: .4, transpose: -2, delay: .012 },
},
```

A roulement stops at the next stroke or at the end of its phrase. Degrees
above 5 and `notes` are rejected. Omit `motif` for a single coup, for
example on a `cue`. `transpose` retunes the drum. A second, quieter layer
with `delay` suggests a corps of drums. Each stroke, flam and roll is one
source under the 32-source cap. The example is an invented pattern, not a
historical call: transcribe those from a period score.

## Playback

Opening an extracted `index.html` directly (`file:`) skips loading the
soundtrack module, even on mute. Synth actions and navigation sounds still
follow the deck's sound settings. Serve the same files over HTTP(S) to hear
the score, including its step cues. No deck-side protocol switch is needed.

For a custom tune, use `synth({ muted: false, soundtrack })` on the
ordinary URL. It starts after the first click or keypress, not on page load,
and respects the viewer's saved mute choice. **M** and the dock speaker toggle
the same sound state. If the deck should require an explicit opt-in for each
load, omit `muted` or set it to `true` on a standalone score.

An explicit `soundtrack` replaces the built-in tune; include `layers`
even if most of the action happens on one slide. Existing `music` maps
and custom sound services don't get a second player. To migrate in
stages use `synth({ music, soundtrack, musicFallback: true })`.
This keeps the band synth's feedback and saved
mute choice. Sound starts on the first interaction unless `muted: true`
or the viewer muted it. Deck, band or slide layers replace the band
transition for that visit. A slide entry of `false` suppresses both.

Use `create({ sound: false })` for a silent deck with no working speaker,
including [slide-local scores](#slide-local-scores).
For a custom sequencer that already supplies music, `synth({ soundtrack: false })`
keeps the legacy synth without the automatic tune. Existing `extend` and low-level
[SynthKit](mechanics-styling.md#themes-sound-and-audio-isolation) remain
available. Do not double-score a band. `music: false` or zero skin volume
blocks the score even when the speaker toggle is on. The [live score
export](soundtrack-grade.md) warns about this. Keep silent skins unchanged;
offer an explicitly selected alternate mix only on request.
The legacy `techno` beat temporarily replaces the score rather than
playing a second rhythm over it. `CracktroQuiz.synth()` supplies its own
[quiz music](room-activities.md) instead of the default tune.
Never unlock from `tick`. Embeds, presenter
views and diagnostics don't run the player. Capture, PDF, reading view,
hidden pages and evidence holds stop it. Recorded voice and speech
synthesis duck the bed to 12% while busy; a live speaker needs a manual
mix or mute. Captions alone do not imply speech.

The main thread reads the latest applied frame. `frame.t`, `beat`, `row`
can hold while slide-local `ambientTime` advances. One 25 ms audio pump
maps presentation time to `AudioContext.currentTime` with 100 ms lookahead
and 40 ms lead. It skips missed notes instead of bursting. No musical
completion promise or independent visual clock. A scoped gain fades out
over 60 ms on departure; future starts are stopped. When a hidden tab
resumes, the first unheard phrase note returns to its place on the grid.
Mute does not pause the presentation: elapsed notes are skipped. The dry compressor
bus survives slide cuts. Budget 32 scheduled or sounding sources including
tails (glass costs two per note, bell three); a chord that cannot fit is
dropped. Leave headroom and rehearse rapid changes.

## Share a soundtrack preview

Deliver a **WebM video with the live score**, not a screenshot, a silent
screen recording or a replacement music track. Show a hold, then a change
the viewer can hear and see. Give a timestamp and say what to listen for.

In Chromium, open the scored deck and check **Share → Video → Sound**.
Recording the score is a separate opt-in, even when playback is on. For
a silent recording leave Sound, Voice and Microphone off. Select
the slides, then **Record video**. Share **this tab with tab audio**; leave
the microphone off unless recording a consenting narrator. The recorder
prefers WebM and requests 192 kb/s for the audio track. For hands-on
interactions capture a live walkthrough with tab audio instead. Playwright's
ordinary `recordVideo` alone does **not** capture WebAudio.

Play and seek the saved file in a fresh browser. Check for a decodable
audio track, audible non-silent passages, unclipped peaks, stereo movement
where intended, and sync at the cue. If the browser saved another format,
use a WebM-capable recorder; don't just rename the file. Disclose any
preview-only gain change and judge the actual deck mix separately.

## Listen and measure

Run [minimum-quality grader](soundtrack-grade.md) on plain score and slide
manifest. Fix objective failures first. `needs-listening` ≠ pass.
Browser checks → Playwright.

Live binding: import `soundtrackMeter` from `verify/shoot.mjs` in browser
test. Fresh scored page → tap synth compressor output once before audio.
Compare identical pitches before/after interaction **on the same step**
to isolate data from cues. Path Dependence `urn-lab` step 4: changing
feedback suppresses late entrant's 392 Hz voice, preserves 147 Hz:

```js
const meter = await soundtrackMeter(page);
await page.keyboard.press("m");
await page.waitForFunction(level => level(392) > -74, meter);
await page.getByRole("button", { name: "strong", exact: true }).click();
await page.waitForFunction(level => level(147) > -60 && level(392) < -80, meter);
await page.keyboard.press("m");
await page.waitForFunction(level => level() < -100, meter);
```

Use the deck's actual controls and pitches. `level(hz)` reads the nearest
FFT bin in dB; `level()` reads the loudest bin. Both default to mono and
return `undefined` until connected. For a pan, compare the same audible
pitch on both sides: `level(370, "left") > -65 && level(370, "left") >
level(370, "right") + 6`, then reverse the channels after the move.
Equal and opposite pans can look identical in mono. These readings include
other synth sounds, not narration; they cannot judge clipping, perceived
loudness or the listener's playback setup.

1. With a fresh profile, traverse **silently** first. Check controls by
   keyboard and touch, captions, narration, reduced motion, reading mode,
   embed, hidden tab, capture and PDF. Every distinction must survive.
2. Enable at low volume. Try ordinary playback, fast forward/back, a direct
   link, a noisy input near threshold and several full loops on the
   busiest slide. Listen across the seam and a mid-bar jump. Compare
   headphones, mono laptop and room.
   Listen for fatigue, pumping, clicks, false emphasis and missed words.
3. Run `node --test engine/soundtrack*.test.mjs` in the skill. Compare
   scheduled versus intended starts, note density, immediate repeats, peak
   active sources, clipping, speech overlap and silence after stop. Compare
   the same [visual workload](perf.md) on/off. A synthetic clock doesn't
   measure hardware latency. Offline rendering cannot judge comfort.
4. Use [playtest](playtest/SKILL.md) and the [experiment host](optimize/SKILL.md#host-adapter)
   with matched, counterbalanced versions: silence, fixed music, seeded
   ambience without bindings, adaptive. Hold narration, content, visual
   seed, dwell and perceived level of audible arms constant. Predeclare
   comprehension/transfer, missed speech, reading time, fatigue, mute use
   and accessibility barriers; separate preference. Obtain consent, allow
   immediate opt-out, and reject regressions even if engagement rises.
   Report sample limits and uncertainty. [Evidence and limits](soundtrack-references.md).
