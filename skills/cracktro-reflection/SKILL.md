---
name: cracktro-reflection
description: Reflect on a Cracktro session and all its child sessions and subagents to find what in the Cracktro skill led the agent astray (bugs, wrong or inconsistent instructions, missing guidance or tooling); verify each finding on current main, anonymize, and file one agent-actionable issue in githubnext/cracktro.
license: MIT
---

# Cracktro reflection

A playbook for learning from one Cracktro session and feeding the lessons back into
`githubnext/cracktro`. The output is a single anonymized issue. A coding agent should be able to
implement each finding in that issue without access to the session.

Run it after a deck build, update or debugging session, whether or not it succeeded. Run it in a fresh
session or child chat, not inside the session under review: the reviewed transcript is large, and
reflection needs its own context.

The finding is about Cracktro, not the deck. Leave the deck's content, story and taste to the deck
session. Report only what the skill, its tools or its docs could change so the next agent does better.

## 1. Scope the sessions

- Target: the session the user names, or the root coordinator of the current session tree. If the
  named session was created by another, reflect on that creator's whole tree.
- Resolve it with `list_sessions_and_chats` / `get_session`. Children include archived ones and chats;
  a coordinator's `create_session` results name them, and subagents (`task`) live in the parent's log.
- Skip a child that is itself a reflection or session-analysis chat; it reports on the session and is
  not evidence of it.
- If the session is still running, record a cut-off timestamp, put "in progress at <time>" in the issue
  header and keep unfinished leads out of the findings. List them in your reply instead.

## 2. Build the digest

The local session state (`~/.copilot/session-state/<id>/`, or `$COPILOT_HOME/session-state`) holds
`events.jsonl` and `checkpoints/`. A coordinator log is often tens of megabytes, so never read it
directly. Condense the whole tree first:

```sh
mkdir -p "$TMPDIR/cracktro-reflection"
node <skill-dir>/digest.mjs <session-id> > "$TMPDIR/cracktro-reflection/digest.md"
```

`<skill-dir>` is this skill's installed directory (for example `.agents/skills/cracktro-reflection`,
or `skills/cracktro-reflection` in a Cracktro checkout). The digest follows `create_session` children
recursively and lists the following for each session:

- Cracktro issues the session already filed.
- User messages, including child replies and kickoffs.
- Failed tools and non-zero shell exits.
- Warnings and errors printed by Cracktro scripts, counted (`×N`) with paths stripped.
- Skill files read, subagent prompts, checkpoints and final summaries.

Add `--json` for structure. Keep the unredacted digest in `$TMPDIR` and never commit or paste it.

Then read, in this order and only as needed:

1. `checkpoints/*.md` of the root session first. These short phase summaries give the fastest map of
   what went wrong.
2. The digest sections that carry the signals below.
3. Targeted slices of `events.jsonl` with `jq`, keyed by `toolCallId` or timestamp, when a finding
   needs the exact command, output or file that the digest clipped.

If a session isn't in the local state (it ran in the cloud or on another machine), use
`session_store_sql` (`turns`, `tool_executions`, `checkpoints`) or `get_copilot_session_events`
instead, and record in the issue which sessions you could not read.

## 3. Find what led the agent astray

Look for these signals. Each one is a lead, not yet a finding:

| Signal in the digest | Usually means |
|---|---|
| The user corrects a result ("this slide looks empty", "wrong colors") | A defect escaped every documented check: a bug plus a missing check |
| A child says it is blocked, or asks for something the brief assumed | The orchestration instructions don't fit the host |
| The coordinator adds rules to kickoffs or briefs that the skill does not state (font floors, safe zones, field formats) | Missing or buried guidance; the rule belongs in the skill |
| The agent writes its own helper (splicer, mock DOM, audit snippet, `sed` normalization) | Missing tooling or a missing documented path |
| The same check error repeats across several producers | An unclear schema or example; the docs don't show the expected shape |
| A script prints a stack trace, mistakes `--help` for a path, or exits non-zero on valid input | A CLI bug |
| A warning tells the agent to do X and another tool rejects X | An inconsistency between tools or docs |
| The agent followed the docs exactly and the result was wrong | A wrong instruction |
| A needed rule exists but the agent never loaded that file | A routing gap in `SKILL.md` or the role preloads |
| Many compactions, very long phases, or unexplained retries | Context pressure or an expensive step the skill should split or script |
| The final summary admits something unverified | A verification path that doesn't work on this host |

Count distinct error texts and how many agents hit each one; that count ranks findings in step 7.

Exclude:

- Host limits that Cracktro cannot change. Exception: Cracktro should document a fallback for that
  host, for example a sandbox that blocks headless Chrome.
- Model slips where the instruction was clear, correct and loaded. Report one only when several agents
  misread the same instruction; then its wording is the defect.
- Problems in the consuming repository, and story or design taste.

## 4. Classify and verify on current main

For each lead, write one sentence on the evidence and one on how it misled the agent. Then classify it:

- **Bug**: code that crashes or produces wrong output.
- **Wrong instruction**: following the docs produces a wrong result.
- **Inconsistency**: two docs or tools disagree.
- **Missing guidance**: the agent had to invent a rule.
- **Missing tooling**: the agent had to write a helper.
- **Friction**: work succeeds but wastes time or context.

Give each a severity:

- **Shipped wrong**: a defect reached the user.
- **Blocked**: work stopped or fell back.
- **Silent pass**: a check exits 0 while checking nothing or the wrong thing. Rank this just below
  Shipped wrong.
- **Wasted**: retries, or a phase redone.
- **Minor**

Verify every finding against the latest `main`, not the version the session used:

```sh
gh repo clone githubnext/cracktro "$TMPDIR/cracktro-reflection/main" -- --depth 1 </dev/null
git -C "$TMPDIR/cracktro-reflection/main" rev-parse HEAD
cd "$(cd "$TMPDIR/cracktro-reflection/main" && pwd -P)"
```

Work from the real path (`pwd -P`): on macOS `$TMPDIR` is a symlink, and a CLI that compares
`process.argv[1]` with its own URL may print nothing and exit 0 there. Treat empty output from a
command that should report something as a failed reproduction, not a pass.

- Reproduce code findings in that checkout where you can, for example with `--help`, a minimal input
  or `node --test` on the nearest test. Otherwise cite the exact `path:line` that shows the defect.
- Re-run the deck's documented final checks with main's scripts against the consuming checkout
  (read-only, writing scratch output to `$TMPDIR`). A check that passes on the shipped deck while the
  deck is visibly wrong is a finding.
- For doc findings, quote the misleading sentence with its `path:line`, or show that a search finds no
  rule (`rg -n` in `skills/cracktro`).
- If it is already fixed on main, drop it; list it at most under "Already fixed" with the fixing commit.
- Record the Cracktro release the session used (the digest's "Cracktro versions seen", or `release`
  in the consuming repository's `.github/cracktro.md`), and the `main` SHA you verified against.

## 5. Deduplicate

Start with the digest's "Cracktro issues this session filed". An earlier report from the same session
usually covers most leads, so read it first and report only what it misses.

Then search open and recently closed issues:

```sh
gh issue list -R githubnext/cracktro --state all --limit 50 --search "<key terms>" </dev/null
```

Search with two or three distinctive terms per finding: the error text, the script name, the doc
file. Earlier field reports often bundle many findings, so read the bodies of likely matches.

- **Same defect in an open issue:** skip the finding. If this session adds new evidence, such as a
  new host or a reproduction, put it in a short comment on that issue at filing time.
- **Closed as fixed but reproduced on main:** file it as a regression and link the old issue.
- **Every finding already covered:** don't file a new issue. Comment on the closest open issue only
  if you have new evidence. Otherwise, report "nothing new" to the user.

## 6. Anonymize

The issue is public. Before drafting, apply these rules to every word:

- Use no consuming-repository owner, name, URL, branch, product or app name, slide id or title,
  people, emails, machine paths, session or commit ids from that repository, or quoted repository
  content or metrics.
- Use placeholders such as `<repo>`, `<slide>`, `<checkout>`, `$TMPDIR` and `<person>`. Describe the
  content generically, for example "a 15-slide deck for a small hardware repo" or "a producer's
  bar-chart slide".
- Keep Cracktro's own names: its files, scripts, functions, error messages and versions. Rewrite any
  error text that embeds a path or slide id.
- Keep counts and timings that matter, such as "12 of 13 producers hit this" or "~40 minutes lost".

Then run the leak check and fix the draft until it exits 0:

```sh
node <skill-dir>/digest.mjs --leaks "$TMPDIR/cracktro-reflection/issue.md" <session-id>
```

The check knows the repository, branch, checkout, people, emails, slide ids, session ids and machine
paths it found in the logs. It cannot know product names or story content, so reread the draft for
those yourself. `--allow <term>` accepts a generic word flagged by mistake, such as a slide id that
is an ordinary English word in an unrelated context.

## 7. Write the issue

One issue, at most ten findings, ordered by severity and then by how many agents each one hit.
Merge findings that share a root cause. Each finding must be small enough for one focused pull
request: the Cracktro factory implements a labeled issue as a draft PR in about 30 minutes, with a
regression test.

Write the issue to `$TMPDIR/cracktro-reflection/issue.md`:

````markdown
Reflection on one <kind of task, e.g. "autopilot default-deck build"> with Cracktro **vX.Y.Z**:
<n> sessions, <n> subagents, <duration>, <host, e.g. "Copilot app on macOS, sandboxed children">.
Findings verified against `main` at `<sha>`. Already reported: #N, #M (not repeated here).

## Summary

| # | Finding | Category | Severity | Where |
|---|---|---|---|---|
| 1 | <one line> | Bug | Shipped wrong | `skills/cracktro/engine/runtime.js` |

## 1. <Imperative title, e.g. "Reject slide CSS that collapses section geometry">

**What happened:** <anonymized evidence: what the agent did, what Cracktro said or did, the effect>
**Why it misled the agent:** <the gap, wrong instruction or inconsistency, with the quoted doc text>
**Where:** `skills/cracktro/<path>:<line>` (<the function or sentence>)
**Fix:** <the smallest change in the owning layer, and the docs to update>
**Done when:**
- [ ] <a regression test that fails today, for example "node --test skills/cracktro/build/cli.test.mjs covers …">
- [ ] <doc updated: file and section>

---
_Generated with the `cracktro-reflection` skill from session logs. Anonymized; no repository content,
people, paths or credentials are included._
````

Title it `Reflection (vX.Y.Z <task>): <the top one or two findings in plain words>`.

## 8. File it

- Interactive: show the user the summary table and the leak-check result, then ask before filing.
  Autopilot: file without asking.
- Create it with `gh issue create -R githubnext/cracktro --title "<title>" --body-file
  "$TMPDIR/cracktro-reflection/issue.md" </dev/null`. Add `bug` only when a finding is a bug, and add
  no other labels. Never add `cracktro:implement`: only a maintainer may authorize factory work.
- Post the planned dedupe comments (section 5) and link them from the new issue.
- Reply with the issue URL and one line per finding. Delete `$TMPDIR/cracktro-reflection` when you
  are done, unless the user asked to keep it.

## Self-check before filing

- [ ] Every finding names a Cracktro file and a test or doc change that proves it fixed.
- [ ] Every finding still reproduces on, or is cited against, current `main`.
- [ ] No finding duplicates an open issue; the issue names the related issues it skipped.
- [ ] The leak check exits 0, and a manual reread found no product, story or people details.
- [ ] Host-only limits and model slips are excluded, or reframed as a missing documented fallback.
