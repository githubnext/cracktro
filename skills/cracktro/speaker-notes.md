# Cracktro speaker notes

Use when adding or revising speaker notes. `SKILL.md` and `content-rules.md`
(public content, provenance, experimental features) still apply.

## Audience and tone

- Read the layout's `audience` summary and Audience section. Write for those
  readers' recorded domain, product and tool familiarity; don't assume
  developers or newcomers. Missing audience context: follow `setup-layout.md` "Mine
  the audience" before drafting.
- Notes are presenter speaking cues in that tone — not a script, pitch or
  changelog — and are never voiced (the recorded voice speaks Captions; see
  `voice.md`). Concrete verbs, short sentences, “you” when it clarifies a
  choice.
- Explain acronyms and mechanisms unfamiliar to these readers in place.
- Aim for 55–95 words (editorial target). Exceed it rather than drop an
  evidence or safety caveat.

## Required structure

Rewrite the slide's existing `notes` property (lint rule
`slides/speaker-notes-cues`) as three newline-separated cues with these
literal labels, in order:

1. **What:** Orient the listener to the visible diagram, code or chart. Name the
   important actors and direction of flow, not every label.
2. **Why:** State the problem this feature or pattern solves and the relevant
   boundary or trade-off. Do not promise safety, savings or causal impact that
   the slide cannot support.
3. **When:** Give one concrete situation in which the audience should use it,
   or a decision it informs. For section maps, explain how to choose a topic;
   for measured examples, describe the reusable pattern, not a universal result.

- Complement the visual; don't read it aloud.
- Preserve labels for synthetic data, measurement windows, attribution
  caveats, prototype/experimental status and security boundaries.
- Distinguish measured results from animated examples; association is not
  sole causation.

## Evidence behind the style

Applications of multimedia-learning research, not evidence that this format
improves learning: coherence (cut irrelevant detail), signaling (cue structure
and key visual relationships), redundancy (explain the graphic, don't recite
its text) — Mayer 2014,
[ch. 12](https://www.cambridge.org/core/books/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning-coherence-signaling-redundancy-spatial-contiguity-and-temporal-contiguity-principles/CD5B7AE1279A9AB81F8EEBB53DBEC86E);
personalization (conversational wording, with boundary conditions such as
expertise and lesson length; claim no universal benefit) —
[ch. 14](https://www.cambridge.org/core/books/cambridge-handbook-of-multimedia-learning/principles-based-on-social-cues-in-multimedia-learning-personalization-voice-image-and-embodiment-principles/3841340D8AD820C26DBCD39AE664BCEC).
Keep research URLs here, never in public notes.

## Authoring and verification

1. Find the stable slide Id and summary in `slides.md`; read only that slide's
   `<deck>/deck/<id>.js`, its current notes and the matching content-rule
   exception. Keep its message and provenance; invent no evidence.
2. For a requested council, two models (honor the requested vendors/models)
   draft independently, then challenge each other. Reconcile against the
   slide, implementation and public-content rules, not majority vote.
3. Read the cues aloud: can the intended reader explain what, why and when
   without unrecorded prerequisites? Check each cue against the visual.
4. Check cue order, word count, acronyms and every illustrative/provenance
   caveat; run the skill's syntax, browser and public-content checks; verify
   toolbar/N-key toggling, current-slide updates and mobile scrolling.
