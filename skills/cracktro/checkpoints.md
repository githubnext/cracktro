---
keywords: checkpoints, self-test, self-paced quiz, room quiz, phone answers, ontology relationships, word bank, band review, recall
---

# Checkpoints

Optional self-test slides generated from the deck's [ontology](bibliography.md#ontology-explorer).
At the end of each band the viewer answers a few questions about the relationships the
band has just taught, then moves on.

## Enable

Set both keys in `.github/cracktro.md`, then rerun `node <skill-dir>/scaffold.mjs`:

```yaml
ontology: on
checkpoints: on
```

`checkpoints: on` without `ontology: on` is an error. Scaffold writes
`<meta name="cracktro-checkpoints" content="on">` into the configured deck's page and
copies `checkpoint.js` beside the runtime, which loads it only when a viewer reaches a
checkpoint. `checkpoints: off` (the default) removes the meta on the next scaffold run.
`--stage`, `--runtime-only`, `--sync-scripts` and `update.mjs` find the module from the
meta. Other folders (`--dir`) never get checkpoints. A missing or invalid snapshot adds no
checkpoints and no error.

## Placement

A concept is taught in the last band that shows any slide in its `slides` list (band
header ids count). A relationship is asked at the end of the first band by which both
of its concepts have been taught. Relationships with an untaught concept and
self-relationships are never asked. A band with nothing to ask gets no checkpoint.

The checkpoint is the band's last slide: `#checkpoint-<band>` (with `-2`, `-3`… if
taken). It joins before numbering, so the band header, slide map, search and links
list it. It is not in `slides.md` and has no captions or voice. Single-slide rows such
as the title or finale get one too when a relationship only becomes askable there.
If the band header asks a `question`, the slide before the checkpoint answers it.

## Questions

Up to six per checkpoint, drawn from the band's relationships in a seeded order:

- **Multiple choice:** `Source verb …?`, choose the target concept.
- **Fill in the blank:** `Source ___ Target.`, choose the verb from a word bank. With
  only one verb in the ontology, the blank asks for the target concept instead.
- A concept of the band with a `summary` adds **Which concept is this?** with its
  label masked in the summary. Concepts with the same summary or the same masked
  prompt are never offered against each other.

Wrong answers are anything the ontology does not state: other verbs, or concepts the
source is not related to, taken only from concepts taught so far. Questions need at
least one distinct wrong answer. If none qualify, the checkpoint shows a message
instead of a round; the relationships are still available in reading view. A label
that also names a valid answer is never used as a distractor. Write specific
verbs (`shows one row per`, not `shows each`): a vague verb makes a "wrong" answer
read as true.

## Playing

Outside a live room, answers are buttons and `→` always moves on. Each answer shows
the stated fact. A missed question comes back once at the end of the round, with links
to the slides that teach the concept and to the Ontology explorer. The status line
keeps a score (first tries only) and a streak; **Play again** starts a new round.
Nothing is stored: a reload starts over.

With `serve.mjs --room`, open the presenter URL printed by the server. Each band
with an eligible question runs **one untimed [live quiz](room-activities.md#live-quizzes)**.
Press → to start, → to reveal, then → to move on, or use the presenter toolbar.
Participants answer on their phones, and a correct answer adds 1,000 points to
the room leaderboard. Without the presenter token, the full round stays self-paced.

A checkpoint wears its band's theme: the band background, the deck's type families and
the band accent, re-applied when the skin or colour scheme changes.

The reading view lists the checkpoint's relationships as a table. A PDF export prints
the round's questions with their options as a worksheet. If the checkpoint engine
cannot load, export reports the error instead of capturing the loading message.
