# Story craft: narrative discovery, literary techniques and presentation research

Stages 3–4 and band/deck composition. A repertoire, not a template: select techniques the evidence supports and the audience needs; never force a hero's journey or name a device on the slide.

Consider `strategies` [addons](addons.md) supplied in the brief (sniff once for standalone
story work). Test their prerequisites against the ledger before choosing beats. Map the result
to the existing dossier fields, not a new schema or an unsupported pattern name.

## 1. Discover the story (stage 3)

Read `intent` and the `evidence[]` ledger side by side; list matching patterns in `narrative.patterns`, strongest first:

| Pattern | Evidence that supports it | Do not claim it when |
|---|---|---|
| `transformation` | a before/after on the intent's own measure | only activity changed |
| `accumulation` | many small outcomes summed over a window | the sum counts touches, not distinct things |
| `discovery` | a finding nobody had recorded before (issue, report, alert) | the finding was already tracked |
| `struggle` | recurring failure clusters, rejected PRs, expired tasks | one transient failure |
| `breakthrough` | a dated change after which the trajectory differs | the change and the shift are unrelated in time |
| `prevention` | a blocked or caught case that is observable (rejected unsafe output, failing check before merge) | it would require counting incidents that did not happen |
| `evolution` | intent, prompt, outputs or template changed and results followed | changes are cosmetic |
| `irony` | outcome differs from what the intent expected | the expectation is yours, not the workflow's |
| `trade-off` | an improvement with a measured cost (AIC, noise, review load) | the cost is assumed |
| `unfinished` | the intent is not yet met and the data shows the gap | you need a happy ending |

- These are story patterns (what the evidence shows). How a data slide's visual states unfold is the visual narrative pattern, chosen at stage 6 (`visual-language.md` §2).
- Never manufacture tension, success or causality. Correlation in time is "after", never "because", unless the ledger has an `impact` entry with `attribution`.
- **Thesis** (`narrative.thesis`): one sentence, at most 220 characters, with a point of view, stating the most interesting evidence-supported observation. It must teach a maintainer of this workflow something and survive the editor reading the ledger. Bad: "Delight improves UX." Good: "Once Delight shrank each task to one file, every closed fix in its newest generation merged; its broader plans before that shipped no PR."
- **Limits** (`narrative.limits[]`): the failures, uncertainty and contradicting evidence the slide must show. Never empty.

## 2. Narrative structure (stage 4, `narrative.structure`)

| Id | Technique | Use when |
|---|---|---|
| `aristotelian` | Plot: events joined by because/therefore, not "and then" (Aristotle, Poetics) | causal links are in the ledger |
| `reversal` | Peripeteia: the trajectory turns against expectation | a dated turning point exists |
| `recognition` | Anagnorisis: a reveal changes what the audience thought was happening | a hidden variable explains the outcome |
| `tension` | Gap between the workflow's ambition and observed reality (Duarte) | outcome falls short or overshoots intent |
| `labov` | Orientation, complicating action, evaluation, result, coda (Labov and Waletzky) | one concrete episode carries the story |
| `in-medias-res` | Open on the most striking outcome, then reveal its origin | one outcome is vivid and verified |
| `nonlinear` | Reconstruct the sequence from its consequences | effects are visible before causes |
| `parallel` | Two workflows, periods, strategies or cohorts side by side | a fair comparison exists |

### Comparing results

Before making a comparison the point of the story, state the question it answers and check that
the cases are comparable: align the measure, units, population or cohort, denominator, time window
and baseline where possible. Label any material difference that remains, show sample sizes and
uncertainty when available, and distinguish an absolute change from a relative one. Do not rank
or imply a winner when the evidence is not like-for-like; explain the limitation or narrow the claim.

Choose the visual form for the reader's task: keep both states visible on a shared scale when they
must inspect a difference; use a stable, staged transition when following one object changing over
time. Preserve the baseline and labels throughout. A measured before/after change establishes
sequence, not cause; claim causality only when the evidence supports attribution.

In runtime decks, `CracktroDeck.compare(el, { sides, extra })` keeps two to four labeled states
visible while the presenter steps the focus; `extra` leaves trailing beats, such as benchmark
evidence, to the deck. Use `reveal` or a staged `layer`/`data-phase` change instead when the reader
should follow one object through sequential states.

## 3. Devices (`narrative.techniques`)

| Id | Device | Guardrail |
|---|---|---|
| `extended-metaphor` | One coherent metaphorical world maps mechanism and outcomes (`story-delight.md`) | every mapping is true of the mechanism |
| `personification` | Processes get roles or habits | no unsupported agency, intent or emotion |
| `juxtaposition` | Contrasting evidence side by side | same units, same window |
| `foreshadowing` | An early clue pays off later in the slide or band | the payoff is shown |
| `motif` | A recurring visual or phrase across slides (`deck.json` `motifs`) | it carries meaning each time |
| `callback` | Revisit an earlier idea with new understanding | the audience saw the original |
| `defamiliarization` | A familiar process from an unexpected angle | it clarifies, not obscures |
| `irony` | Show the gap between expectation and result | the expectation is documented |
| `metonymy` | One artifact (a PR, an issue) stands for the process | label it "representative" or "latest"; say how it was chosen |
| `specificity` | Concrete episodes, files and consequences over abstractions | public, no people |

## 4. Presentation and visual storytelling research

- **Assertion-evidence** (Alley): each beat (`narrative.beats[]`) is a full-sentence assertion plus visual evidence that proves it, citing ledger ids. No topic headings ("Results"), text walls or purposeless metric collections. The headline is the thesis or the first beat; the kicker names the feature in its searchable form (`data-stories.md` "Kicker names the feature").
- **What is / what could be** (Duarte, Resonate): alternate the repository's reality and the desired state (problem → ambition → outcome achieved), only where evidence supports each point. End on a new bliss only the data earns.
- **Narrative visualization** (Segel and Heer): pick a genre (annotated chart, timeline, small multiples, before/after, drill-down). Martini glass: presenter steps tell the story without interaction; the last step opens optional exploration (Show evidence, hover detail, explorer, timeline scrubbing), named in `interaction`.
- **History and team:** when warranted, `aw.history` (milestones), `aw.activity` (synchronized daily series), `aw.crew` (role/engine clusters); wiring and evidence rules in `slide-patterns.md` "Stepped timeline and crew clusters". Compressed timeline gaps are not a linear scale; a concurrent trend does not prove a milestone caused it; crew grouping and bubble weights must not imply unmeasured ownership, contributions or team size.
- `layout` is `"<archetype>: detail"`: a `slide-patterns.md` Archetypes heading, `Concept manifesto`, `Guide board` or `custom: <structure name>` (a bare `custom` fails). The checker flags repeated structure + layout pairs and same-band layout repeats, custom names included.
- Chart recipes, encoding and uncertainty: `data-stories.md`. Archetypes and step engines: `slide-patterns.md`.

## 5. Beats

- `narrative.beats[]`: 2 to 5 entries `{ assertion, evidence: [ids], visual }` in stepping order; each assertion true at the step the audience sees it.
- The final beat answers "why it matters" and reconnects to intent (Labov's coda).
- Captions (`slides.md`) speak the beats, not the metaphor's vocabulary alone.
- If a beat turns on an evolving mechanism or a what-if, note in `visual` what the audience could change or advance and what they should predict; leave metaphor and model choice to stage 6 ([Simulation fit](story-delight.md#simulation-fit)).

## 6. Band and deck composition

Plan the [adventure](adventure.md) before assigning scenes; repeat after integration. Stage 7 checks how the band answers its question and advances the deck. Escalation is one option, not the definition of progress.

- **Band theme** (`deck.json` `bands[].arc`): one band, one theme. The header names it in two or three words; the arc states the dramatic question and how the last slide answers it ("Review: can a bot's review be trusted? Only the findings that survive a second check reach the PR."). Slides sharing a cluster but no question are a list: find the question or regroup.
- **Band size**: use the scenes the argument needs. Split at a change of question; merge redundant detours. Memory studies do not prescribe slide counts.
  - Header-less solo slides (title, hook, inspiration interlude, standalone finale) are punctuation, not bands: mark them `solo: true` in `deck.json`.
  - List every main-line slide in `bands[].slides`, dossier or not.
- **Band shape**: choose from the intended discovery and record each slide's role in `band.role`. Optional dramatic examples, not size or peak requirements:

  | Slides | Shape | Roles in order |
  |---|---|---|
  | 3 | Setup, turn, payoff (Aristotle's whole; rule of three) | Establisher, Peak, Release |
  | 4 | Kishōtenketsu: introduction, development, twist, reconciliation (no conflict needed) | Establisher, build, Peak (the twist), Release |
  | 5 | Freytag: exposition, rising action, climax, falling action, resolution | Establisher, build, Peak, build, Release |
  | 6–7 | Escalation: each build adds one new idea; a midpoint reversal raises the stakes before the Peak | Establisher, builds, reversal, Peak, Release |

- **Band arc** (`deck.json` `bands[].arc`): relate workflows as a pipeline, contrast, pair or escalation. Record `bands[].transitions`; a held comparison can bridge as well as a spoken question. Open fresh after the header while recalling the relevant earlier insight.
- **Deck arc** (`deck.json` `thesis`): the repository's adoption of agentic engineering (Actions-only: how the repo verifies and ships, `github-actions.md` §5).
  - Open in medias res: the title, then a [hook slide](#the-hook-slide) in its own solo band, then always the product's own band: what the repository builds, for whom, and its headline features in action (`default-deck-arc.md` deck skeleton step 3).
  - Vary demand; distinguish measured "what is" from hypothetical "what could be".
  - Close with an honest `unfinished` coda and a callback to the opening.
- **Motifs** (`deck.json` `motifs`): two or three recurring elements showing progress or a new view.

### The hook slide

The slide right after the title gives the presenter about seven seconds to win the room. Craft it last, after the thesis and arc exist, as deliberately as the Peak: it decides whether the audience leans in for everything that follows.

- **Own band:** a solo, header-less group (e.g. `group: "hook"`, `solo: true` in `deck.json`) between the title and the product band. Never a band header, kicker stack or agenda in front of it; a header spends the seven seconds on a label.
- **One idea, read at a glance:** a single headline of about ten words or fewer and one dominant visual. Fully legible on arrival with no click, step or scroll; motion may draw the eye but never gates the message.
- **Open a gap:** pick the strongest true tension in the evidence, such as a surprising measured number, a before/after contrast, a pointed question the deck answers, or one live moment of the product doing the unexpected. Withhold the explanation; the bands that follow close the gap and the finale calls back to it.
- **Earned, not invented:** cite measured claims from the ledger like any other slide. A hook that overstates, teases a result the deck never delivers, or relies on shock unrelated to the thesis fails review. No workflow names, jargon or acronyms the audience has not met.
- **Tested:** draft at least three hooks (number, question, contrast or moment), and keep the one a newcomer could repeat after a seven-second glance. Its caption in `slides.md` is the line the presenter says, not a description of the slide.

### Band entry and exit surveys

When evidence could change a decision, invite a silent prediction after the header and revisit
it before the band closes. Follow [Survey design](survey-design.md) for timing, question wording,
room-free delivery, a worked pair and [research references](survey-design.md#references).

<!-- instruction-prefix-end -->

## References

Agent-facing; slides follow the `content-rules.md` URL allowlist.

- Aristotle. *Poetics*. https://classics.mit.edu/Aristotle/poetics.1.1.html (`aristotelian`, `reversal`, `recognition`: plot as a causal chain; causal links must come from the ledger)
- Labov, W. and Waletzky, J. (1967). *Narrative Analysis: Oral Versions of Personal Experience*. https://doi.org/10.1017/9781009208932.008 (`labov`, beat order, coda)
- Duarte, N. (2010). *Resonate*. https://www.resonatebook.com/chapter-2/ (`tension`, what is / what could be, deck pacing)
- Segel, E. and Heer, J. (2010). Narrative Visualization: Telling Stories with Data. *IEEE TVCG*. https://doi.org/10.1109/TVCG.2010.179 · https://idl.uw.edu/papers/narrative (genres, martini glass, `interaction`)
- Alley, M. (2013). *The Craft of Scientific Presentations*. https://doi.org/10.1007/978-1-4419-8279-7 (assertion-evidence beats)
- McKee, R. (1997). *Story*. ReganBooks. (band as a sequence of two to five scenes culminating in greater impact)
- Gulino, P. J. (2004). *Screenwriting: The Sequence Approach*. Continuum. (band theme: a mini-movie with its own dramatic question)
- Freytag, G. (1863). *Die Technik des Dramas*. (five-slide shape)
- Miller, G. A. (1956). The Magical Number Seven, Plus or Minus Two. *Psychological Review* 63(2). https://doi.org/10.1037/h0043158 (upper bound of seven)
- Cowan, N. (2001). The magical number 4 in short-term memory. *Behavioral and Brain Sciences* 24(1). https://doi.org/10.1017/S0140525X01003922 (four-or-five sweet spot)
- Minto, B. (2009). *The Pyramid Principle* (3rd ed.). Pearson. (groups of three to five under one governing thought)
- Chesky, B. (2017). Do Things That Don't Scale. *Masters of Scale*. https://mastersofscale.com/brian-chesky/ (eleven-star exercise in `story-delight.md`)
