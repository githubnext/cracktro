# Agent instructions

For this repository, Cracktro itself means the skill implementation in
`skills/cracktro/`, not a generated talk deck in a consuming repository.

- Read [CONTRIBUTING.md](CONTRIBUTING.md) for the source map, test commands,
  debugging loop, and layout-dependent test caveats.
- Before opening a draft pull request, always fetch and merge the latest
  `origin/main` into the working branch. Resolve all conflicts, run the
  relevant tests, and push the merged branch before creating the draft.
- Always attach at least one screenshot to every pull request. Capture the
  relevant result, using a real browser for UI changes.
- Find the smallest relevant `*.test.mjs` and run it with `node --test`; use
  `node --test` from the repository root for the broader suite.
- When adding or changing GitHub Actions workflows or composite actions, run
  the available [actionlint, zizmor, and poutine checks](CONTRIBUTING.md#github-actions-lint).
  Fix findings and report any unavailable tools. Edit agentic workflow sources
  and regenerate their locks; do not broaden exceptions to make a check pass.
- Do not install dependencies just to run the built-in Node tests. The
  performance guard has separate browser requirements documented in
  `skills/cracktro/perf.md`.
- Do not create a guessed `.github/cracktro.md` or generated deck to make
  layout-dependent tests pass. Use a configured consuming-repository checkout
  or an isolated test fixture that provides the required layout.
- Keep fixes within the owning source layer, add a focused regression test for
  changed behavior, and update directly related documentation.
- Whenever you make a breaking change to a public Cracktro API or contract,
  update [breaking-changes.md](skills/cracktro/breaking-changes.md) in the same change.
  Explain how agents should migrate existing decks or integrations.
- Never run arbitrary code: no evals. That means no `eval`, no `new Function`,
  no string timers, no Blob or `data:` scripts, and no `importScripts` /
  `import()` of URLs that come from data, clients or participants. Code runs
  only from source files: the engine's own, or files written into the deck and
  reviewed like any slide. RepoTown uses built-in game and script identifiers,
  not game files. Client and participant inputs are data only. No inline scripts in
  decks: simulator models are `.js` files, never functions in a slide, and
  workers start from engine files (`new Worker(<engine file URL>)`), never
  from a Blob or source text.
- Report tests that were blocked by environment prerequisites separately from
  tests that passed.
- When using Playwright CLI for browser work, install its agent skill locally
  from the repository root if it is missing:
  `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 playwright-cli install --skills=agents`.
  Follow [macOS browser setup](CONTRIBUTING.md#macos-browser-setup) to preinstall
  the CLI and Chromium before sandboxed work. Do not commit the installed skill.
