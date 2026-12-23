---
keywords: image study, Night shift, exposure, picture comparison, playtest
---

# Does the picture help?

Run [Night shift server](../images/examples/README.md) → `/playtest/study.html?v=<code>`.
One scene only. Fix question, prose, numbers, typography, art frame.
A–D → both results. E → decide before alternative reveal.
E vs C includes discovery/sequencing, not just worker code.

| Code | Treatment |
|---|---|
| `a` | No image |
| `b` | Independently generated stock-style parcel against blue, a study-only control |
| `c` | Directed paper parcel from the example |
| `d` | Existing illustration, not a documentary photo: [Twemoji Package](https://github.com/twitter/twemoji/blob/bad3bceeafc901ace42a3dfe0421db6388daafb9/assets/72x72/1f4e6.png) by Twitter and other contributors, unchanged, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Record the small original resolution as a confound. |
| `e` | Same directed image as C, plus an executable simulation |

Never substitute cropped C for B. Compare whole illustrations (background
and subject differ). Replication → register separate reviewed `generic-parcel` in
`playtest/images.json` with slide `parcel-detail` and rebuild `controls.js`
via `renderImages(checkImages(dir)).replace("CracktroImages", "CracktroControls")`
from [build/images.js](../build/images.js). Verify rights/safety before exposure.
No unsafe negatives. Missing controls → report omissions; never fill cells
or claim five arms.

## Before exposure

Follow [playtest safeguards](SKILL.md). Humans → opt-in. One `pin`: freeze
revision, captures, browser, viewport, motion, language, time limit, audience,
instructions, independent key, transfer margin, uncertainty method, stopping
rule, block count. Verify both live directions, badges, loads.
Safety/fidelity/accessibility failure → stop exposure.

```sh
# From the repository root. Store outputs privately outside served paths.
node skills/cracktro/playtest/image-study.mjs 4
node skills/cracktro/optimize/image-study.mjs "$PRIVATE/results.json"
```

Before visits → save first command's four randomized complete blocks once.
One profile/matched cohort per block, **fresh reader per slot**, no crossover.
Keep assignment/mapping private. Send only neutral link and: “Find
the main point. Say when you know it. Explore the available evidence.”
Hide comparison, author, expected result, other versions.
Blind graders until score lock. Visible badges/control → not double-blind.

## Record and compare

Schedule JSON: `channel` (`proxy`/`human`), `pin`, `margin` (minimum absolute
transfer gain, 0–1), `minCell` (diagnostics ≥1, humans ≥5), human `consent:true`,
`verified` (code → audit pass boolean). Per-arm `production`:
`{generationUSD,generationSeconds}` from generation logs including retries.
Charge C/E separately as alternatives; count shared spend once overall.
Unknown → null. Never infer fees from size/session time or count reader time.

Per slot → `outcome` with `pin`, `channel`; missed visit → null.
Approved anonymized scores only:

- `messageSeconds`: first settled render → first correct unprompted main point
  (human: approved bin midpoint). Unidentified → missing. Log timeouts/help separately.
- `comprehension`, `unaidedRecall`, `transfer`: locked rubric fractions.
  Close page → free recall → explanation → unseen application. Keep keys/raw
  answers private. Interaction counts ≠ learning.
- `originality`, `professionalism`, `genericAI`, `corporateSuitability`,
  `continuity`: after knowledge tasks, rate integers 1 (absent) to 5 (strong).
  Continuity: setup → result only. Higher `genericAI` worse. Proxy ≠ audience.

Second command → separate means/denominators, suppressed cells null, raw
differences (first arm minus reference). `blocked` → missing/failed verification;
`incomplete` includes missing scores. `confirm` → candidate only: transfer gain
meets margin, no measured regression. Check cost/latency separately. Follow
[optimization protocol](../optimize/SKILL.md) for uncertainty, multiplicity,
independent confirmation. Never pool proxies/humans or infer efficacy from
replay. Page collects no study data.

## Exploratory proxy run: Night shift

One randomized block (E, A, D, C, B), Chrome at 1280 × 720 with reduced
motion. Five fresh agent sessions each saw only their assigned screenshot
or, for E, the before/after pair from the worker. No treatment names or
other variants were supplied. Readers identified the point, described
the visual and numbers without reopening, then applied it to a cafe
with four baristas and one slow cashier. This was a prompt-based check,
not delayed unaided human recall or a test of control discoverability.

| Arm | Originality | Professionalism | Generic AI | Corporate fit | Continuity |
|---|---:|---:|---:|---:|---:|
| A | 3 | 5 | 2 | 5 | 4 |
| B | 3 | 4 | 3 | 4 | 4 |
| C | 4 | 4 | 2 | 4 | 5 |
| D | 3 | 4 | 2 | 5 | 4 |
| E | 3 | 4 | 2 | 4 | 5 |

All five identified the bottleneck, recalled both queue counts and two
shipments, described their visual and recommended improving checkout.
No learning advantage was observed. Time to message, provider cost and
latency were unavailable; leave them null. With one proxy per arm and
ceiling effects, no contrast warrants promotion. Before a human study,
use a harder transfer problem and delayed recall.
