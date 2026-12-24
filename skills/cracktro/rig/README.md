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
| `story.ts` | `audience`, `intent`, `evidence` strings; include source IDs and limits. | Three independent pitches, then one synthesis. Retain successful pitches if blocked. Stop for [storyboard approval](../creative-direction.md#map-the-whole-adventure). |
| `draft.ts` | Approved `direction` and `slides` array of `{id,job,evidence}`. | One copy suggestion per ID. Send only the accepted suggestion to its producer. |
| `repair.ts` | `rejected` array of `{id,field,text,defect,constraints}`. | Filter first. One headline, subhead or caption per ID per pass. Check the replacement against its constraints before accepting. |
| `review.ts` | `audience`, `evidence` and ordered `slides` of `{id,visible,captions}`; captions are strings in an array. | Advisory text issues only. For visual evidence use the [review handoff](../child-sessions-review.md#visual-handoff), not this program. |

## Run a selected example

Follow [Rig setup](../setup-install.md#rig-for-child-sessions). Copy the selected
`.ts` and `routes.mjs` into a private scratch `rig/` directory and copy
`../story/model-routing.mjs` to its sibling `story/`. Resolve `rig` from scratch
`node_modules/rig`. Keep deck data in private JSON, never executable source.
Use a read-only, tool-disabled host; prompt instructions alone don't enforce this.

Before dispatch, adapt `route()` in the scratch copy to available
[role models and effort](../child-sessions-coordinate.md#model-and-reasoning).
The sample rotates the catalog's two planning IDs; use a third distinct supported
pitcher when available, otherwise record reduced diversity. Set effort in a
supported host or engine and record substitutions; these examples set model IDs
only. Don't run a second pitch round just to change the routing log.

From scratch, with the local CLI and a provisioned Rig environment:

```sh
node node_modules/rig/eslint/lint.js rig/repair.ts rig/routes.mjs
node node_modules/rig/run.ts rig/repair.ts --typecheck
printf '%s\n' '{"rejected":[{"id":"intro","field":"headline","text":"Queues grew from two to four","defect":"Too long","constraints":"Under 20 characters; preserve both counts."}]}' |
  node node_modules/rig/run.ts rig/repair.ts --server
```

Draft and repair return ordered `{id,reply}` or `{id,blocked:true}` entries.
Reserve up to four free slots before a batch; reduce the batch size if other
work is running. Retry only blocked IDs. Check ID coverage and facts against
the original inputs. Keep results with the revision in private scratch.
