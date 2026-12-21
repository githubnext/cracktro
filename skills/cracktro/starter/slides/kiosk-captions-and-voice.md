### The screen waits for the last word, not the clock {#kiosk-captions-and-voice}

#### Summary

K runs the deck unattended on a 15-second clock, but with captions on, as kiosk starts, a slide stays until its last caption has rolled, even past the 15-second clock; V waits for the last spoken word, at most 60 seconds more, and P holds the screen while a presenter drives.

#### Keywords

kiosk, K key, booth, lobby screen, auto-advance, kioskInterval, closed captions, CC, C key, caption dwell, voice, V key, text to speech, voice hold, presenter window, P key, share link

#### Captions

- A lobby screen has nobody next to it to press the arrow. So how does it move on?
- Press K and every slide gets a fifteen second clock.
- Wouldn't a clock cut these very captions off before they finish?
- It would, so with captions on, the screen waits for the last line: about thirty-eight seconds here, over twice the clock.
- And with the voice on?
- It waits for the last spoken word too, capped at one minute so a stalled voice never freezes the booth. Press P and the screen holds while you drive.

#### Reading

[{"type":"text","text":"A mock booth monitor sits beside a timeline. Each row starts at zero. The dashed line marks the 15-second clock. With captions on by default, the screen waits about 38 seconds: a 1.2-second start, 94 words at 3.2 words per second, five pauses of 0.9 seconds and 3 seconds to read the last row."},{"type":"table","caption":"When does the screen advance?","columns":["Playback","Advance","Why"],"rows":[["K, captions off","15 s","The clock runs out"],["K, captions on","About 38 s","The last caption finishes"],["V, 25 s clip","About 38 s","Captions finish after the voice"],["V, 55 s clip (initial choice)","55 s","The voice adds 17 seconds"],["V, 120 s clip","About 98 s","The extra wait reaches its 60-second limit"],["P","Held","The linked presenter controls the screen"]]},{"type":"text","text":"On the voice step, choose a clip length. The hatched bar shows the extra wait beyond captions. The simulation starts each hypothetical clip with the clock and rounds caption time to whole seconds. Actual timing varies with caption bursts, voice startup and polling. Changing the example does not change real playback."}]

#### Visualization

slide-type: guide
narrative-pattern: contrast
techniques: timeline, illustration, custom:live-simulation
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: reference-line, direct-labels, highlight, annotation

#### Rank

total: 84.8
scores: thesis 3, arc 2, focus 2, encoding 3, evidence 2, voice 3, memorability 3
fingerprint: ca4a83c6f309
rubric: 1
ranked: 2026-12-08
why: Evidence: every number carries a unit, the 15 s reference line and a visible derivation line, so the unlabelled-numbers flag is mostly a false positive, but that line (88 words at 3.2 words/s + 3 s) sums to about 30 s, not the ≈35 s shown, because it omits the 1.2 s start and 0.9 s per turn. Arc/focus: after the captions peak at step 2, the voice and presenter rows keep growing, and the full-width accent 'held' bar at the last step outshines the captions bar that carries the message.
fix: visual-language.md `reference-line` + `annotation` with slide-patterns.md 'Stepped timeline and crew clusters': complete the source line (1.2 s + 88 words ÷ 3.2 + 4 turns × 0.9 s + 3 s ≈ 35 s), keep the accent only on the captions overrun and mute the V/P rows to grey as the Release; title "Captions hold the screen 20 s past the 15 s clock"
