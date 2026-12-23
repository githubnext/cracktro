# Cracktro slide performance guard

Load when a change touches `runtime.js` (frame loop, background, transitions), adds slide animations, timers, `tick`, `requestAnimationFrame` loops or runtime-built DOM, or when the deck feels slow. Goal: no slide leaves work running off screen, grows without bound, or saturates the main thread.

## Run

```bash
node .github/skills/cracktro/perf/perf.mjs                # whole deck, ~9 min, exit 0 pass / 1 budget exceeded / 2 tool error
node .github/skills/cracktro/perf/perf.mjs --slides security,dreaming --revisits 1   # changed slides only (ids from slides.md)
node --test .github/skills/cracktro/perf/unit.test.mjs  # fast guard tests, no browser required
node --test .github/skills/cracktro/perf/perf.test.mjs  # slow browser regression tests on perf/fixture.html
```

- `perf/perf.mjs` is dependency-free. It serves the layout's `serve`, opens its deck, and drives it in headless Chrome over the DevTools pipe at 1920x1080, DPR 1. Override with `--root DIR --path /page.html`; without both, a missing or invalid `.github/cracktro.md` exits 2.
- Browser: `--chrome PATH` or `CHROME_PATH`, else `/usr/bin/chromium-browser`, `/usr/bin/chromium`, `google-chrome`, macOS Chrome/Chromium. Extra launch flags: repeat `--chrome-arg=...` or set `CRACKTRO_PERF_CHROME_ARGS`.
- No browser, or launch blocked (sandbox denial, crash, exit 2): stop and report the guard as not run with the error line. Never install another browser, weaken its sandbox, or retry by another route.
- Progress: one line per slide (`ok|FAIL i/N #id ...`), per phase and per revisit, plus a `… <elapsed>s <phase>` heartbeat every `--heartbeat` ms (5000; 0 disables). Silence well over 5 s means a hang. Each Chrome command fails after `--cdp-timeout` ms (60000).
- Numeric flags must be finite and >= 0; `--window` and `--cdp-timeout` > 0; `--revisits` an integer. Invalid values exit 2 before anything starts.
- `--json FILE` writes per-slide rows, tour snapshots and violations; keep it under `$TMPDIR` or the session folder, never commit it.
- Run before and after a fix; quote both results in the PR.

## Voxel comparison

From the repository root, compare the *same cells*, view and native 1920×1080
framebuffer on each presentation device. The comparison excludes packing and
the first frame. It times submission through an asynchronous GL fence, not just
JavaScript submission, and never reads pixels. Use the separate guard for
delivered frame rate with a moving graph:

```sh
node skills/cracktro/voxels/benchmark.mjs
node skills/cracktro/voxels/benchmark.mjs --inside --ortho heightfield
node skills/cracktro/voxels/benchmark.mjs --quality low city
node skills/cracktro/perf/perf.mjs --root skills/cracktro --path '/voxels/benchmark.html?work=city&backend=bricks'
```

Repeat with `backend=instances`; vary `work`, `&inside` and `&ortho`. The
instance baseline splits only at Cracktro3D's million-instance capacity.
Record the GPU, view, frame gaps and device class (mobile/integrated and
desktop); a software renderer is **not** hardware sign-off.

Initial Chrome/ANGLE SwiftShader baseline, two CPU cores, outside perspective,
`--software --runs 3` (median elapsed ms):

| Work | Occupied | Bricks | Instances |
|---|---:|---:|---:|
| discrete | 6,400 | 155.6 | 148.1 |
| dense 128³ | 2,097,152 | 123.6 | 39,513.5 |
| heightfield 512³ | 262,144 | 561.3 | 3,347.1 |
| city | 918,500 | 307.9 | 16,334.3 |
| checker, all 4,096 bricks distinct | 1,048,576 | 131.6 | 10,822.6 |
| dirty, 82 checker bricks per frame | 1,048,576 | 148.1 | 18,325.8 |

`dirty` toggles the material on the same 2% of pages at each sampled
revision. Once the override slots are mapped this uploads 41,984 bytes
per changed frame in adjacent tile runs; duplicate revisions upload zero.

The heightfield took 1,930.5 vs 3,036.9 inside perspective; orthographic
was 556.7 vs 4,468 outside and 291.7 vs 2,824.8 inside. These comparisons
support the large-volume path, not an automatic threshold or LOD. Keep
small individually meaningful cubes as instances.

The moving city **missed the 30 FPS floor** on this software renderer.
The initial native run delivered 3.7 FPS. After the final graph and ray
changes, `--revisits 0` on a 1920×1080 stage gave:

| `quality` query | 3D framebuffer | FPS | Maximum frame gap |
|---|---:|---:|---:|
| `high` (benchmark default) | 1920×1080 | 2.5 | 1,267 ms |
| `low` | 320×180 | 25.5 | 83 ms |

Use `&quality=low` or `&quality=medium` on **both** paths for a like-sized
comparison. The CLI reports actual buffer dimensions. A smaller shared
buffer leaves HTML at stage resolution but can hide narrow gaps. Test
[the recipe steps](cracktro3d-recipes.md) separately; a readable still or
a fast small model does not establish continuous city performance.
Neither a physical integrated/mobile GPU nor a desktop GPU was available
for these measurements. Require target-device runs before claiming the
60 FPS target or enabling any automatic choice.

## Check applied graph frames

For continuous motion, run `graph-fps.mjs` against a running deck using
the [screenshot tool's Playwright setup](verify/shoot.mjs). Pass the slide
URL, a continuously changing host property and the cycle length in whole
seconds (default 16). Use the actual server port:

```sh
node skills/cracktro/perf/graph-fps.mjs 'http://127.0.0.1:4329/#feature-orbital-loom' --flow 16
node skills/cracktro/perf/graph-fps.mjs 'http://127.0.0.1:4329/#feature-animation-graph' --angle 4
```

After one second of warmup at 1920x1080, the checker counts changes to
the inline property at most once per browser frame. **Target 60 fps.**
Exit 0 means every one-second window reached 30 changes, 1 means at least
one fell short, and 2 means a setup, page or missing-channel error.
This measures graph updates, not physical display refresh or canvas pixels.
Use the general guard below for finite cues, deliberate holds and idle slides.

## What it measures

Per slide: navigate with the deck's `go()`, wait `--settle` (1300 ms), then sample three times `--window` (800 ms) apart. Then tour the deck `--revisits` (2) more times and compare state on the first slide after a forced GC.

| Budget flag (default) | Measures | Typical cause |
|---|---|---|
| `--max-busy` (0.5) | Main-thread busy fraction: CDP `Performance.getMetrics` TaskDuration ÷ wall time; includes script, style, layout, paint and, in headless software rendering, canvas raster (full-stage canvas slides measure 0.2–0.35, saturation about 1) | Heavy `tick`, per-frame `shadowBlur` on large canvas shapes, full-screen canvas redraws every frame |
| `--min-fps` (30) | Frames delivered per second; max frame gap in the report | Long tasks, jank |
| `--max-offscreen-animations` (0) | Running CSS/Web animations inside slides that are not shown, attributed to their slide | `el.animate()` never cancelled; CSS outside `.slide` |
| `--max-foreign-callbacks` (1/s) | Timer and rAF callbacks per second still firing for a slide that is not shown | `setInterval`/rAF loops started in `enter` or `tick` and never stopped |
| `--max-dwell-growth` (60) | Elements added while idling on one slide, strictly growing across both windows | `tick` appending nodes |
| `--max-tour-growth-elements` (100), `-listeners` (50), `-intervals` (0), `-heap-mb` (4) | Smallest per-tour increase after GC across revisits | Leaks on re-entry |
| `page-errors` (0) | Uncaught page exceptions | Broken slide code |

- Attribution: an in-page probe wraps timers, `requestAnimationFrame` and each slide's `enter`/`tick`/`onNext`/`onPrev`/`onKey`, charging work to the slide that started it; the runtime's own frame loop is exempt.
- Thresholds are runaway bounds, not tuning targets. Change a default only with measured evidence in the same PR; never raise one to pass a regression. Use flags (e.g. `--settle`) only to make a slow or emulated environment reliable, and say so.

## Fix patterns

- The runtime pauses every CSS animation (and `::before`/`::after`) outside `.active`/`.leaving` and caps infinite CSS/Web Animations in the current slide at `config.animationLoops` iterations per visit (default 8; `Infinity` uncaps). Infinite CSS loops need no cleanup; scope entry effects to `.active` (mechanics-lifecycle.md).
- Web Animations (`el.animate`), `setInterval`, `setTimeout` chains and rAF loops are not paused: drive them from `tick` (current slide only), or stop them when `enter` runs again, and keep them bounded.
- Keep any new full-screen drawing cached or low-resolution (the background canvas draws fill and glows at quarter resolution and repaints its grid only on size, angle or colour change).
- Canvas `shadowBlur` re-blurs the shape's whole bounding box on every draw, on the main thread. Bake static glows once into an offscreen sprite and `drawImage` it; for moving outlines draw faint wider strokes instead.
- Never loop a CSS animation of `box-shadow`, `text-shadow` or a `blur()`/`drop-shadow()` filter (re-rasterized every frame). Draw the glow once in its own layer (pseudo-element, or SVG behind/masked over the diagram) and pulse only `opacity`; cross-fade two layers when the glow changes size.
- Graphs with hundreds or thousands of nodes: never one SVG element per node/edge or main-thread layout. Use `graph.js` ([graph.md](graph.md)): worker or precomputed layout, WebGL above its `threshold`, loaded lazily ([graph-slide.md](graph-slide.md#loading)).
- After a fix: rerun the guard on affected slides, then the whole deck, and capture `.stage` screenshots of changed slides (SKILL.md Preview loop).
