# Game score starting points

Choose a **play style**, not a genre label for the subject. Adapt the
[score](soundtrack.md) to the deck. Keep the first column of music running
even when the player stops moving.

| Play style | Infinite tune | Change of state | One-shot action |
| --- | --- | --- | --- |
| Platform run | 124 BPM, chip octave hop, clipped bass answers off the beat | Add a dry ratchet on the build band | Jump up two notes; reverse their order to return |
| Detective puzzle | 92 BPM, minor pluck riff over alternating root and fifth | A second voice answers when two traces are compared | Pin a clue with a dry double tap; unpin with one |
| Factory builder | 112 BPM, Dorian bass ostinato, a three-note hook displaced one eighth on its return | Accepted queue load opens the rhythm filter | A magnet snaps when a part seats |
| Orbital map | 100 BPM, glass melody over a rolling triangle bass | Zoom adds a high counterline on the same grid | Pan a short probe ping to a selected node |
| Strategy board | 84 BPM, long modal lead with a syncopated plucked reply | Thin the backing during inspection; bring it back on the next beat | Low knock on commit, rising pair on handoff |
| Relay challenge | 128 BPM, call and answer with a steady kick | A second rhythm joins while the round is live | One short fill on reveal, never a beep per vote |

Keep an action responsive after a long hold with `sounds` entries using
`always: true`; bound repeated input with `gap`. Use `cue` for a sampled
milestone instead. If a control already has an effect, don't also score
its animation.

## Motion without Mickey Mousing

Pick **one** relationship, never automatic sound per recipe. Read the
composed pose, after weighting. Input spans here are illustrative. Check
amplitude, axis, pivot and [catalog](ambient/catalog.md) before mapping.

| Gesture | Optional binding |
| --- | --- |
| breathe | `scale` .99–1.01 opens a pad low-pass gently |
| hover | `y` −.03–.03 moves a distant voice a little off center |
| sway | `rz` around zero pans a narrow stereo image |
| drift | `x` slowly darkens filtered air |
| pulse | `intensity` around 1 emphasizes an existing rhythm |
| vibrate | `strength` admits mechanical texture, not a note per oscillation |
| rock | `rz` alternates the brightness of two voices using reversed ranges |
| orbit | `x` pans one voice for the entire field; `y` changes cutoff |
| glance | `rz` briefly exposes an otherwise faint detail |
| shimmer | `intensity` brightens a high harmonic |

For a queue, accept a current-run snapshot before publishing normalized
`--load`. Multiply a visual recipe's weight by that observation. In the
score, map the same channel to `intensity` with `input: [.25, .9]` and
`range: [0, 1]`; give a pluck `motif: ["sparse", "busy"]`. Let the two
phrases use the same harmony and different numbers of `null` rests.
Reverse the range for a layer that should recede. If the model goes
missing, show the error and reset the aggregate, never invent a trend.
