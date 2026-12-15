# Cracktro voice track

The kiosk voice (V) plays `<deck>/voice/<slide id>.webm` when its caption hash
matches the slide's current Captions. The generated `voice/index.js` maps slide
IDs to `[caption hash, duration in seconds]`. Otherwise the deck uses locally
installed browser `speechSynthesis` voices when available. That playback fallback
is separate from recorded voice generation and doesn't require WebGPU.

Run the commands below from the deck repository root. Read `.github/cracktro.md`
for its `deck`, `slides` and optional `voice` paths. Set `SKILL_DIR` to the
absolute directory containing the active skill's `SKILL.md`; don't guess the
install location.

## Write the voice script first (mandatory)

The generator speaks the slide's Captions, not its heading, summary, notes
or labels. Follow [the persona guide](tts/personas.md). Write a short
conversation: the Host asks what the audience would ask, the Builder answers
with a mechanism, example or trade-off, and the next turn reacts to that answer.
Odd-numbered turns are the Host and even-numbered turns are the Builder. Keep
each turn to about 30 words and read the script aloud before building.

## Setup (shared across local decks)

Use Node.js, npm and Chrome/Chromium with hardware WebGPU on macOS, Linux
or WSL. No Python, PyTorch or virtual environment is needed.

```bash
node "$SKILL_DIR/tts/bootstrap.mjs"
```

Bootstrap installs pinned browser inference tools and FFmpeg once in a
private directory under `~/.cracktro-voice/`. Decks with the same tool versions
reuse it. The first generation downloads the pinned Kokoro-82M model and voice
presets into the same shared location, alongside a reusable turn cache.
Caption text never leaves the machine. Bootstrap does not synthesize audio or
download model weights. If an install fails, it reports the partial directory
and won't reuse it; move that directory aside after the installer stops before
retrying.

### Disk space

Check `df -h "$HOME"` before setup or a build. Setup budgets 2 GB for tools
and generation budgets about 0.5 GB for the model plus space for audio. Both
leave at least 2 GB free. Use `df -h` on any manually selected `--cache` volume
as well. If the tool prints `voice skipped: not enough disk space` and exits 2,
report the free and needed sizes. Don't retry, move caches or delete files
without the author's request.

### GPU unavailable in the sandbox

Recorded synthesis runs in Chromium on hardware WebGPU; it does not switch
to CPU inference. If the sandbox cannot use the GPU, report recordings as
pending and give the author the exact command printed by `build` to run in a
regular terminal on the GPU-enabled host. If access is known to be blocked
before the attempt, supply the resolved checkout and active skill paths,
preserving any requested slide selection. For example, from the deck checkout:

```bash
node "$SKILL_DIR/tts/voice.mjs" build --slides slide-id
```

Set `CHROME_PATH` or pass `--chrome PATH` to select an installed Chromium
executable. In the host terminal, run bootstrap first if the shared tools are
not yet installed.

## When slides or captions change (mandatory for recorded decks)

Adding a slide or changing its Captions needs a new clip in the same change.
Removing or renaming a slide leaves an orphan, which `check` reports and
`build` removes. Run:

```bash
node "$SKILL_DIR/tts/voice.mjs" check
node "$SKILL_DIR/tts/voice.mjs" build
node "$SKILL_DIR/tts/voice.mjs" check
```

`check` is dependency-free and exits 1 for stale, missing or orphan clips. A
successful final check prints `voice track in sync`. `build` defaults to stale
slides; use `--slides a,b` for a subset or `--force` to re-encode. It reports
cache hits, synthesis progress and encoded duration. `--cache DIR`, `--deps DIR`
and `--ffmpeg PATH` override the shared defaults when needed. Changing a
Kokoro preset, pronunciation (`lexicon`), model, timing or encoding in
`tts/voice.json` invalidates the track; rebuild all slides. Describing or
cloning a custom voice is not supported.

Commit changed `.webm` files and `voice/index.js` together. If generation is
blocked, say so explicitly; the runtime uses browser speech for changed or
missing clips. Never bootstrap or regenerate recordings during preview, smoke
checks or caption editing. Intentionally unrecorded decks need neither
bootstrap nor recordings; keep authored captions in `captions.js` or `reading.js`.

## Voice folder outside the deck

The optional `voice` key in `.github/cracktro.md` moves the source track outside
the deck. `build` and `check` use that folder. After a build, rerun
`scaffold.mjs` to copy its index and recordings into `<deck>/voice/`.
`scaffold.mjs --voice DIR` overrides the layout for one run and requires a
source `index.js`. For the repository's own demo, the source is `starter-voice/`;
scaffold the demo before building or checking the starter track.

## Runtime wiring

- `<deck>/index.html` loads `./voice/index.js` before the deck scripts.
  `deck.js` passes `voice: window.CracktroVoice` to `CracktroDeck.create`.
- Load authored captions via `captions.js` or `reading.js` so the runtime
  can check the same `captionHash` used by generation. Clips without authored
  captions are unverified.
- `CracktroDeck.deck().voiceSync()` reports synced, stale, missing, unverified
  and orphan IDs. It is OK only when all entries sync.
- Kiosk narration is separate from step announcements in `a11y.md`. Editing
  Steps never changes a caption hash.
