---
keywords: checkpoints, deck-wide review, self-test, self-paced quiz, live room quiz, ontology relationships, word bank, retrieval practice, PDF worksheet, Octicons
---

# Checkpoints

An optional deck-wide self-test generated from the
[published ontology](bibliography.md#ontology-explorer). The viewer can answer a few
questions about concepts and relationships from across the presentation, or move on.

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
meta. Other folders (`--dir`) never get checkpoints. A missing or invalid snapshot adds
no checkpoint and no error.

## Placement

One **Checkpoint** slide follows the authored slides, before any automatic Bibliography
or Ontology slides. Open it from the slide map, search, or `#checkpoint` (`#checkpoint-2`,
etc. if taken). It does not renumber authored slides. It has no `slides.md` entry,
captions, or voice.

Changing bands, slide order, or example columns does not change the questions. A concept
does not need a slide link to appear. Add `slides` links to the snapshot when you want
viewers to be able to revisit a specific explanation.

## Questions

Up to six per round, sampled from the published relationships (excluding
self-relationships) and concept summaries. The first round is deterministic:

- **Multiple choice:** `Source verb …?`, choose the target concept.
- **Fill in the blank:** `Source ___ Target.`, choose the verb from a word bank. With
  only one verb in the ontology, the blank asks for the target concept instead.
- A concept with a `summary` adds **Which concept is this?** with its
  label masked in the summary. Concepts with the same summary or the same masked
  prompt are never offered against each other.

Decorative Octicons distinguish prompts and individual answer buttons without
hinting at the answer. The icons stay the same when a question comes back for review.

Wrong answers are anything the ontology does not state: other verbs, or concepts the
source is not related to, drawn from the full snapshot. Questions need at least one
distinct wrong answer. If none qualify, the checkpoint shows a message instead of a
round; the facts are still available in reading view. A snapshot with neither a
relationship between distinct concepts nor a concept summary adds no checkpoint. A label
that also names a valid answer is never used as a distractor. Write specific
verbs (`shows one row per`, not `shows each`): a vague verb makes a "wrong" answer
read as true.

## Playing

Outside a live room, answers are buttons and navigation never requires an answer.
Each answer shows the stated fact. A missed question comes back once at the end of the
round, with links to the slides that teach the concept and to the Ontology explorer. The status line
keeps a score (first tries only) and a streak; **Play again** starts a new round.
Nothing is stored: a reload starts over.

With `serve.mjs --room`, open the presenter URL printed by the server. The checkpoint
uses the first eligible question for **one untimed [live quiz](room-activities.md#live-quizzes)**.
Press → to start and → to reveal, or use the presenter toolbar. Then navigate onward as usual.
Participants answer on their phones, and a correct answer adds 1,000 points to
the room leaderboard. Without the presenter token, the full round stays self-paced.

The checkpoint uses the deck's typography and its own theme accent, re-applied
when the skin or colour scheme changes.

The reading view lists relationships and concept summaries in tables. A PDF export prints
the round's questions with their options as a worksheet. If the checkpoint engine
cannot load, export reports the error instead of capturing the loading message.
