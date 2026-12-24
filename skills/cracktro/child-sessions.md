---
keywords: child sessions, coordination, context budget, context explosion, compaction, delegation, parallel work
---

# Child sessions: keep the coordinator's context small

Creation (`default-deck.md`), remakes (`story-rank.md`), changes/migrations (`update.md`):
one **coordinator** plans, gates, merges. Default to **one child session per bounded task**,
even when tasks must run in sequence. [Dispatch before reading](child-sessions-coordinate.md#dispatch-before-reading),
not after gathering the full context. Role-only preloads; short replies.

| When you need to… | Load |
|---|---|
| schedule dependent slide tasks and handle partial batches | [Rig batch planning](child-sessions-coordinate.md#rig-batch-planning) |
| plan image use across a band and brief its producers | [Image direction](images.md#plan-the-route), [asset handoff](child-sessions-handoff.md#image-handoff) |
| research a paper, run blind browser sessions, or compare revisions | [Paper2Cracktro](paper/SKILL.md), [playtest](playtest/SKILL.md), [optimize](optimize/SKILL.md) respectively |
| create, wait for, batch, merge or archive children; preview ports (§Coordinator rules, §Preview ports) | [child-sessions-coordinate.md](child-sessions-coordinate.md) |
| deliver inputs and the skill to isolated children, run without isolation, or pass slide ranges (§Isolated child handoff, §Shared-checkout subagent fallback, §Small slide handoffs) | [child-sessions-handoff.md](child-sessions-handoff.md) |
| pick a role's model, effort and preloads, write a kickoff brief or see the pipeline (§Roles and preloads, §Brief template, §Pipeline) | [child-sessions-roles.md](child-sessions-roles.md) |
| hand screenshots to reviewers or verify an integrated revision (§Visual handoff, §Integrated revision verification) | [child-sessions-review.md](child-sessions-review.md) |
| checkpoint or restart interrupted deck work (§Checkpoint and restart) | [child-sessions-restart.md](child-sessions-restart.md) |

Resolve `child-sessions.md` §Section via table.

- Map each role's [model and reasoning hint](child-sessions-coordinate.md#model-and-reasoning) before dispatch.
- ≤4 parallel producers; distinct preview ports (`--port 0`).
- Inline complete briefs; no coordinator-worktree reads.
- Coordinator alone merges serially in planned order, writes captions and stores ranks.
