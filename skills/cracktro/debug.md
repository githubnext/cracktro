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
| `cracktro:city:gh` | `city/real.mjs` | For real mode: the `gh` runner and each `gh` command, numbered, with its arguments (issue bodies only as a length), pid, stderr, duration, output size or failure status |
| `cracktro:city:poll` | `city/real.mjs` | For real mode: start and stop, each poll's duration and counts, workflow trigger reads (cached or unreadable), idle skips and poll failures |
| `cracktro:city:act` | `city/real.mjs` | For real mode: each write queued, planned, done or refused, and every failed invariant |
| `cracktro:city:http` | `city/real.mjs` | For real mode: each city API request's method, path, status and duration |
| `cracktro:city:real` | `engine/city/real.js` | For real mode in the browser: token pickup (never the token), each API call's status and duration, applied snapshots, writes and the confirmation |
| `cracktro:voice` | `tts/voice.mjs` | Voice config fingerprint, stale personas and slides, ffmpeg lookup, `voice.py` worker spawn/exit/warnings, per-slide encode timing and orphan removal |

The [daily debug instrumentation workflow](../../.github/workflows/daily-cracktro-debug.md)
adds logging to one area at a time and extends this table.

## Rendering diagnostics

Logging traces runtime control flow. To find why something renders wrongly at
a step or mid-animation (clipping, overlap, flicker, missing assets, undescribed
step changes), open the deck with `?diagnose` and use
`CracktroDeck.deck().diagnose()` or `verify/diagnose.mjs`; see `diagnose.md`.
