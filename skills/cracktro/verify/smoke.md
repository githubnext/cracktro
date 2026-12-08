# Static-host smoke check

No docs framework, build, layout file or host test suite is needed. From the
consuming repository, start the configured static preview:

```bash
node <skill-dir>/serve.mjs
```

In another terminal, pass its actual deck URL (or the published static URL):

```bash
node <skill-dir>/verify/smoke.mjs http://127.0.0.1:4329/<deck-relative-to-serve>/
```

Use the URL and port printed by the preview server, not a guessed `docs/` path.
This command reuses `verify/shoot.mjs`'s browser harness: an existing optional
`playwright`, `@playwright/test` or `playwright-core` installation resolved from
the current project, the skill or global npm (including `@playwright/cli`).
Use its existing Chromium install or set `CHROME_PATH` to an existing browser.
Missing packages or a browser are blocked checks; nothing installs automatically.
See `node <skill-dir>/verify/smoke.mjs --help`.

The check loads the page at 1280x720 with reduced motion, requires at least one
slide, rejects empty/duplicate ids, follows every runtime slide's stable hash
link, and awaits `whenSettled()`. On each settled slide it rejects `svg` roots
created outside the SVG namespace and unknown HTML elements where SVG children
are expected. Embedded HTML in `foreignObject` is allowed. Console errors and
uncaught page errors from initial load through the last slide also fail the
command. Exit 0 means success; exit 1 means a failed check or missing prerequisite.

This is a minimal navigation check, not an editorial, overflow, step-by-step,
network-idle, audio playback or visual regression test. It checks the runtime
slide list, not whether an omitted source slide was meant to be included.
Use `verify/shoot.mjs` for every consumed step and `verify/overflow.mjs` for
stage bounds.

## Voice remains a separate contract

For an intentionally unrecorded deck, browser `speechSynthesis` can read authored
captions without Python or generated clips; see [voice.md](../voice.md).
Smoke does not require recordings and never generates or repairs them.

If the host configures recorded voice, caption/slide edits still require
matching recordings in the same change. Run the dependency-free
`node <skill-dir>/tts/voice.mjs check` as well; smoke passing is not a waiver
for stale, missing, unverified or orphan recordings. A blocked voice build must
be reported, not silently replaced with browser speech.
