# Deck coordinator: text only

Start here after the host layout. Keep decisions, ids, check summaries and artifact paths,
not images, transcripts, source dumps or full logs. Never preload the children's guides.
Read only the relevant section at each gate; keep all required phases and checks.

1. **Scope.** Confirm layout, audience summary and Audience section, visibility, host policies,
   reviewed release, base and Git identity. Missing layout or audience: `setup.md`. Apply
   `content-rules.md` before public content and `SKILL.md` §Construction gates before completion.
   New deck: `default-deck.md` §Rules, §Construction gates and §Execution contract; hold phase 4.
   For a refresh follow `update.md` §§1–8 in order. For ranking use `story-rank.md` §Procedure;
   delegate browser steps to the Rank runner.
2. **Dispatch.** Use `child-sessions.md` §Coordinator rules, §Isolated child handoff and just
   the assigned role row and brief. Use §Small slide handoffs for producers and profiles;
   follow §Shared-checkout subagent fallback when needed.
   Give the producer `rank.mjs locate` coordinates and host decisions, not source. Never edit
   slides inline. Run one producer at a time, preserving frozen and structural slides.
3. **Review.** The runner saves captures to disk. Send paths accessible in the same worktree
   to the existing read-only rank reviewer (`cracktro-review` when registered), not a session
   per image. Across worktrees transfer files first. Reviewers inspect images and return text;
   do not reopen them. See `child-sessions.md` §Visual handoff. Keep editorial review separate.
4. **Integrate.** Confirm the SHA, owned files, checks and returned artifacts. Merge, regenerate
   and commit captions, then archive the finished child before starting the next. Refresh ranges
   and neighbours. For conflicts use `story-rank.md` §Parallel sessions. Re-extract with full
   motion and use a fresh reviewer on the merged revision. Only the coordinator stores ranks.
5. **Report.** Check every non-frozen slide including title and headers. Missing, stale or sub-80
   ranks do not pass. Keep story, evidence, voice, browser and host gates; report blocked checks,
   skips and zero evidence separately. Follow `SKILL.md` §Tests and pull requests and host
   publishing rules. Use `child-sessions.md` §Checkpoint and restart if needed.

## Compact output

Keep full results in private scratch. For each command return only status, counts, failing ids,
first actionable error and log path. Preserve exit codes; inspect only the failing range. Use
`signals --out`, `overflow.mjs --json` and `diagnose.mjs ... scan <id> --errors`. Save reviewers'
score arrays, then run from the host root with explicit paths (omit `--scores` if all cached):

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" --scores "$SCORES_FILE" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE"
```

Read only selected rows from the saved ranking. Never paste the table or capture data into chat.
