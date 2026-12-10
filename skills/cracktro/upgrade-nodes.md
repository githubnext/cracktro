# Cracktro API upgrade notes

Use these notes with the [deck update playbook](update.md). Apply entries for
releases after your current pin through your target release, oldest first.
These notes track breaking changes documented here; also review the release
notes for the full upgrade range.

## Recording a breaking change

Add an entry under the release that introduces the break. Use `Unreleased` if
no release tag has been assigned yet. Cover documented runtime and build APIs,
CLI flags and commands, configuration and data formats, and other public
contracts that existing decks or integrations depend on.

Each entry should tell an upgrading agent:

- **What broke and who is affected:** name the old API or behavior and where to
  find usages in a consuming repository.
- **How to migrate:** give the replacement and exact edits or commands. Include
  a short before/after example where it clarifies the change. Distinguish what
  scaffolding regenerates from what must be edited by hand.
- **How to verify:** give a targeted check and its expected result.
