### Sounds are notes, not audio code {#sound-is-data}

#### Summary

A named sound is a short list of voice events in CracktroDeck.synth's sounds; each step draws one real entry on a pitch-over-time score and plays it, then the runtime's overtones, filter and echo appear in grey.

#### Keywords

sound, synth, CracktroDeck.synth, sounds, voice events, bell, pad, osc, overtones, filter, echo, music, mute, M key, cue window, techno, techno bed, beat

#### Captions

- Do I have to write audio code to give a slide a sound?
- No. A sound is a line of data: a bell on note eighty-four, a pad chord, a sliding oscillator.
- So who makes it sound good?
- The runtime. Everything in grey, the overtones, the filter sweep, the echo, is work you never wrote.

#### Reading

deck

#### Visualization

slide-type: diagram
narrative-pattern: accumulation, reveal
techniques: illustration, code-listing
composition: superposed
animation: progressive-reveal
devices: annotation, highlight, direct-labels

#### Rank

total: 86
scores: thesis 3, arc 3, focus 1, encoding 3, evidence -, voice 2, memorability 3
fingerprint: 973e18ff31b0
rubric: 1
ranked: 2026-12-08
why: Twenty-six numbers (axis ticks, Hz notes, code literals) compete with the pitch-over-time score.
fix: visual-language.md direct-labels with muted context: drop axis ticks and per-entry Hz annotations, keep notes on the score and the grey runtime layer as the only contrast; title "You write three notes; the runtime writes the rest"
