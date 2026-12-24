---
keywords: runtime bugs, bug report, provenance, issue handoff, reflection
---

# Runtime bugs and end-of-run reflection

Engine defects or post-session reflection only.

## Bug record

- One sanitized record per run. Optional read-only child scribe. No messaging?
  Keep in parent; disclose at handoff.
- Status (suspected/confirmed/disproved), synthetic repro, observations vs hypotheses,
  local fix, verification. Never relay consumer content or raw logs.

## Provenance

- Before edits: record [installed provenance](SKILL.md#version-and-source) from active skill
  or matching install entry: `metadata.github-repo`, `metadata.github-ref`, `metadata.github-tree-sha`.
- Tree SHA ≠ commit SHA. Missing/non-upstream: **unknown**, never host HEAD or latest release.
- Compare vendored vs canonical engine where possible. Record differences.

## Handoff issue suggestion

- No runtime fix? No issue suggestion. Otherwise review diff, verification and scribe draft.
- Draft [upstream issue](https://github.com/githubnext/cracktro/issues): problem, goal,
  minimal synthetic repro, expected/actual, public area, provenance or unknown,
  implementation-neutral acceptance criteria, regression coverage, verification, uncertainty.
- Local fix: evidence only, not upstream repro or prescription. Strip consumer/user content,
  identifiers, paths, URLs, screenshots and code. Never invent evidence. File only on explicit request.

## Session reflection

**Fresh session only**: follow [reflection/SKILL.md](reflection/SKILL.md).
Review parent and children for tooling gaps, not story/design. Group generated helpers
by task, successes included. [Mine Rig programs](reflection/SKILL.md#mine-rig-programs-for-shorter-instructions)
for avoidable calls, oversized inputs and routing mistakes. At most one anonymized issue.
