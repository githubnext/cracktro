# Runtime bugs and end-of-run reflection

Load when you suspect a defect in the reusable Cracktro runtime/engine (not ordinary deck
edits or feature work), or when a deck session has ended and needs a reflection.

## Bug record

- Keep one sanitized bug record per run. With coordinated child chats, one read-only scribe
  may maintain it; without messaging, keep it in the parent and say so at handoff.
- Record status (suspected/confirmed/disproved), a synthetic repro, observation vs
  hypothesis, the local fix and its verification. Never relay consumer content or raw logs.

## Provenance

- Before changing the runtime, record installed upstream provenance from the active skill
  metadata (`metadata.github-repo`, `metadata.github-ref`, `metadata.github-tree-sha`; see
  [Version and source](SKILL.md#version-and-source)) or the matching installed-skill entry.
- A tree SHA is not a commit SHA. Absent or non-upstream provenance is **unknown**, never the
  consumer's HEAD or the latest upstream release.
- Compare vendored and canonical engine files where possible and record divergence.

## Handoff issue suggestion

- If no runtime bug was actually fixed, do not suggest an issue.
- Otherwise review the diff, verification and the scribe's final draft, then suggest a
  copy-ready issue-as-intent for [githubnext/cracktro](https://github.com/githubnext/cracktro/issues):
  problem, desired outcome, minimal synthetic repro, expected/actual behavior, public upstream
  area, provenance or unknown, implementation-independent acceptance criteria with regression
  coverage, verification and uncertainty.
- A local fix is evidence, not a prescribed implementation or proof of an upstream repro.
- Remove all consumer/user content, identifiers, paths, URLs, screenshots and code. Never
  invent missing evidence; never create the issue without an explicit request.

## Session reflection

To review a completed deck session and its child sessions, start a **fresh** session and
follow [reflection/SKILL.md](reflection/SKILL.md). It reviews the skill and tooling, not the
deck's story or design. Inspect generated helpers, including successful ones, group them by
task across sessions and check for gaps in current Cracktro tools. File at most one anonymized
issue. Never run the reflection inside the session being reviewed.
