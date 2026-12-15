# Static-host smoke check

No docs framework, build, layout file or host test suite is needed. From the
consuming repository, start the configured static preview:

```bash
node <skill-dir>/serve.mjs
```

In another terminal, pass its actual deck URL (or the published static URL):

```bash
node <skill-dir>/verify/smoke.mjs http://127.0.0.1:4329/<deck-relative-to-serve>/
node <skill-dir>/verify/smoke.mjs http://127.0.0.1:4329/<deck-relative-to-serve>/ title your-story
```

Pass optional positional slide ids to smoke-check a subset while still validating
deck-wide id uniqueness. For single-slide authoring (static lint + smoke + light/dark
overflow + optional diagnostics, screenshots and full-motion story signals in one
browser launch, with automatic loopback preview when no URL is given), run:

```bash
node <skill-dir>/verify/slide.mjs <slide-id> --out <dir> --diagnose --signals <records.json>
```

For whole-deck CI gating without hand-rolling Cracktro engine unit tests in the
consuming repository, run:

```bash
node <skill-dir>/verify/ci.mjs --serve --tests
```

Use the URL and port printed by the preview server, not a guessed `docs/` path.
This command reuses `verify/shoot.mjs`'s browser harness: an existing optional
`playwright`, `@playwright/test` or `playwright-core` installation resolved from
the current project, the skill or global npm (including `@playwright/cli`).
Use its existing Chromium install; if it is missing, the tools try installed
Google Chrome and report that fallback on stderr. Set `CHROME_PATH` to select a
specific existing browser instead (an explicit path is not automatically replaced).
Missing packages or a browser are blocked checks; nothing installs automatically.
See `node <skill-dir>/verify/smoke.mjs --help`.

The check loads the page at 1280x720 with reduced motion, requires at least one
slide, rejects empty/duplicate ids, follows every runtime slide's stable hash
link, and awaits `whenSettled()`. On each settled slide it rejects `svg` roots
created outside the SVG namespace, unknown HTML elements where SVG children
are expected, stringified DOM nodes (`[object HTML...Element]`, `[object SVG...Element]`)
leaked into slide text, and incomplete stepped-slide contracts (`onNext`/`onPrev`
without `enter` and valid `[current, total]` `steps()`). Embedded HTML in
`foreignObject` is allowed. Console errors and uncaught page errors from initial
load through the last slide also fail the command. Exit 0 means success; exit 1
means a failed check or missing prerequisite.

This is a minimal navigation check, not an editorial, overflow, step-by-step,
network-idle, audio playback or visual regression test. It checks the runtime
slide list, not whether an omitted source slide was meant to be included.
Use the step walk to check every initial frame and consumed step for console
and uncaught page errors, and optionally save screenshots:

```bash
node <skill-dir>/verify/walk.mjs http://127.0.0.1:4329/<deck-relative-to-serve>/
node <skill-dir>/verify/walk.mjs http://127.0.0.1:4329/<deck-relative-to-serve>/ --out screenshots
```

Walk prints each position and the runtime step indicator when available. It
uses reduced motion and settled states, not animation sub-steps; `--max-steps`
limits a misbehaving slide. Pass slide ids to select a subset. See `--help`.
Use `verify/overflow.mjs` for stage bounds and `verify/diagnose.mjs` for
animation sub-steps.

## Voice remains a separate contract

For an intentionally unrecorded deck, browser `speechSynthesis` can read authored
captions without Python or generated clips; see [voice.md](../voice.md).
Smoke does not require recordings and never generates or repairs them.

If the host configures recorded voice, caption/slide edits still require
matching recordings in the same change. Run the dependency-free
`node <skill-dir>/tts/voice.mjs check` as well; smoke passing is not a waiver
for stale, missing, unverified or orphan recordings. A blocked voice build must
be reported, not silently replaced with browser speech.
