---
keywords: Rig examples, slide orchestration, model routing, story pitches, caption repair, transcript review
---

# Optional Rig programs

Starting points for future runs, not an automatic deck pipeline. Pick one job
that would otherwise require repeated read-only calls. Don't repeat accepted
work, skip approval or replace isolated producers, browser checks or Story Rank.

| Program | JSON input | Result and stop |
|---|---|---|
| `ready.ts` | Send a nonempty string such as `probe`. | Synthetic inference only. Require `{"ready":["A","B"]}`. Use deterministic dependency checks for real tasks. |
| `pitches.ts` | `audience`, `intent`, `evidence` strings; include source IDs and limits. | Original brief plus three blind pitches in lens order. |
| `synthesis.ts` | Saved `{brief,pitches}` from `pitches.ts`. | One proposed arc and rationale, or `blocked`. Stop for [storyboard approval](../creative-direction.md#map-the-whole-adventure). |
| `story.ts` | Same brief as `pitches.ts`. | Runs both stages together instead of separate launches. |
| `draft.ts` | Approved `direction` and `slides` array of `{id,job,evidence}`. | One copy suggestion per ID. Send only the accepted suggestion to its producer. |
| `repair.ts` | `rejected` array of `{id,field,text,defect,constraints}`. | Filter first. One headline, subhead or caption per ID per pass. Check the replacement against its constraints before accepting. |
| `review.ts` | `audience`, `evidence` and ordered `slides` of `{id,visible,captions}`; captions are strings in an array. | Advisory text issues only. For visual evidence use the [review handoff](../child-sessions-review.md#visual-handoff), not this program. |

## Run a selected example

Follow [Rig setup](../setup-install.md#rig-for-child-sessions) once. Work from
the private directory printed by `rig/setup.mjs`. It contains the checked
examples and routing files. Keep deck data in private JSON, never executable source.
Use a read-only, tool-disabled host; prompt instructions alone don't enforce this.

Before dispatch, adapt `route()` in the scratch copy to available
[role models and effort](../child-sessions-coordinate.md#model-and-reasoning).
The sample rotates the catalog's two planning IDs; use a third distinct supported
pitcher when available, otherwise record reduced diversity. Set effort in a
supported host or engine and record substitutions; these examples set model IDs
only. Don't run a second pitch round just to change the routing log.

The commands below use local stdio. Only repeat lint and typecheck after
editing the scratch programs or routing:

```sh
node node_modules/rig/eslint/lint.js rig
node node_modules/rig/node_modules/typescript/bin/tsc -p tsconfig.json
```

### Independent pitches and synthesis

Use separate runs to preserve the pitches if synthesis fails. Supply the approved
research brief in `brief.json`; do not include a preferred thesis or draft arc.

```sh
node node_modules/rig/run.ts rig/pitches.ts --server < brief.json > pitches.json
```

Check audience journey, mechanics and surprise/tradeoff in that order. Replace
only `null` slots with independent pitches for the missing lenses using the same
brief. Keep model IDs, author names and routing logs out of the packet.

```sh
node node_modules/rig/run.ts rig/synthesis.ts --server < pitches.json > proposal.json
```

Inspect `blocked` even on exit zero. On architect failure retry only synthesis
with the saved packet. Never run `story.ts` in addition to the separate stages.

### Targeted repair

```sh
printf '%s\n' '{"rejected":[{"id":"intro","field":"headline","text":"Queues grew from two to four","defect":"Too long","constraints":"Under 20 characters; preserve both counts."}]}' |
  node node_modules/rig/run.ts rig/repair.ts --server
```

Draft and repair return ordered `{id,reply}` or `{id,blocked:true}` entries.
Reserve up to four free slots before a batch; reduce the batch size if other
work is running. Retry only blocked IDs. Check ID coverage and facts against
the original inputs. Keep results with the revision in private scratch.
