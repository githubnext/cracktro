---
keywords: debugging, logging, DEBUG, namespaces, CracktroDebug, diagnostics
---

# Debug logging

Use the built-in [`debug`](https://www.npmjs.com/package/debug)-style logger:
`engine/debug.js` for browser modules (`window.CracktroDebug`), `debug.mjs` for Node.

```js
// Node (skills/cracktro/*.mjs and subfolders)
import createDebug from "./debug.mjs";
const log = createDebug("cracktro:scaffold");
log("write %s", file);                     // printf-style, formatted only when enabled
log(() => ["slides %o", slides.map(s => s.id)]); // lazy: the function runs only when enabled
if (log.enabled) { /* costly diagnostics */ }
const sub = log.extend("voice");           // cracktro:scaffold:voice
```

In `engine/runtime.js`, create loggers once with `debugLog("cracktro:<area>")`.

## Enable

| Where | How |
|---|---|
| Node | `DEBUG=cracktro:* node skills/cracktro/scaffold.mjs ...`; `CRACKTRO_DEBUG` takes precedence over `DEBUG` |
| Browser | `?debug=cracktro:*` on the deck URL (`?debug` alone means `cracktro:*`), or `localStorage.debug = "cracktro:*"` then reload, or `window.DEBUG` before `runtime.js` |

- Patterns: comma/space-separated, `*` wildcard, `-` excludes
  (`cracktro:*,-cracktro:nav`).
- Node writes to stderr; browsers to `console.debug` (enable Verbose).

## Cost when off

- Browser off: shared no-op, no fetch. On: load `debug.js` beside `runtime.js`, replay early messages.
- Node off: one call and boolean check. Pass arguments, not built strings.
  Guard costly values with callback or `log.enabled`.
- Standalone `build/`: no instrumentation.

## Namespaces

| Namespace | Source | Logs |
|---|---|---|
| `cracktro:nav` | `engine/runtime.js` | Slide navigation targets |
| `cracktro:reactive` | `engine/reactive.js`, `engine/runtime.js` | Reactive `render()` root mounts (`tag#id`) |
| `cracktro:pdf` | `engine/runtime.js` | Lazy `pdf.js` loading |
| `cracktro:speech` | `engine/runtime.js` | Kiosk voice on/off and refusals, recorded clip choice (or why speech synthesis is used), clip failure, retry and fallback, no local voice, spoken line count and voice names, and kiosk voice-hold start and timeout |
| `cracktro:presenter` | `engine/runtime.js` | Presenter/audience window pairing: channel join or skip reason, open refusals (no BroadcastChannel, already linked), reuse of an open window, pop-up blocked or opened, link and unlink, each peer message type with its slide index (drawing drags excluded), messages ignored in the lobby or reading view, deferred and adopted peer slide moves, and failed posts (error name only; the pairing id is never logged) |
| `cracktro:export` | `engine/runtime.js` | Share-dialog PDF export, `capture()` and video recording: refused or ignored runs (and why), slide count, renderer and font readiness timing, each slide's final-frame kind and advances taken (steps that never ran out, the clock-ahead fallback, bibliography paging), cancellation points, page count, size and total timing, capture image skipped for an indeterminate frame, video options (sound, captions, voice, mic), crop fallback, dropped sound, chosen container, recorded size and length, and failures (error name only; slide titles, file names and document title are never logged) |
| `cracktro:pdf:export` | `pdf.mjs` | Export CLI run: rejected format, chosen format, deck path, loopback preview URL and whether `--serve` was set, deck-ready time, whether the share dialog's tour view was reset, download request and timeout, failure after elapsed time (error name only; console messages are never logged), download start and save timing, the replaced output path and preview cleanup |
| `cracktro:scaffold` | `scaffold.mjs` | Engine copy target and each talk file written or kept |
| `cracktro:scaffold:runtime` | `scaffold.mjs` | Engine copy target with stale or missing engine files (name and size) and the release stamp, plus runtime-copy cleanup: skipped when `index.html` does not load the shared runtime or still loads a local `runtime.js`, locally modified copies kept (runtime stamp only), and the removal count |
| `cracktro:update` | `update.mjs` | Runtime refresh of one deck: shared-runtime flag, selected modules, engine files already present, ontology template and local runtime mirror detection, required file count and files changed |
| `cracktro:serve` | `serve.mjs` | Preview layout or `--dir` resolution, validated root and deck index, bound port and allowed hosts, each request's served file, redirect, or rejection status and reason |
| `cracktro:perf` | `perf/perf.mjs` | Chrome lookup and launch/exit/close, CDP command timeouts, deck layout or `--root` bypass, preview server port, deck startup polling, slide count and measurement settings, slow slide navigation, per-revisit tour state and each budget violation |
| `cracktro:voice` | `tts/voice.mjs` | Recorded voice sync, with WebGPU synthesis and FFmpeg errors reported by the CLI |
| `cracktro:voice:bootstrap` | `tts/bootstrap.mjs` | Shared WebGPU voice tools setup: home and deps paths, missing or rejected private directories (path, directory flag and mode only), reuse versus fresh install, ready marker state, disk-space check, `npm install` package count and timing, esbuild bundle timing, and setup failures (error name only; command output is never logged) |
| `cracktro:voice:disk` | `tts/disk.mjs` | Free-space preflight: each need's label, byte estimate, nearest existing directory and free bytes, plus the shortfall count |
| `cracktro:shoot` | `verify/shoot.mjs` | Playwright resolution, Chromium launch and Chrome-channel fallback, deck page load time and response ok flag, slide selection, per-slide step settling, `--max-steps` overruns and browser errors (also used by tools that share `withDeckPage`) |
| `cracktro:axe` | `a11y/lint-axe.mjs` | Lint URL and options, axe-core injection, each axe run's violation rule ids, incomplete count and timing, dialogs and reading view checked or skipped, per-width focus-order findings, Tab sequence end reason or stop limit, result totals and failures |
| `cracktro:ci` | `verify/ci.mjs` | CI gate root, layout and options, build slide/band/warning counts, lint totals, recorded-voice check spawn, skip, status and timing, `--serve` preview URL, browser smoke and overflow results with timing, smoke failures, cleanup and final result |
| `cracktro:brand` | `refresh/brand.mjs` | Landing-page and stylesheet fetches (origin and path only, redirect mode, timeout, byte limit, size and timing, HTTP rejections, oversize aborts, timeouts), skipped cross-origin or unparsable stylesheets, and the sniffed primary colour with colour, ramp and font counts |
| `cracktro:live` | `live-data.mjs` | Registered live query ids, mining script and `gh api` repo-stars calls (script path or repo only), cache hits, joined in-flight queries, unknown ids, rejected repositories, and each query's success size or failure (error name only) with timing |
| `cracktro:verify` | `verify/slide.mjs` | Single-browser slide verification: root, layout and options, lint totals or skip reason, auto-serve preview URL, own or external browser, smoke slide count, per-theme overflow counts and screenshot frames, diagnose exit code and signals record count (each with timing), aborting errors, cleanup and the final result |
| `cracktro:evidence` | `refresh/evidence.mjs` | Mode, ref, layout root, deck file and excerpt counts, excerpts skipped as unverifiable or invalid, source lookups (cache hit, local `git cat-file`, `gh api` fallback or missing, with timing; error code only), generated-item body fetches, commit ref resolution (local git or `gh api`), `mine` candidate counts per workflow, and whether `repin` wrote or was blocked |
| `cracktro:uas` | `refresh/uas-recordings.mjs` | Mode (`gh aw logs` or offline `--from`), run id count, repo and output dir, `gh aw logs` timing and stdout size, parsed run records and ignored lines, `gh aw version` failure (error code only), runs skipped for a missing session file, per-run sanitizer sizes and credential-leftover counts, manifest merge and group updates |
| `cracktro:outcomes` | `refresh/outcomes.mjs` | Outcome mining for one workflow id: GraphQL cache hits, search rate-limit waits, `gh api` calls with byte size and timing or failure (error name and code only; queries and bodies are never logged), `gh aw logs --adoption` run, cache hit, failure and run count, delivered-object counts and skipped URLs, marker-search match counts per query, candidate counts after dedupe, recent-review pages, contributor login lookup (count only), items dropped for lacking a safe excerpt, and ranked totals |
| `cracktro:repo` | `refresh/repo.mjs` | Repository resolution: the env variable name that supplied `owner/name` (never other env values), `gh repo view` and `git remote get-url origin` fallbacks, unresolved runs, memoized hits, the checkout root (git toplevel or working-directory fallback), and each failed `gh`/`git` lookup (command, subcommand, directory and error code only) |
| `cracktro:diagnose` | `verify/diagnose.mjs` | Diagnose CLI command, argument count and options, city time advance, deck host and path, own or external browser, page load time and response ok flag, axe-core injection (file path), deck-ready time, each diagnostic call's method and timing (element text and slide addresses are never logged), timeouts, scan/describe slide counts, screenshot paths, finding totals, exit code and failures (error name only) |
| `cracktro:overflow` | `verify/overflow.mjs` | Overflow check deck host and path, slide count, tolerance, timeout and max-steps, requested id count, each slide step's font/image readiness and inspection timing with overflow, overlap, bleed and image finding counts, readiness timeouts (error name only), total frames and timing, JSON report path, exit code and aborting errors (error name only; selectors and slide text are never logged) |
| `cracktro:gallery` | `verify/gallery.mjs` | README gallery run: root, page, serve dir, requested id count, link and dry-run flags, default slide picks, static server port and its 403/404 rejections (path inside the deck root only), deck load time and response ok flag, listed slide count, per-slide build-stepping time and settled flag, capture totals and page error count, `gh auth token` obtained (the token is never logged), repository id lookup, each upload's file name, HTTP status and timing (response bodies and attachment URLs are never logged), dry-run skip and README rewrite |
| `cracktro:smoke` | `verify/smoke.mjs` | Static-deck smoke check: deck host and path, requested id count and timeout, checked versus total slide count, each slide's resolve-and-settle timing or failure (error name only), the failed content check kind (`svg`, `dom-string`, `steps`; slide text and selectors are never logged), total timing, aborting errors (error name only) |
| `cracktro:preflight` | `story/preflight.mjs` | Isolated-checkout preflight: resolved checkout and expected SHA, fast-forward flag, HEAD, dirty and expected-commit-present flags, the ancestor check exit code behind `behind` versus `diverged`, `merge --ff-only` exit code, the rechecked HEAD, the final status and aborting errors (error name only; git output is never logged) |

The [daily debug instrumentation workflow](../../.github/workflows/daily-cracktro-debug.md)
adds logging to one area at a time and extends this table.

## Rendering diagnostics

Control flow: logs. Rendering defects: `?diagnose` with
`CracktroDeck.deck().diagnose()` or `verify/diagnose.mjs` (`diagnose.md`).
