### A changed caption mutes its old recording {#how-the-voice-works}

#### Summary

The voice is built from the captions: each recording is stamped with a hash of its caption lines and plays only while that hash still matches, so a changed caption mutes the old take and a local browser voice reads the new words until voice.mjs rebuilds it.

#### Keywords

voice track, voice pipeline, text to speech, caption hash, FNV-1a, stale clip, voice/index.json, voice.mjs check, voice.mjs build, speechSynthesis, browser voice, V key, voice.md

#### Captions

- Last week you recorded the voice. Today you change one caption. Does the recording still say the old words?
- Never. Each clip carries a fingerprint of its words; change one and a browser voice takes over.
- So how do I get the recorded voice back?
- Run voice check. It names the clip to rebuild.

#### Reading

deck

#### Visualization

slide-type: diagram
narrative-pattern: journey, anomaly
techniques: flow-diagram, code-listing
composition: panels
animation: progressive-reveal, staged-transition
devices: highlight, annotation
continuity: The spatial preview shows captions, fingerprint and the recording-or-browser-voice choice before the staged grid walkthrough.

#### Rank

total: 84.8
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 1, memorability 3
fingerprint: 63f43c18415f
rubric: 1
ranked: 2026-12-08
why: Captions are printed verbatim on the slide (95% overlap), so the voice recites rather than adds perspective.
fix: visual-language.md highlight + annotation: show only the one changed caption line and its hash diff, and let the captions carry the why; title "Change one word and the old recording falls silent"
