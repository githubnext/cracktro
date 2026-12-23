# Grade a soundtrack

A minimum-quality gate, not a taste test. It answers two questions
separately: **does the score break an objective rule?** and **has a person
listened?** Passing automation never means the music is good, helpful or
comfortable. A deliberately disabled score gets a separate `silent` verdict.

```sh
node <skill-dir>/soundtrack-grade.mjs score.json --slides slides.json
```

`score.json` is the plain data you pass as `CracktroDeck.synth({ soundtrack })`,
or the whole synth definition. The grader reads JSON and never runs deck code.
Don't hand-convert the literal: add `--score score.json` to the manifest
command below to save the score the live deck declared
(`soundState().score`). Use the ordinary demo URL; the command fails when
that page declares no score. The default tune is exported like an authored one.
If the active skin suppresses playback, `--score` warns on stderr but still
exports the declaration. A clean grade does not check the skin. On current
runtimes `soundState().scoreBlockedBySkin` distinguishes this from the
ordinary muted start, even before you enable sound.

`--score` also warns when the same synth declares legacy band music
(`soundState().scoreHasBandMusic`). The plain score JSON cannot carry that
warning. With `musicFallback: true`, check the unscored transitions separately;
otherwise check for overlaps between the two sources of music.
Named slide sounds alone do not trigger this warning.

`slides.json` lists every slide in order:
`[{ "id": "reactor", "group": "lab", "steps": 2, "speech": true },
{ "id": "derivation", "quiet": true }]`. Don't write it from the source:
`node <skill-dir>/verify/soundtrack-slides.mjs <deck-url>` reads every live
slide with its group and step count. Headers and references inherit the
same continuous tune as the rest of the deck.

Repeat `--quiet <id>` only for intentional rests. Unknown IDs fail the export.
These flags mark the manifest, **not** the score: a layer leaking onto a
quiet slide will fail grading. Add `speech` by hand where someone talks.

```sh
node <skill-dir>/verify/soundtrack-slides.mjs '<deck-url>' \
  --score score.json --quiet reported-results --quiet atlas-cost > slides.json
```

Grade the URL you intend to share. The preview server and Pages build can
add an ontology that a plain static server omits. Use the actual generated
ID if you need to mark a rest there.

The default hold is one minute per slide. Optional `dwell` overrides it for
short visits or extended stress tests (maximum 3600 s). `--json` prints the
report. Exit 0: silent or no failure, 1: failures, 2: tool error.

## Verdicts

- `silent`: no score (`null`, `false` or absent). Done after the silent
  traversal you already owe every deck.
- `fail`: fix every failure, then rerun.
- `needs-listening`: objective rules hold. The gate closes only after a
  person completes every pending review item below and records it in the
  PR or playtest notes, with any warnings explained or fixed.

## Objective failures

| Rule | Fails when |
| --- | --- |
| `contract` | The engine's `compileSoundtrack` rejects the declaration. |
| `dead-scope` | A `slides` id or `bands` group matches no slide in the manifest. |
| `dead-cue` | A `{ step }` cue exceeds the slide's `steps`. |
| `quiet` | A `quiet` slide inherits or declares any layer. Use `slides[id]: false`. |
| `headroom` | Peak layer gains on one slide sum above .25. |
| `voices` | The real player exceeds 24 simultaneous sources or rejects an attack at its 32-source limit. |

For `bind.gain`, headroom uses the higher end of `range`, even for a
reversed mapping. A missing scalar silences the layer, so its base gain
doesn't count. A missing ambient pose keeps the base gain, so the grader
uses it if higher.

The simulation runs the engine's player against a mock audio clock.
For slides with bound gain or intensity, it tries the low, middle and high
points of each shared input's combined span in three separate visits. This
catches inverted mappings and overlapping crossfades. Time advances normally;
threshold inputs toggle each sample. The report takes the highest count
for each metric and earliest attack across visits, not their sum. Other
combinations of inputs or phrases can still be busier.
**First attack** (`firstOnsetSeconds`
in JSON) is the earliest scheduled articulation on that slide, including the
player's lead time. It excludes sustained beds and starts queued at or beyond
the end of the hold, and is omitted when none occur. Compare it with the time
you expect to spend on the slide: a sparse figure can miss the entire visit
even when its average density looks fine. The grader advances one step
every two seconds; that is not a prediction of presenter timing. For
individual layers and rehearsed step times, use
[`soundtrackPlan`](soundtrack.md#score-contract).

`peakSources` counts admitted
sources only: two simultaneous eight-note bells need 48 partials, so the
player starts 24 and rejects the second chord (`voiceLimitHit`). It cannot
hear timbre, masking, latency or fatigue.

## Warnings to audition

`no-tune` flags a missing reliable deck melody. Give a lead a nonzero
gain, at least two distinct pitches in each motif, and no probability,
gain or intensity gate. A drone, a bass line or local cues alone don't count.

`late-melody` flags a slide with motifs but no planned motif note in the
first two seconds or before a shorter visit ends. This checks the seeded
plan, not live bindings or volume. Pads and step cues don't count as a tune.

Other warnings: `headroom` above .12, `speech-density` above 30 onsets/min with bright
attacks under `speech`, `short-loop` (an unvaried deck or band phrase
repeating within 8 s, excluding sustains, kick, bass and mechanical
rhythm), `neutral-pose` (an ambient input span that excludes
the resting `scale` 1 or position 0, so it saturates), `unused` motifs,
`double-score` (both `music` and `soundtrack`) and `no-manifest`. These
thresholds are [proposals](soundtrack-composition.md#what-warrants-these-choices),
not science. Keep a warning only with a written reason.

## Listening review

Report each as passed or failed; never infer it from the numbers. Follow
[listen and measure](soundtrack.md#listen-and-measure).

1. `silent-control`: the silent traversal keeps every distinction.
2. `opt-in`: nothing sounds before the first interaction (or before M for an explicit opt-in score); mute, `music: false` and zero volume stop it.
3. `speech`: words stay intelligible over the ducked bed.
4. `transitions`: fast navigation and backtracking keep the phrase in time.
5. `actions`: each accepted action gets one clear response over the music.
6. `dwell`: the hook survives several loop seams without stalling or restarting on input.
7. `devices`: headphones, mono laptop and room.
8. `bindings` and `cues` (listed when present): each input moves its layer,
   a missing input remains acceptable, and each cue marks a transition,
   not correctness or severity.

Claims about learning or engagement need the [playtest](playtest/SKILL.md)
comparison against silence, not this grade.
