---
keywords: visualization, motion, composition, animation, presentation devices
---

# Visualization composition, animation and devices

In a [directed scene](art-direction.md), protect the focal silhouette and copy
before placing context. Never move the camera during encoding or a hold.

Follow `data-stories.md` §4 for animation. See [visualization pattern language](visual-language.md)
for layers and evidence tags.

## 4. Composition and animation

**Composition** is how views share the stage. `single`, `juxtaposed`, `superposed` and `nested` follow
Gleicher et al.'s comparison taxonomy [H]; `sequential` is a slideshow within the slide (Segel & Heer [H]);
`panels` is a comic layout (Bach et al. 2018 [H]); `dashboard` is several coordinated charts.

| Id | Use when | Avoid when |
|---|---|---|
| `single` | one chart answers the takeaway | the message is a comparison of states |
| `juxtaposed` | states must be compared precisely | the point is to follow a change, or panels need different scales |
| `superposed` | few series share an axis; differences are small | more than ~4 overlapping series |
| `sequential` | one object changes state: show the first state on entry, then replace it in place on each presenter step | the audience must compare non-adjacent steps |
| `nested` | detail inside an overview (inset, lens) | the inset hides the context it explains |
| `panels` | a data comic: question, evidence, answer | reading order is unclear without flow marks |
| `dashboard` | the message is that several measures move together | any one chart must be read precisely |

**Animation** is how states change. Evidence: [E] viewers track only one or two moving objects (Franconeri et
al. 2021); animation showed no accuracy advantage over labelled static diagrams and sometimes more errors, while
rated easier (Tversky et al. 2002, via Franconeri et al.); staged transitions between statistical charts were
preferred and sometimes more accurate (Heer & Robertson 2007); animation was faster and more enjoyable for
presentation but least accurate for analysis (Robertson et al. 2008); animated outcome draws help with
uncertainty (Hullman et al. 2015).

| Id | Role | Use when | Cost |
|---|---|---|---|
| `none` | — | the end state is the message | none |
| `progressive-reveal` | direct attention | layers or marks appear one step at a time (Gradual reveal) | low |
| `staged-transition` | keep context | a chart changes one property per stage (Heer & Robertson 2007) | medium |
| `morph` | encode change | marks keep identity while moving to a new arrangement (object constancy) | medium |
| `playhead` | encode time | a cursor sweeps time and fills or highlights marks | medium |
| `semantic-zoom` | keep context | zooming changes the level of detail, not just scale | high |
| `outcome-loop` | encode uncertainty | a loop of discrete draws (HOPs) | medium |
| `ambient` | support the visual metaphor | [secondary motion](ambient.md) on an active, held step; carries no data | must stay subtle (`perf.md`) |

- [A] Move one thing at a time. End each step on readable still. Respect `CracktroDeck.reducedMotion()`.
- Every chart: ≥1 purposeful inner reveal or transition ≥200 ms in full motion.
  Lock scales. Flag chart container and animated data marks for
  [liveness checker](story-rank.md#deck-liveness). `none` only for non-charts.
- `temporal`: follow observation → `playhead`; rearrange only → `staged-transition`;
  settled comparison → short mark reveal. Non-adjacent times → keep trace
  or shared-scale panels visible; don't rely on replay. See
  [temporal chart comparison and demo](temporal-charts/research.md).

## 5. Presentation devices

Devices guide the reading (`devices`); they never replace a technique.

| Id | What it does | Evidence |
|---|---|---|
| `annotation` | text placed at the data it explains | [E] text near the visual avoids search (Franconeri et al. 2021); titles were fixated in most viewings and were the most described element in recall (Borkin et al. 2016, correlational) |
| `highlight` | one accent, the rest grey | [H] grouping and highlighting narrow attention to one comparison (Franconeri et al. 2021); highlighting frames interpretation (Hullman & Diakopoulos 2011) |
| `direct-labels` | values and series named on the marks, no legend | [H] convert legends to direct labels (Franconeri et al. 2021); [E] data redundancy correlated with better recall descriptions (Borkin et al. 2016, correlational) |
| `reference-line` | a labelled baseline, target or limit | [H] `data-stories.md` §5 |
| `pictograms` | icons that stand for data units or the subject | [E] pictograms did not hinder recall (Borkin et al. 2016) and data-bearing pictographs had no user cost (Haroz et al. 2015); superfluous images distract |
| `perspective` | a ratio, rank or familiar comparison for a big number | [E] perspective phrases improved recall and estimation (Barrio et al. 2016) |
| `predict-reveal` | the audience guesses before the answer | [H] Make a guess (Bach et al.); desirable difficulty (Hullman et al. 2011) |
| `evidence-drill` | a Show evidence excerpt or click-to-open card | [A] `refresh/evidence.md` |

Semantic zoom, progressive disclosure and animated transitions are animation ids; juxtaposition is a
composition (§4).
