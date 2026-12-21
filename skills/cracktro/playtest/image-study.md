# Does the picture help?

Run the [Night shift server](../images/examples/README.md) and use
`/playtest/study.html?v=<code>`. This is one matched scene, not evidence
about an entire deck. The question, prose, numbers, typography and reserved
art frame stay fixed. A–D show both results; E requires a decision to
reveal the alternative. E versus C tests the whole interaction, including
discovery and sequential presentation, not worker code in isolation.

| Code | Treatment |
|---|---|
| `a` | No image |
| `b` | Independently generated stock-style parcel against blue, a study-only control |
| `c` | Directed paper parcel from the example |
| `d` | Existing illustration, not a documentary photo: [Twemoji Package](https://github.com/twitter/twemoji/blob/bad3bceeafc901ace42a3dfe0421db6388daafb9/assets/72x72/1f4e6.png) by Twitter and other contributors, unchanged, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Record the small original resolution as a confound. |
| `e` | Same directed image as C, plus an executable simulation |

Never pass off a crop of C as B. Here B and C differ in background and
subject treatment, so compare the whole illustration, not a single prompt
term. For a replication, register a separate, reviewed `generic-parcel` in
`playtest/images.json` with slide `parcel-detail` and rebuild `controls.js`
via `renderImages(checkImages(dir)).replace("CracktroImages", "CracktroControls")`
from [build/images.js](../build/images.js). Verify rights and safety before
exposure. Don't use unsafe negatives as stimuli. The planner omits missing
controls; report omissions, never fill cells or claim a five-arm comparison.

## Before exposure

Follow [playtest safeguards](SKILL.md), including opt-in for human research.
Freeze revision, captures, browser, viewport, motion, language, time limit,
audience, instructions, independent answer key, transfer margin, uncertainty
method, stopping rule and number of blocks under a single `pin`. Verify
the live result in both directions, all badges and the absence of broken
loads. Failed safety, fidelity or accessibility checks stop exposure.

```sh
# From the repository root. Store outputs privately outside served paths.
node skills/cracktro/playtest/image-study.mjs 4
node skills/cracktro/optimize/image-study.mjs "$PRIVATE/results.json"
```

The first command creates a randomized schedule with four complete blocks.
Save it once, before any visits. Use one profile or matched cohort per block,
**one fresh reader per slot**, no crossover. Keep assignment and mapping
private. Send each reader only the neutral link and the same task: “Find
the main point. Say when you know it. Explore the available evidence.”
Do not reveal the comparison, author, expected result or other versions.
Keep graders blind to assignment until scores are locked. Source badges
and the interactive control are visible by design; this is not double-blind.

## Record and compare

Extend the schedule JSON with `channel` (`proxy` or `human`), `pin`,
`margin` (minimum absolute transfer gain, 0–1), `minCell` (at least 1 for
diagnostics, at least 5 for humans), `consent:true` for humans and a map
`verified` of code to audit pass boolean. Record per-arm `production` entries
`{generationUSD,generationSeconds}` from actual generation logs including
retries, not reader time. Charge the same asset to C and E as standalone
alternatives; don't double count shared production spend. Use null for
unknowns. Never infer fees from file size or elapsed session time.

Add an `outcome` per slot or leave it null for a missed visit. Repeat `pin`
and `channel` on each outcome. Use only approved, anonymized scores:

- `messageSeconds`: elapsed seconds from first settled render to first
  correct unprompted main point (approved bin midpoint for humans). Missing
  if not identified; separately note timeouts and assistance.
- `comprehension`, `unaidedRecall`, `transfer`: fractions earned under the
  locked rubric. Close the page first; elicit free recall before asking for
  explanations, then use an unseen application. Keep keys and raw answers
  private. Do not grade interaction counts as learning.
- `originality`, `professionalism`, `genericAI`, `corporateSuitability`,
  `continuity`: integer ratings from 1 (absent) to 5 (strong). Ask after
  the knowledge tasks. Rate continuity from setup to result only. Strong
  generic AI appearance is worse. Proxy judgments are not audience ratings.

The second command reports means and denominators separately, suppressed
cells as null and raw differences (first arm minus reference). `blocked`
means missing/failed verification; `incomplete` includes missing scores.
`confirm` is a candidate for fresh confirmation only: improved transfer
at the declared margin and no measured regression. Costs and latency
remain separate budget checks. Use the [optimization protocol](../optimize/SKILL.md)
for uncertainty, multiplicity and independent confirmation. Never pool
proxies with humans or infer effectiveness from a replay. No study data
is collected by the page.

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
