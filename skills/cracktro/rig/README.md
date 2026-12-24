---
keywords: Rig examples, slide orchestration, model routing, story pitches, caption repair, transcript review, readonly.mjs, tool isolation
---

# Optional Rig programs

These programs support the coordinator, not an automatic deck pipeline. When
Rig is ready, use each applicable stage through final handoff. Don't repeat
accepted work, skip approval or replace isolated producers, browser checks or Story Rank.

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

For Rig 0.1.12 with Copilot SDK 2.0.15, `--import ./readonly.mjs` overrides
session creation in this Node process only. It excludes built-in, MCP and
custom tools and denies permission requests. It sets low effort for the
`ready.ts` probe and high effort for the other bundled programs. Keep the
preload for both stdio and SDK endpoints. It does not sandbox TypeScript or
control other engines. Use only reviewed programs. If the guard cannot be
applied, stop Rig and use host delegation.

Before dispatch, adapt `route()` in the scratch copy to available
[role models and effort](../child-sessions-coordinate.md#model-and-reasoning).
The sample rotates the catalog's two planning IDs; use a third distinct supported
pitcher when available, otherwise record reduced diversity. Record substitutions.
Don't run a second pitch round just to change the routing log.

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
node --import ./readonly.mjs node_modules/rig/run.ts rig/pitches.ts --server < brief.json > pitches.json
```

Check audience journey, mechanics and surprise/tradeoff in that order. Replace
only `null` slots with independent pitches for the missing lenses using the same
brief. Keep model IDs, author names and routing logs out of the packet.

```sh
node --import ./readonly.mjs node_modules/rig/run.ts rig/synthesis.ts --server < pitches.json > proposal.json
```

Inspect `blocked` even on exit zero. On architect failure retry only synthesis
with the saved packet. Never run `story.ts` in addition to the separate stages.

### Production and review

Keep `RIG_WORK` through final handoff. In that directory, reuse the probe's
tool restrictions and transport for every command. Use separate files per
batch and revision; the commands below illustrate one batch.

After approval, put only ready slides needing copy in `draft-input.json`.
Before assigning producers, run:

```sh
node --import ./readonly.mjs node_modules/rig/run.ts rig/draft.ts --server < draft-input.json > drafts.json
```

Check IDs and evidence, then [dispatch one producer per slide](../child-sessions-coordinate.md#rig-production-handoff).
After integration, use the actual ordered transcript, **not** `drafts.json`:

```sh
node --import ./readonly.mjs node_modules/rig/run.ts rig/review.ts --server < transcript.json > review.json
```

If copy is rejected, map each finding to the actual field, original text and
constraints. Don't pass the issues array directly to `repair.ts`. Skip repair
when nothing was rejected.

```sh
printf '%s\n' '{"rejected":[{"id":"intro","field":"headline","text":"Queues grew from two to four","defect":"Too long","constraints":"Under 20 characters; preserve both counts."}]}' |
  node --import ./readonly.mjs node_modules/rig/run.ts rig/repair.ts --server
```

Draft and repair return ordered `{id,reply}` or `{id,blocked:true}` entries.
Reserve up to four free slots before a batch; reduce the batch size if other
work is running. Retry only blocked IDs. Check ID coverage and facts against
the original inputs. Keep results with the revision in private scratch.
