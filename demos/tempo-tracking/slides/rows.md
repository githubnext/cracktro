### Two clocks hear the same click {#rows}

#### Notes

illustrative

#### Summary

A hidden state guesses tempo and position together. With a 20 ms frame, a beat has 25 positions at 120 BPM but 30 at 100 BPM. Position 26 exists only on the slower row.

#### Keywords

bar pointer, state space, downbeat, meter, hidden state, frame duration, tempo, BPM, Figure 1b

#### Captions

- What does position 24 actually count?
- Frames since the beat began, counting the first as one. The tracker guesses both that position and the tempo. Together they form a hidden state.
- What happens when we count all four beats in this bar?
- Beat one is the downbeat. At 120 beats per minute each beat lasts half a second. That’s 25 frames per beat, or 100 per bar.
- And the slower clock? Would position 26 fit?
- Yes. At 100 beats per minute a beat lasts 600 milliseconds, or 30 frames. Position 26 exists there. Whether we can reach it next is another question.

#### Steps

- Inspect beat 2. Each row repeats its own count.
- Inspect beat 3. Position 24 still fits both rows.
- Beat 4 completes a bar of 100 or 120 positions.
- Return to the downbeat and probe position 26. Only the slower row contains it.

#### Reading

[{"type":"text","text":"Which clock has position 26? A hidden state guesses both tempo and position. A bar groups beats; its first beat is the downbeat. The cyclic bar pointer comes from Whiteley, Cemgil and Godsill (2006). Krebs, Böck and Widmer (2015), p. 74, Figure 1b and Equation 7, allocate one position per observation frame at each tempo."},{"type":"text","text":"Each circle represents a 20 millisecond frame. For these exact synthetic examples divide 60 seconds by beats per minute, then divide by 0.020 seconds per frame. At 120 BPM: 0.500 seconds per beat, 25 positions per beat, 100 per four-beat bar. At 100 BPM: 0.600 seconds per beat, 30 positions per beat, 120 per bar."},{"type":"text","text":"Within each beat, count from 1. Both guesses can accommodate the click at 24. Try 26: the faster row stops at 25, so only the slower row contains 26. A position can exist without being reachable on the next frame."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast, overview-to-detail
techniques: unit-chart, big-number
composition: juxtaposed
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: krebs2015
  role: supporting
  claim: The cyclic pointer represents tempo and position jointly. The proposed discretisation allocates one position per frame at each tempo.
  locator: page 74, Figure 1b, Equation 7
  chart: krebs2015-fig-1b
  note: Original panel crop (CC BY 4.0). The two beat lengths are synthetic. See also sections 1 and 2.1 and reference 20 on the earlier bar pointer.
  display: footer

#### Evidence

docs: bibliography.csl.json

#### Rank

total: 86.4
scores: thesis 2, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: e35d1abfc193
review: e6b6df4b-60d8-46a8-ab8e-8f571369ef0a
rubric: 3
ranked: 2026-12-27
why: The gap above 26 shows how the slower beat fits more frames. Bar and beat counters compete.
fix: Unit chart: name the slower beat's extra frames in the heading and distinguish the counters.
