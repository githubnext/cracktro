# Contributing and debugging Cracktro

This repository contains the Cracktro skill and its implementation under
`skills/cracktro/`. Debug that source here; a talk deck created by installing
the skill belongs to the consuming repository and is not part of this checkout.

## Start with a small reproduction

1. Reproduce the problem with the smallest relevant input or action. Keep the
   failing command, browser console error, and expected versus actual behavior.
2. Locate the owning layer in the map below. Read its implementation and nearby
   tests before changing code.
3. Make the smallest fix, then run the nearest test. Expand to the full suite
   when the change crosses module boundaries.

There is no root package manifest or install step for the Node tests; they use
Node's built-in test runner. From the repository root, run the fast suite with
`sh .github/scripts/test.sh` (or `sh .github/scripts/test.sh fast`) and the
long-running browser performance suite with `sh .github/scripts/test.sh perf`.
Both generate the configured demo; the runner skips checks requiring consumer
voice recordings or a populated 41-slide deck. Performance test files are named
`perf.test.mjs` or `*.perf.test.mjs`; all other `*.test.mjs` files belong to
the fast suite.

The CI workflow runs the fast suite on pull requests and pushes to `main`; the
separate Performance workflow runs the performance suite only on pushes to
`main`. The release workflow runs the fast suite. To run one test file directly:

```bash
node --test skills/cracktro/build/visualization.test.mjs
```

Run all discoverable Node tests directly (including performance tests and without
the CI runner's consumer-only skips) with:

```bash
node --test
```

For a syntax-only check of a JavaScript file:

```bash
node --check skills/cracktro/engine/runtime.js
```

CI also checks the runtime implementation against `runtime.d.ts` with pinned
TypeScript 5.9.3. Reproduce that check from the repository root (requires npm
package access or a cached compiler; no repository install step):

```bash
npx --yes --package=typescript@5.9.3 tsc --noEmit --allowJs --checkJs --target ES2022 --lib ES2022,DOM,DOM.Iterable skills/cracktro/engine/runtime.js
```

Use the test file closest to the change as the first check, for example
`skills/cracktro/scaffold.test.mjs` for scaffolding or
`skills/cracktro/tts/voice.test.mjs` for voice tooling. Tests are named
`*.test.mjs` and live beside the modules they cover.

## Find the right layer

| Area | Source of truth | Debugging focus |
|---|---|---|
| Browser deck runtime | `skills/cracktro/engine/runtime.js` and `runtime.d.ts` | Navigation, transitions, rendering, audio, browser APIs |
| Scaffold and starter deck | `skills/cracktro/scaffold.mjs` and `skills/cracktro/starter/` | Generated starter files (`starter/deck.js` shared CSS and kit, `starter/deck/<id>.js` one slide each), slide script tags, layout paths, files preserved on rerun |
| Build integration | `skills/cracktro/build/` | Layout parsing, slide metadata, generated captions and slide index |
| Voice generation and checking | `skills/cracktro/tts/` and `skills/cracktro/voice.md` | Python interpreter selection, generated audio, caption synchronization |
| Accessibility scan | `skills/cracktro/a11y/` and `skills/cracktro/a11y.md` | Rendered slide and dialog checks and manual WCAG review |
| Performance guard | `skills/cracktro/perf/` and `skills/cracktro/perf.md` | Browser startup, measurements, and performance budgets |
| Skill behavior and authoring rules | `skills/cracktro/SKILL.md` and the linked guide | Agent instructions and deck-authoring expectations |

When diagnosing a browser-only issue, separate the runtime from the deck:
check the browser console and network panel, reproduce in a minimal deck, and
confirm whether the failure is in `engine/` or in deck markup/data. The
repository itself does not contain a configured deck to preview.

## Test and environment notes

Some tests exercise Cracktro inside a consuming repository. They need that
repository's `.github/cracktro.md` layout, which describes its deck, slides,
and preview paths. The layout in this repository points to a generated demo;
without that demo, layout-dependent tests (including some scaffold, voice, and
editorial tests) can fail before reaching the behavior under test. Run those
tests in a configured consuming repository or an isolated fixture that supplies
the layout and deck, rather than adding guessed layout or deck files here.

The fast suite's reading-view browser test runs when Chrome or Chromium is
available. The performance suite requires the browser; its individual browser
tests skip when run directly without one. Consult `skills/cracktro/perf.md` for
browser requirements and budgets. On Ubuntu 23.10+ (including GitHub-hosted
runners), Chromium can abort with "No usable sandbox" when AppArmor blocks
unprivileged user namespaces. The CI, Release test, and Performance jobs allow
those namespaces on their runners so Chrome can run with its sandbox enabled.
If a browser or layout prerequisite is unavailable, report the exact test and
missing prerequisite rather than claiming the check passed.

## Generated-deck accessibility

The [daily accessibility workflow](.github/workflows/daily-cracktro-accessibility.md)
rotates through all 13 [WCAG 2.2](https://www.w3.org/TR/WCAG22/) guidelines and
a conformance review. It tracks evidence and follow-ups on the `repo-memory`
branch and opens at most one `a11y`-labeled draft PR for a reproduced fix.
It runs on the default branch and uses Pi with Copilot inference via the
repository's Actions token (`copilot-requests: write`); the organization must
enable Actions token access for Copilot inference.

For an installed skill, follow the [accessibility guide](skills/cracktro/a11y.md).
To reproduce the daily workflow on a fresh starter deck in this checkout, use
Python 3, `jq`, and Playwright CLI:

```bash
npm install --no-save --package-lock=false --ignore-scripts --no-audit --no-fund axe-core@4.11.1 @playwright/cli@0.1.25
export PATH="$PWD/node_modules/.bin:$PATH"
export CRACKTRO_A11Y_STATE="$(mktemp -d)"
playwright-cli install-browser chromium
node skills/cracktro/scaffold.mjs --dir _site/a11y/before --title Cracktro
sh .github/scripts/cracktro-a11y.sh start
sh .github/scripts/cracktro-a11y.sh scan before
sh .github/scripts/cracktro-a11y.sh stop
```

The scan saves details in `$CRACKTRO_A11Y_STATE/before.json`. Stop the local server
even if the scan fails. Use a fresh scaffold directory after editing the starter:
the scaffold preserves existing talk files. The workflow calls the same scanner
and WCAG checklist shipped with the skill. Recompile workflow edits with
`gh aw compile daily-cracktro-accessibility`.

## Changes

- Keep the implementation and its tests together; add regression coverage for
  behavior changes.
- Preserve the boundary between the reusable skill source and generated
  consumer-repository deck files.
- Update the relevant skill guide when a command, prerequisite, or debugging
  behavior changes.
- In a change summary, state what was exercised and identify checks blocked by
  missing prerequisites.
