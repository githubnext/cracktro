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
4. **Integrate.** Confirm SHA, owned files, checks and artifacts. Merge, sync scripts if reordered
   (`scaffold.mjs --sync-scripts`), regenerate and commit captions, then archive the producer before
   starting the next. Refresh ranges and neighbours. Use `story-rank.md` §Parallel sessions for
   conflicts. After every merge and every fix that changes the integrated revision, dispatch the
   read-only post-merge verification handoff in `child-sessions.md` §Integrated revision verification
   with the full SHA, changed slide IDs and required host checks. The child owns extraction, captures,
   check execution and reviewer-input preparation; the coordinator owns merge and gate decisions.
   Use fresh evidence and a fresh independent reviewer for that SHA. Only the coordinator stores ranks.
5. **Report.** Apply the non-frozen slide, title and header gates to the Integrated verifier's results
   for the current SHA (`verify/ci.mjs --serve --tests` is a required host check, not a coordinator
   rerun). Missing, stale or sub-80 ranks fail. Keep story, evidence, voice, browser and host gates;
   report blocked checks, skips and zero evidence separately (`SKILL.md` §Tests and pull requests).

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
