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

[{"type":"text","text":"A mock booth monitor sits beside a chart titled Seconds on this slide: one row per key, every bar starting at zero, and a dashed line at the 15-second clock. At first the deck waits in a browser window for the arrow key, forever."},{"type":"table","caption":"How long kiosk mode stays on this slide","columns":["Key","Stay","Why"],"rows":[["K, captions off","15 s","The kioskInterval clock, then the next main-line slide"],["K, captions on (the default)","About 38 s","Its 94 caption words roll at 3.2 words per second, with a pause between turns, then the last row stays 3 s"],["V","Up to 60 s more","Holds until the last spoken word, capped so a stalled voice never freezes the screen"],["P","Held","A linked presenter window drives; no clock runs"]]},{"type":"text","text":"The peak is the captions row overrunning the 15-second line: the screen never cuts a line off. The captions length is approximate because caption bursts vary slightly; the voice row shows the cap, not a measured length."}]

#### Visualization

slide-type: guide
narrative-pattern: contrast
techniques: timeline, illustration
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
