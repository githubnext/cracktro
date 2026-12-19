# Debug logging

Cracktro ships a micro, dependency-free logger modeled on the
[`debug`](https://www.npmjs.com/package/debug) package. One source,
`engine/debug.js`, runs as a browser classic script (`window.CracktroDebug`, works
from `file://`) and as a Node module; Node ESM code imports it through `debug.mjs`.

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

Patterns are comma- or space-separated, `*` matches any text, and a `-` prefix
excludes: `cracktro:*,-cracktro:nav`. Node writes to stderr, browsers to
`console.debug` (enable the console's Verbose level). Each line ends with the
milliseconds since that namespace's previous message.

## Cost when off

The runtime does not fetch `debug.js` unless one of the browser switches is set;
every logger is then one shared no-op. When set, it loads `debug.js` from beside
`runtime.js` and replays messages logged before it arrived. In Node, a disabled
logger call is a function call and one boolean check; pass arguments rather than
building strings, and wrap costly values in a function or `log.enabled`.
`build/` is a standalone dependency-free package and is not instrumented.

## Namespaces

| Namespace | Source | Logs |
|---|---|---|
| `cracktro:nav` | `engine/runtime.js` | Slide navigation targets |
| `cracktro:pdf` | `engine/runtime.js` | Lazy `pdf.js` loading |
| `cracktro:speech` | `engine/runtime.js` | Kiosk voice on/off and refusals, recorded clip choice (or why speech synthesis is used), clip failure, retry and fallback, no local voice, spoken line count and voice names, and kiosk voice-hold start and timeout |
| `cracktro:scaffold` | `scaffold.mjs` | Engine copy target and each talk file written or kept |
| `cracktro:serve` | `serve.mjs` | Preview layout or `--dir` resolution, validated root and deck index, bound port and allowed hosts, each request's served file, redirect, or rejection status and reason |
| `cracktro:perf` | `perf/perf.mjs` | Chrome lookup and launch/exit/close, CDP command timeouts, deck layout or `--root` bypass, preview server port, deck startup polling, slide count and measurement settings, slow slide navigation, per-revisit tour state and each budget violation |
| `cracktro:voice` | `tts/voice.mjs` | Recorded voice sync, with WebGPU synthesis and FFmpeg errors reported by the CLI |
| `cracktro:shoot` | `verify/shoot.mjs` | Playwright resolution, Chromium launch and Chrome-channel fallback, deck page load time and response ok flag, slide selection, per-slide step settling, `--max-steps` overruns and browser errors (also used by tools that share `withDeckPage`) |
| `cracktro:axe` | `a11y/lint-axe.mjs` | Lint URL and options, axe-core injection, each axe run's violation rule ids, incomplete count and timing, dialogs and reading view checked or skipped, per-width focus-order findings, Tab sequence end reason or stop limit, result totals and failures |
| `cracktro:ci` | `verify/ci.mjs` | CI gate root, layout and options, build slide/band/warning counts, lint totals, recorded-voice check spawn, skip, status and timing, `--serve` preview URL, browser smoke and overflow results with timing, smoke failures, cleanup and final result |
| `cracktro:brand` | `refresh/brand.mjs` | Landing-page and stylesheet fetches (origin and path only, redirect mode, timeout, byte limit, size and timing, HTTP rejections, oversize aborts, timeouts), skipped cross-origin or unparsable stylesheets, and the sniffed primary colour with colour, ramp and font counts |
| `cracktro:live` | `live-data.mjs` | Registered live query ids, mining script and `gh api` repo-stars calls (script path or repo only), cache hits, joined in-flight queries, unknown ids, rejected repositories, and each query's success size or failure (error name only) with timing |
| `cracktro:verify` | `verify/slide.mjs` | Single-browser slide verification: root, layout and options, lint totals or skip reason, auto-serve preview URL, own or external browser, smoke slide count, per-theme overflow counts and screenshot frames, diagnose exit code and signals record count (each with timing), aborting errors, cleanup and the final result |

The [daily debug instrumentation workflow](../../.github/workflows/daily-cracktro-debug.md)
adds logging to one area at a time and extends this table.

## Rendering diagnostics

Logging traces runtime control flow. To find why something renders wrongly at
a step or mid-animation (clipping, overlap, flicker, missing assets, undescribed
step changes), open the deck with `?diagnose` and use
`CracktroDeck.deck().diagnose()` or `verify/diagnose.mjs`; see `diagnose.md`.
