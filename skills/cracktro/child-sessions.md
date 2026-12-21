# Child sessions: keep the coordinator's context small

Load when creating a deck (`default-deck.md`), remaking slides (`story-rank.md`) or updating a deck with
any slide change or release migration (`update.md`). One **coordinator** plans, gates and merges; every research, story,
production and review task runs in its own **child session** that preloads only its role's files and replies
with a short summary. Load only the part you need:

| When you need to… | Load |
|---|---|
| plan image use across a band and brief its producers | [Image direction](images.md#plan-the-route), [asset handoff](child-sessions-handoff.md#image-handoff) |
| research a paper, run blind browser sessions, or compare revisions | [Paper2Cracktro](paper/SKILL.md), [playtest](playtest/SKILL.md), [optimize](optimize/SKILL.md) respectively |
| create, wait for, batch, merge or archive children; preview ports (§Coordinator rules, §Preview ports) | [child-sessions-coordinate.md](child-sessions-coordinate.md) |
| deliver inputs and the skill to isolated children, run without isolation, or pass slide ranges (§Isolated child handoff, §Shared-checkout subagent fallback, §Small slide handoffs) | [child-sessions-handoff.md](child-sessions-handoff.md) |
| pick a role's model, effort and preloads, write a kickoff brief or see the pipeline (§Roles and preloads, §Brief template, §Pipeline) | [child-sessions-roles.md](child-sessions-roles.md) |
| hand screenshots to reviewers or verify an integrated revision (§Visual handoff, §Integrated revision verification) | [child-sessions-review.md](child-sessions-review.md) |
| checkpoint or restart interrupted deck work (§Checkpoint and restart) | [child-sessions-restart.md](child-sessions-restart.md) |

A `child-sessions.md` §Section reference resolves to the file listed for that section above.

Shared rules:

- Map each role's [model and reasoning hint](child-sessions-coordinate.md#model-and-reasoning) before dispatch.
- Run up to four independent slide producers in parallel, each on a distinct preview port (`--port 0`).
- Children never read the coordinator's worktree; inline the complete brief in every kickoff.
- Only the coordinator merges (one at a time, planned order), writes captions and stores ranks.
