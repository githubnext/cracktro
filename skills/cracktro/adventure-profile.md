# Adventure Profile v1

Use private JSON, one revision, independent reviewer and evidence channel per
file. Never write scores into the served deck. Run from the skill directory:

```sh
node story/rank.mjs adventure --review review.json
node story/timeline.mjs visit.json
```

These supplement `rank --summary`, not a new weighted rank. Valid reports may
contain vetoes. Match IDs, route order, substantive flags and revision against
the complete inventory before accepting a report. Do not reuse a profile when
order, audience, environment, rubric or a shared dependency changes.

## Rating contract

`{version:1, revision, reviewer, channel, deck, bands}`. Channel is `agent`,
`human-observation` or `human-report`; use a nonidentifying reviewer code.
Each unit has `{id,scores,evidence}`; each band adds `substantive` (boolean)
and `slides` (ordered units). Scores and evidence are maps with exactly the
keys below; see [executable examples](story/profile.test.mjs). Require a
nonblank frame, task, audit or consent-cleared observation reference with a
reason per key, including omissions. Never include keys or raw responses.

**Common method and anchors for every row:** independent inspection of one
rendered unit in context per reviewer, one ordinal judgment per applicable
dimension, not a population average. 0 = contradicted or absent despite an
observed opportunity; 1 = partial, misleading or requires rescue; 2 = meets
the named test unaided; 3 = clear and robust on an alternative case or path.
`null` = no evidence, not failure; only interaction allows `"n/a"` when no
action is relevant. Score opportunity handling even for a justified still.
Group by channel, task and role; report counts at each anchor, disagreement
and unknowns. For a narrow visit leave unobserved judgments null. Human
reports establish perceptions only; agent recall, effort and interest are
synthetic diagnostics. Never infer retention from immediate recall.

The last column points to the [decision index](https://github.com/githubnext/cracktro/tree/main/docs/adventure)
by stable ID, not validation of these local adaptations. H = engineering
heuristic. All anchors and coverage cutoffs are local hypotheses; calibrate
with double ratings, inspect disagreement and test against held-out outcomes.

| Unit / key | Test and evidence for 2 | Limitation / origin |
|---|---|---|
| Scene `role` | Assigned task succeeds at intended step | Depends on brief; H |
| `fidelity` | Claim, warrant, scope and source agree | Requires expert audit; comm-toulmin-2003 |
| `clarity` | Reader identifies the term, relationship or next step; states units if relevant | Audience-specific; comm-rougier-2014 |
| `craft` | Legible alignment, hierarchy and finish on captures | Taste varies; ux-visawi |
| `accessibility` | Equivalent keyboard, reduced-motion and reading result | Inspection cannot certify all access; H |
| `interaction` | Action is found, consequence read and reset | Prior familiarity; museum-allen-2004 |
| `contribution` | Removal loses a prerequisite, link or deliberate pause | Order-dependent; story-segel-heer |
| Band `question` | Reader restates purpose on entry | Prior interest; learn-loewenstein-gap |
| `coherence` | Explains why these scenes belong together | Recall bias; story-busselle-bilandzic |
| `progression` | Each inference has its prerequisites in time | Expertise varies; learn-r5 |
| `curiosity` | Names a specific unresolved gap | Not performance; learn-gruber-curiosity |
| `appeal` | Reports inviting, readable visual treatment | Halo effect; ux-perceived-usability |
| `discovery` | Justifies a stated conclusion from evidence or, in inquiry, derives it before disclosure | Only independent pre-reveal insights count for discovery rate; learn-danek-wiley |
| `interaction` | Completes meaningful comparison and returns | Dwell is ambiguous; museum-sandifer-2003 |
| `pacing` | Can follow changes and inspect evidence without rushing | Subjective time; story-editing-density |
| `contrast` | Explains the purpose of variation or repetition | Novelty fades; ux-novelty-over-time |
| `engineFit` | Substitution comparison supports selected technique | Counterfactual unless tested; story-tversky-animation |
| `payoff` | Connects resolution, evidence and limits to question | Surprise insufficient; comm-dahlstrom-2014 |
| `understanding` | Explains the mechanism, uses the definition or states the argument's scope unaided | Not transfer; learn-r13 |
| `memory` | Recalls central relationship at specified delay | Recognition differs; story-borkin-recall |
| Deck `coherence` | Connects bands to one defensible thesis | Order effects; story-segel-heer |
| `progression` | Uses earlier insight to explain later result | Prior knowledge; learn-r22 |
| `adventure` | Reconstructs linked investigations and consequences | Not a validated scale; H |
| `diversity` | Activities differ where purpose differs | Entropy ignores meaning; H |
| `rhythm` | Reports manageable shifts and recovery across bands | No ideal curve; game-flow-puzzle-difficulty |
| `learning` | Integrates concepts on an independent assessment | Baseline required for gains; learn-freeman-active |
| `fidelity` | Final synthesis preserves contradictions and scope | Requires source audit; comm-toulmin-2003 |
| `identity` | Recognizes consistent motifs and visual grammar | Not usability; ux-visawi |
| `engagement` | Reports sustained interest in the route | Not mastery; ux-ues-sf |
| `transfer` | Solves an unfamiliar case without hints | Depends on task distance; learn-lazonder-harmsen |
| `memory` | Recalls milestones and thesis after stated delay | Attrition; story-borkin-recall |
| `opportunities` | Feasible benefits addressed or justified by comparison | Inventory selection bias; H |

Role fitness = `fulfilled / (total - unknown)` across reviewed slides; publish
unknown and total too. Adventure coverage = `covered / substantive`: every
applicable band and constituent scene judgment must be known and ≥2. Inspect
`deficientBands` missing versus unknown, not just the lower bound. No eligible
units means unmeasured for **all** ratios. Fidelity vetoes, failed source,
numeric, simulation or access checks block promotion regardless of coverage.

## Timeline

Use `{version:1, revision, channel, inventory, decisions, bands:[{id,rows,attempts}]}`.
`plan` is also a channel here, never mixed with observed attempts. Use a new
file per observed route. Copy slide IDs and roles from the story inventory.
Example row (see [tests](story/timeline.test.mjs) for complete inputs):

```json
{"id":"scale","role":"experiment","seconds":35,"cognitive":2,"visual":1,"interaction":2,
 "activity":"compare","purpose":"test a prediction","mechanic":"toggle","mode":"explore",
 "significance":"distinguish weights from values","payoff":"B gains weight","evidence":"frames 2-3",
 "content":true,"progress":true,"discovery":true,"bridge":true,"alternative":true,"behavior":"computation"}
```

Seconds are planned or observed elapsed exposure. Demand axes: 0 absent,
1 light, 2 focused, 3 intense. Code activity, purpose and mechanic consistently
before comparing. Mark new inference, substantive discovery opportunity, clear
incoming transition and available alternative independently. `mode` is
`explain`, `explore` or `other`. Automatic diagnostics report max-axis counts,
adjacent maxima, cognitive maxima, stalled and repeated runs with durations,
missing bridges, changes between non-other modes, gaps between discovery scene
ends, available paths, category counts and Shannon bits over activity-purpose
pairs. Inspect adjacent bands as well as the flattened route. High diversity
can mean fragmentation. Compare predicted peaks with observed efforts, pauses,
retries and fatigue; revisit classifications, never fit an ideal waveform.

On applicable content, independently code dominant behavior from rendered
evidence: `static`, `decorative`, `reveal` (meaningful progression), `evidence`
(animated comparison), `computation` (live result), `exploration` (reader-led
test). Last four / applicable = semantic liveness. A spinning chart or inert
control is not exploration. This distribution is **not** a quality gate.

Freeze ordered `{id,band,benefit,engine,reviewer}` inventory entries before
variants. Initialize feasible opportunities as `missed` with a baseline reason;
the digest binds feasibility, not the eventual solution. Save `coverage.pin` externally and supply as top-level `pin` on
replays. `decisions` maps opportunity ID to `{status,reason}`. `exploited`
and suitable `alternative` count as addressed; justified `rejected` and
`missed` remain in feasible denominator. `infeasible` and `unknown` (including
omitted) are reported apart. Freeze feasibility independently; challenge
reclassification before comparing, not after seeing results.

Each attempt has booleans `interactive`, `discovery` (attempted). Optional
boolean probes: `perceived`, `predict`, `alternatives`, `hypothesis`, `boundary`,
`consequence`, `question`, `resolution`, `support`, `limits`, `transfer`,
`coherence`, `journey`, `synthesis`. On applicable visits code `curious`,
`appeal`, `progression`, `rushed`, `slow`, `friction`, `fatigue`, `monotony`,
`overload`, `weakTransition`, `satisfying`, `continue`, `motifUseful` and
`staticLoss` (benefit lost in the substitution trial). These count yes /
measured, not a single good/bad scale. Separate perceived from observed
responses. Score substantive explanations, not clicks.
For discovery add independent `grader` code, `correct`, `assisted`; report
correct / attempted with incorrect, unmeasured and help strata separately.
For interaction only: `unaided`, `help`, `recovered`, `reset`, `alternate`,
`firstSeconds` to a meaningful action and integer `errors`. Use separate
eligible cohorts for recovery after error. Missing is neither zero nor false.
Pool attempts only for descriptive counts; account for repeated readers in
inference. No timer, hook or questionnaire runs in a published deck.
