# Cracktro voice track

- The kiosk voice (V) plays `<deck>/voice/<slide id>.webm` when its caption
  hash matches the slide's current Captions; generated `voice/index.js` maps
  slide IDs to `[caption hash, duration in seconds]`.
- Otherwise the deck uses local browser `speechSynthesis` voices. That
  playback fallback is separate from recorded generation and needs no WebGPU.
- Run commands from the deck repository root. Read `.github/cracktro.md` for
  `deck`, `slides` and optional `voice` paths. Set `SKILL_DIR` to the absolute
  directory of the active skill's `SKILL.md`; don't guess it.

## Write the voice script first (mandatory)

The generator speaks the slide's Captions only (not heading, summary, notes or
labels). Follow [the persona guide](tts/personas.md): odd turns are the Host
(asks what the audience would ask), even turns the Builder (answers with a
mechanism, example or trade-off); each turn reacts to the previous answer.
About 30 words per turn; read the script aloud before building.

## Setup (shared across local decks)

Needs Node.js, npm and Chrome/Chromium with hardware WebGPU on macOS, Linux
or WSL. No Python, PyTorch or virtualenv.

```bash
node "$SKILL_DIR/tts/bootstrap.mjs"
```

- Installs pinned browser inference tools and FFmpeg once under
  `~/.cracktro-voice/`, reused by decks with the same tool versions. It does
  not synthesize or download weights; the first generation downloads the
  pinned Kokoro-82M model and presets there, beside a reusable turn cache.
  Caption text never leaves the machine.
- A failed install reports its partial directory and won't reuse it; after the
  installer stops, move that directory aside before retrying.

### Disk space

- Check `df -h "$HOME"` (and any `--cache` volume) first. Setup budgets 2 GB;
  generation about 0.5 GB plus audio; both keep ≥2 GB free.
- On `voice skipped: not enough disk space` (exit 2), report free and needed
  sizes. Don't retry, move caches or delete files without the author's request.

### GPU unavailable in the sandbox

Synthesis runs only on hardware WebGPU in Chromium (no CPU fallback). If the
sandbox cannot use the GPU, report recordings as pending and give the author
the exact command `build` printed, to run in a regular terminal on the
GPU-enabled host. If access is known blocked beforehand, give the resolved
checkout and skill paths, keeping any slide selection, e.g. from the deck
checkout:

```bash
node "$SKILL_DIR/tts/voice.mjs" build --slides slide-id
```

`CHROME_PATH` or `--chrome PATH` selects Chromium. Run bootstrap first on the
host if the shared tools are missing.

## When slides or captions change (mandatory for recorded decks)

A new slide or changed Captions needs a new clip in the same change. Removed
or renamed slides leave orphans (`check` reports, `build` removes).

```bash
node "$SKILL_DIR/tts/voice.mjs" check
node "$SKILL_DIR/tts/voice.mjs" build
node "$SKILL_DIR/tts/voice.mjs" check
```

- `check` is dependency-free; exits 1 for stale, missing or orphan clips;
  success prints `voice track in sync`.
- `build` defaults to stale slides; `--slides a,b` for a subset, `--force` to
  re-encode. `--cache DIR`, `--deps DIR`, `--ffmpeg PATH` override shared
  defaults.
- Changing a Kokoro preset, pronunciation (`lexicon`), model, timing or
  encoding in `tts/voice.json` invalidates the track: rebuild all slides.
  Custom/cloned voices are unsupported.
- Commit changed `.webm` files and `voice/index.js` together. If generation is
  blocked, say so explicitly (the runtime falls back to browser speech for
  changed or missing clips).
- Never bootstrap or regenerate during preview, smoke checks or caption
  editing. Intentionally unrecorded decks need neither; keep authored captions
  in `captions.js` or `reading.js`.

## Voice folder outside the deck

- The optional `voice` key in `.github/cracktro.md` moves the source track;
  `build` and `check` use it. After a build, rerun `scaffold.mjs` to copy its
  index and recordings into `<deck>/voice/`.
- `scaffold.mjs --voice DIR` overrides the layout for one run and requires a
  source `index.js`.
- The repository's own demo uses `starter-voice/`; scaffold the demo before
  building or checking the starter track.

## Runtime wiring

- `<deck>/index.html` loads `./voice/index.js` before the deck scripts;
  `deck.js` passes `voice: window.CracktroVoice` to `CracktroDeck.create`.
- Load authored captions via `captions.js` or `reading.js` so the runtime
  checks the same `captionHash` used by generation; clips without authored
  captions are unverified.
- `CracktroDeck.deck().voiceSync()` reports synced, stale, missing,
  unverified and orphan IDs; OK only when all sync.
- Kiosk narration is separate from `a11y.md` step announcements; editing
  Steps never changes a caption hash.
