---
keywords: voice track, TTS, narration, captions, synchronization, WebGPU, voice index JSON
---

# Cracktro voice track

- Kiosk (V): matching Captions hash → `<deck>/voice/<slide id>.webm`; otherwise
  local `speechSynthesis` (no WebGPU). Source `voice/index.json`: ID → `[caption hash, duration in seconds]`.
- Deck repo root: read `.github/cracktro.md` (`deck`, `slides`, optional `voice`).
  `SKILL_DIR` = absolute directory containing active `SKILL.md`.

## Write the voice script first (mandatory)

Captions only. [Personas](tts/personas.md): odd turns Host (audience question),
even Builder (mechanism, example or trade-off). React to previous turn.
About 30 words each. Read aloud before build.

## Setup (shared across local decks)

Needs Node.js, npm and Chrome/Chromium with hardware WebGPU on macOS, Linux
or WSL. No Python, PyTorch or virtualenv.

```bash
node "$SKILL_DIR/tts/bootstrap.mjs"
```

- Bootstrap: pinned browser tools and FFmpeg under `~/.cracktro-voice/`, shared by version.
  No synthesis or weights until first generation. Pinned Kokoro-82M, presets and turn
  cache live there. Captions stay local.
- Failed install: wait for exit, move reported partial directory aside, retry.

### Disk space

- Check `df -h "$HOME"` (and any `--cache` volume) first. Setup budgets 2 GB;
  generation about 0.5 GB plus audio; both keep ≥2 GB free.
- On `voice skipped: not enough disk space` (exit 2), report free and needed
  sizes. Don't retry, move caches or delete files without the author's request.

### GPU unavailable in the sandbox

Chromium hardware WebGPU only. No CPU fallback. Sandbox blocks GPU?
Report recordings pending. Give author exact `build` command for GPU host terminal.
Known block before run: resolve checkout and skill paths, preserve selection:

```bash
node "$SKILL_DIR/tts/voice.mjs" build --slides slide-id
```

`CHROME_PATH` or `--chrome PATH` selects Chromium. Run bootstrap first on the
host if the shared tools are missing.

## When slides or captions change (mandatory for recorded decks)

New slide or changed Captions: include new clip. Removed/renamed: `check` reports
orphans, `build` removes.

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
- `tts/voice.json` preset, `lexicon`, model, timing or encoding changed? Rebuild all.
  No custom/cloned voices.
- Commit changed `.webm` and `voice/index.json` together. Report blocked generation explicitly.
- Never bootstrap or regenerate during preview, smoke checks or caption editing.
  Unrecorded decks: skip both. Keep captions in `captions.json`.

## Voice folder outside the deck

- Layout `voice`: source for `build` and `check`. After build rerun `scaffold.mjs`
  to copy index and clips into `<deck>/voice/`.
- One-run override: `scaffold.mjs --voice DIR`. Requires source `index.json` (or legacy `index.js`).
- If a legacy external index replaces a previously copied JSON index, scaffolding
  and staging refresh the copied JSON from that legacy source.
- Demo: `starter-voice/`. Scaffold before build/check.

## Runtime wiring

- Preview and staging derive `voice/index.js` from JSON. `<deck>/index.html` loads
  `./voice/index.js` before the deck scripts;
  `deck.js` passes `voice: window.CracktroVoice` to `CracktroDeck.create`.
- Preview and staging derive `captions.js` or `reading.js` from JSON so the runtime
  checks the same `captionHash` used by generation; clips without authored
  captions are unverified.
- `CracktroDeck.deck().voiceSync()` reports synced, stale, missing,
  unverified and orphan IDs; OK only when all sync.
- Kiosk narration is separate from `a11y.md` step announcements; editing
  Steps never changes a caption hash.
