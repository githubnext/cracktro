# Agent instructions

For this repository, Cracktro itself means the skill implementation in
`skills/cracktro/`, not a generated talk deck in a consuming repository.

- Read [CONTRIBUTING.md](CONTRIBUTING.md) for the source map, test commands,
  debugging loop, and layout-dependent test caveats.
- Find the smallest relevant `*.test.mjs` and run it with `node --test`; use
  `node --test` from the repository root for the broader suite.
- Do not install dependencies just to run the built-in Node tests. The
  performance guard has separate browser requirements documented in
  `skills/cracktro/perf.md`.
- Do not create a guessed `.github/cracktro.md` or generated deck to make
  layout-dependent tests pass. Use a configured consuming-repository checkout
  or an isolated test fixture that provides the required layout.
- Keep fixes within the owning source layer, add a focused regression test for
  changed behavior, and update directly related documentation.
- Whenever you make a breaking change to a public Cracktro API or contract,
  update [release-notes.md](skills/cracktro/release-notes.md) in the same change.
  Explain how agents should migrate existing decks or integrations.
- Report tests that were blocked by environment prerequisites separately from
  tests that passed.
