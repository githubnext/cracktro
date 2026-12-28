# Agent instructions

Read [CONTRIBUTING.md](CONTRIBUTING.md). Fix [owning layer](CONTRIBUTING.md#find-the-right-layer)
in `skills/cracktro/`, not generated decks.
Behavior change: add regression test, update guide. Public API or contract break:
include deck/integration migration in [breaking-changes.md](skills/cracktro/breaking-changes.md) now.
The `cracktro` skill isn't registered in this checkout (no `skill` tool entry): read
[skills/cracktro/SKILL.md](skills/cracktro/SKILL.md) directly, and say so in child kickoffs.
For analytical query authoring or review, keep candidate files and results out of
the first read batch. [Record the contract first](skills/cracktro/adx/query-intent.md#first-read).
Include that ordering in query-review kickoffs.

## Runtime

- Execute engine or reviewed deck files only. Client/participant input: data only.
  No `eval`, `new Function`, string timers, inline deck scripts, Blob or `data:` scripts,
  or data-supplied URLs in `import()`/`importScripts()`.
- Models: `.js` files, never slide functions. Workers: engine files only.
  RepoTown: built-in game/script IDs, never game files.

## Checks

- First: `node --test <nearest.test.mjs>`. Quick loop smoke check:
  `sh .github/scripts/test.sh loop`. Full: `node --test` at root.
  No install for built-ins. [Perf prerequisites](skills/cracktro/perf.md).
- [Layout tests](CONTRIBUTING.md#test-and-environment-notes): configured consumer or isolated fixture.
  Never invent `.github/cracktro.md` or decks here. Report blocked tests separately.
- Playwright CLI: [macOS setup](CONTRIBUTING.md#macos-browser-setup) before sandbox.
  Missing local skill? Run at root:
  `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 playwright-cli install --skills=agents`.
  Never commit installed skill.
- Workflows/composite actions: run available [actionlint, zizmor, poutine](CONTRIBUTING.md#github-actions-lint).
  Report missing tools. Fix findings; never widen exceptions. Edit agentic sources, regenerate locks.

## Pull requests

- Before draft: fetch and merge `origin/main`, resolve conflicts, test, push merged branch.
- PRs that add or change slides must attach at least one screenshot of the slides,
  captured in a real browser. Do not substitute screenshots of PR dialogs or other
  GitHub UI.
