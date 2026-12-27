### An Efficient State-Space Model for Joint Tempo and Meter Tracking {#title}

#### Notes

illustrative

#### Summary

A loud click lands while a synthetic clock guesses 120 beats per minute at position 24 of 25. Can this clock switch to 100 on the very next observation step?

#### Keywords

Krebs, Böck, Widmer, ISMIR 2015, tempo, meter, frame, BPM, prediction

#### Captions

- You’re tapping twice a second. A loud click interrupts you just before your next tap. Can the tracker slow down immediately?
- I’d want to see its clock. The click is something we heard. The tempo and position are guesses the tracker makes together.
- Freeze that guess at position 24 of 25. What would you expect one frame later?
- I’ll make a prediction, but first I want to know what those 25 positions count.

#### Steps

none

#### Reading

[{"type":"text","text":"Can a loud click slow this clock to 100 beats per minute (BPM) on the next frame? A frame is one observation step, here 20 milliseconds. In this synthetic trace the diamond is the observed click. The circles are positions in a guessed beat at 120 BPM. We pause at position 24 of 25 on beat one. The blank circle is a question, not a predicted result. Pick yes, no or not sure."},{"type":"text","text":"Krebs, Böck and Widmer (2015), §2.1 and p. 74, Eq. 7: a four-beat bar at 120 BPM lasts 240/120 = 2 seconds, or 100 frames of 0.020 seconds each. That gives 25 positions per beat here. Counting positions alone does not settle which moves are allowed."}]

#### Visualization

slide-type: title
techniques: timeline, illustration
composition: single
animation: custom:click-impact
devices: direct-labels

#### Bibliography

- ref: krebs2015
  role: supporting
  claim: The hidden state pairs tempo with position. The synthetic 25-frame beat follows from one position per observation frame.
  locator: pages 72–74, Equation 7
  note: See also section 2.1 on the hidden state.
  display: footer

#### Evidence

docs: bibliography.csl.json

#### Rank

total: 71.2
scores: thesis 2, arc 1, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 28f832a55e25
review: e6b6df4b-60d8-46a8-ab8e-8f571369ef0a
rubric: 3
ranked: 2026-12-27
why: The prominent prediction gives the paper title a concrete question and the spike pins it to 24, but the vote precedes the hidden-state explanation.
fix: Timeline: introduce the frame and distinguish hearing from guessing before asking for a prediction.
