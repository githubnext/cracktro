# Cracktro voice track

Part of the cracktro skill (`SKILL.md`). Scripts, `voice.json`, `personas.md` and the persona reference clips live in `tts/`.

Run from the host repository root. Read `.github/cracktro.md` (first run: `setup.md`):
`<deck>` and `<slides>` below mean its configured deck directory and slide list.
Set `SKILL_DIR` to the absolute directory containing the active skill's loaded
`SKILL.md`, not a guessed install location. See [path discovery](refresh/README.md)
for layout-derived shell paths; commands below use that same `SKILL_DIR`.

The kiosk voice (V) plays `<deck>/voice/<slide id>.webm`. Each file is a two-anchor
read of that slide's `<slides>` Captions. `voice/index.js` (`window.CracktroVoice`) maps each slide id to
`[caption hash, duration s]`. The runtime plays a file only when its hash matches the slide's current captions.
Any other slide falls back to browser `speechSynthesis`, so a stale file never speaks the wrong words.

- Engine, voices, timing, encoding and pronunciations (`lexicon`) are in `tts/voice.json`. Each persona's voice is generated from its text `description` into a reference clip, `tts/voices/<persona>.flac`, which every slide clones. `tts/voices/index.json` records which design inputs produced each clip. Editing `tts/voice.json` changes the config fingerprint and rebuilds every slide.
- Anchor identities and caption-writing rules are in `tts/personas.md`. Read it before writing captions.
- Encoding choices and model licences are described in the separate [speech-audio-encoding skill](https://github.com/github/gh-aw/blob/main/.github/skills/speech-audio-encoding/SKILL.md).

## Write the voice script first (mandatory)

The generator speaks a slide's Captions exactly as written, so the Captions are the voice script. Before any
`build`, write them as a conversation between the two hosts in `tts/personas.md`; never generate audio from text
that only reads the slide.

- Generate the conversation: the Host asks or frames what the audience is wondering, the Builder answers with the
  mechanism, example or trade-off, and each turn responds to the one before it ("So...", "Exactly, and...").
- Do not read the Heading, Summary, Reading, speaker notes or on-slide labels aloud, or split one narrator's
  paragraph across turns. Use them as source facts, then say the takeaway the way two people would talk it through.
- Turn 1, 3, 5... is the Host and turn 2, 4, 6... the Builder (voices follow turn parity), so a question must sit on
  a Host turn and its answer on the next Builder turn.
- Follow the `personas.md` identity and speech rules: section intros, the finale line, caveats such as
  "illustrative" or "synthetic", no names of people or mascots, and about 30 words per turn at most.
- Read the script aloud before building: if one voice could say every line, or it sounds like the slide being read
  back, rewrite it.

## Voice folder outside the deck

By default the track lives in `<deck>/voice/`. The layout's optional `voice` key (a path from the repository root)
moves it elsewhere, for example to keep large generated clips out of a generated or vendored deck folder: `check` and
`build` then read and write that folder. `scaffold.mjs` copies its new or changed `index.js` and `.webm` files into
`<deck>/voice/` on every run, so the page and anything that publishes the deck folder still find them; rerun the
scaffold after a build. `scaffold.mjs --voice DIR` copies from another folder for one run, overriding the layout, and
fails when `DIR` has no `index.js`. A new `index.html` loads `./voice/index.js` before the slide files whenever the
deck has one; add that tag by hand to an existing page.

The skill does not ship recorded voice. Its own repository keeps the starter tutorial's track in `starter-voice/`
(layout `voice: starter-voice`), which can be checked manually against the starter captions; CI does not check
the starter track's synchronization. After editing `starter/slides.md`
Captions or `tts/voice.json`, from that repository's root:

```bash
rm -rf demo && node skills/cracktro/scaffold.mjs --title Cracktro
HF_HOME="$TMPDIR/hf" node skills/cracktro/tts/voice.mjs build --python "${VOICE_VENV:?set VOICE_VENV to the existing trusted venv}/bin/python" --jobs 3
node skills/cracktro/scaffold.mjs && node skills/cracktro/tts/voice.mjs check
```

## Intentionally unrecorded decks

A static host needs no docs build, Python or recorded track to read captions:
the runtime can use browser `speechSynthesis`. Keep the deck intentionally
unrecorded (no voice table), load authored captions via `captions.js` or
`reading.js`, and enable voice with V/the voice control. Only locally installed
browser voices are used; availability and quality vary, and a browser without
local voices stays silent. The [static smoke check](verify/smoke.md) does not
require recordings or claim to test audible speech.

This is not a bypass for an existing recorded-voice integration. When recorded
voice is configured, keep the strict sync requirements below. Never install
dependencies, bootstrap a venv or regenerate voice automatically during a
preview, smoke check or caption edit; generation is an explicit author action.

## When slides or captions change (mandatory for recorded decks)

Adding a slide, or changing a slide's Captions, needs a new clip in the same change. Removing or renaming a slide leaves an orphan clip, which `check` reports. Run these from the repository root, then commit `voice/index.js` together with the changed `.webm` files:

```bash
node "$SKILL_DIR/tts/voice.mjs" check           # dependency-free; exit 1 lists stale/missing/orphan slides
HF_HOME="$TMPDIR/hf" node "$SKILL_DIR/tts/voice.mjs" build --python "${VOICE_VENV:?set VOICE_VENV to the existing trusted venv}/bin/python" --jobs 3
node "$SKILL_DIR/tts/voice.mjs" check           # must print "voice track in sync"
```

In gh-aw, `docs/tests/talk.spec.ts` ("keeps the recorded voice track in sync…") fails when the track is stale or has orphan
files, or when it exceeds the size budget. Other hosts use their configured tests, if any; that spec is not bundled.
If you can't run the build, say so in the PR. The deck still speaks the
changed slides through the fallback.

## Setup (once per environment)

The default bootstrap for the existing trusted-venv recipe is one explicit
command (macOS/Linux/WSL, with Python 3.12 and npm already installed):

```bash
node <skill-dir>/tts/bootstrap.mjs
```

Use `--python /absolute/path/to/python3.12` when needed. Bootstrap creates a fresh
private temporary venv, installs the configured pinned Qwen runtime and
`soundfile`, and installs `ffmpeg-static@5.3.0` inside that private directory.
It prints the trusted interpreter, dependency directory and an explicit
`build --python ... --deps ...` command. It does not generate recordings,
redesign voices or download model weights. Save the printed paths; reuse them
only while that trusted environment exists. Failed installs stop and report
the partial environment; they do not proceed to generation.

If using the examples' `VOICE_VENV` variable, set it to the printed venv path
and add `--deps "$VOICE_VENV/ffmpeg"` to build commands. An existing trusted
venv remains supported; no bootstrap or install is needed for `check`.

The first build downloads Qwen3-TTS 1.7B Base (Apache-2.0, about 4.2 GB) into the Hugging Face cache. VoiceDesign, another 4.2 GB, downloads only the first time a voice is redesigned. Set
`HF_HOME="$TMPDIR/hf"` to keep it in scratch.

### Disk space (check before installing or downloading)

Voice tooling must never fill the drive. Before bootstrap or a `build`/`voices`
run, check the volumes it will write to, for example
`df -h "${TMPDIR:-/tmp}" "${HF_HOME:-$HOME/.cache/huggingface}"`. Budget about
6 GB for the bootstrap venv, 4.5 GB per model not already in the Hugging Face
cache, and always 2 GB left free. If that does not fit, skip voice.

The scripts enforce the same budget (`tts/disk.mjs`) before doing anything:
`bootstrap.mjs` checks the temporary directory, and `build`/`voices` check the
Hugging Face hub cache (`HF_HUB_CACHE`, else `HF_HOME/hub`) and the clip cache,
counting a model as free when its pinned snapshot is already cached. When space
is short they install and download nothing, print a message starting
`voice skipped: not enough disk space` with free and needed sizes, and exit 2.

When voice is skipped for disk space, do not retry, delete files or caches to
make room, or move caches to another volume without the author's request. Tell
the author why, quoting the reported free and needed sizes, and report recorded
voice as blocked by disk space (in the PR too). The deck still speaks captions
through browser speech synthesis; existing clips for changed slides show as
stale in `check`.

`tts/voice.py` refuses to run unless the installed `qwen-tts` matches `engine.runtime`, and loads each model from the commit in
`engine.revisions`. To adopt new weights, set the new commit sha there, then rerun `voices` (for VoiceDesign) and `build`:
both are part of the fingerprint, so `check` reports the affected clips stale.

## Build options

- `build` rebuilds only stale slides. Add `--slides a,b` to limit it to specific ids, or `--force` to rebuild everything.
- `--jobs N` sets the number of `voice.py` workers (each loads the model, about 8 GB RAM); `--threads N` sets torch threads per worker.
  On CPU, an 18-core Apple M-series laptop takes about 45 min with 3 jobs for a full rebuild; a single slide takes under a minute.
- `--device mps` (Apple GPU) or `--device cuda` is much faster where the GPU is reachable; the command sandbox blocks Metal, so the default is `cpu`.
- During synthesis, the build reports cached and pending turns, model loading, overall completed turns, rate and ETA; TTY output updates in place, while piped output stays line-oriented. Slide assembly is reported as each recording is encoded.
- `--python PATH` is required for `build` and `voices`: pass the absolute path of a trusted venv interpreter. There is no default or PATH lookup. Setup creates a private venv; keep `VOICE_VENV` in the same shell or set it to an existing trusted venv. `check` needs no interpreter.
- `--deps DIR` (default `$TMPDIR/voicegen`) holds ffmpeg-static, or pass `--ffmpeg PATH`.
  Bootstrap keeps it private at `<printed venv>/ffmpeg`; use its printed `--deps` argument.
- `--cache DIR` (default `$TMPDIR/cracktro-voice-cache`) caches one clip per caption turn by engine, persona, reference clip and text.
  Changing only timing or encoding still changes the fingerprint, but re-encodes from the cache without resynthesizing.
  A clip whose takes all miss the `engine.secondsPerWord` pace is not cached and fails the build; rerun to retry only those clips, or raise `engine.attempts` or reword the caption.

## Changing a voice

A voice is defined by its persona's `description` in `tts/voice.json`, together with `refText` (the sentence the reference clip speaks) and `designSeed`. Never edit `tts/voices/*.flac` by hand. To change a voice:

1. Edit the persona's `description` and update `tts/personas.md` to match.
2. Optionally audition seeds. This renders one candidate per seed to `$TMPDIR/cracktro-voice-design/<persona>-<seed>.wav` and prints each take's median pitch. It leaves `tts/voices/` untouched:

   ```bash
   HF_HOME="$TMPDIR/hf" node "$SKILL_DIR/tts/voice.mjs" voices --python "${VOICE_VENV:?set VOICE_VENV to the existing trusted venv}/bin/python" --personas host --seeds 1,2,3,4
   ```

   Play the candidates in the browser canvas, let the author pick one, and set it as `designSeed`.
3. Run `build`. It regenerates every reference clip whose inputs changed, updates `tts/voices/index.json`, then rebuilds all slides. To regenerate only the clips and listen before a full build, run `voices` without `--seeds`. Add `--force --personas a,b` to regenerate clips even when their inputs are unchanged.
4. Commit `tts/voice.json`, `tts/personas.md`, `tts/voices/` and the rebuilt track together.

`check` reports a reference clip as stale when its inputs changed or when the file no longer matches `tts/voices/index.json`. Generation is deterministic: the same inputs reproduce a clip to within ±1 LSB. Clips are kept untrimmed, because trimming the tail makes clones stumble. Keep the 32 kbps `application audio` encode: `voip` and lower bitrates sound robotic. Never clone a recording of a real person.

## Runtime wiring

- `<deck>/index.html` loads `./voice/index.js` before `deck.js`.
- `deck.js` passes `voice: window.CracktroVoice` to `CracktroDeck.create`. Its type (`base`, `slides`) is in `runtime.d.ts`.
- In `runtime.js`, `voiceClip(i)` returns the clip URL when `captionHash` matches (or captions are absent), and `voicePlay` plays it. On an error or a rejected `play()`, it falls back to `voiceSpeak`.
- The hash is `captionHash` in `build/slides.js`. Keep the runtime copy (`engine/runtime.js`) identical.
- `captions.js` is generated by the scaffold, docs build and dev server. Static decks that already load `reading.js` can use it for authored captions, voice fallback, and recording sync. Without either source, recordings play unverified and the caption fallback uses the slide heading and available summary or notes.
- `voicePlay` retries a `play()` rejected with `AbortError` (an interrupted load) once before falling back to speech synthesis, which sounds robotic.
- To check sync in a running deck, call `CracktroDeck.deck().voiceSync()` (browser canvas or console). It reports `synced`, `stale`, `missing` and `unverified` slide ids plus `orphans` (table ids with no slide), and `ok` only when all are synced. A clip without an authored caption script is `unverified`. `CracktroDeck.deck().list()` gives each slide's `voice` status. gh-aw's Playwright spec asserts both in `docs/tests/talk.spec.ts`.

- Step announcements (`a11y.md` "Time-aware step descriptions") are separate from captions and voice: they come from `describe()`, `slides.md` Steps or the visible text, are spoken only by the viewer's screen reader through a polite live region, are never synthesized or recorded, and are not part of `captionHash`. Editing Steps never makes a clip stale. Kiosk captions and the voice keep reading the Captions conversation; the announcer stays quiet in reading view.

## Rules

- Published clips live in `<deck>/voice/` (the layout's optional `voice` folder is the source); never under `assets/` (avatars only).
- Never add URLs to `runtime.js` or `deck.js`; clips load relative to the deck.
- Never commit audition samples. Commit only the generated `tts/voices/<persona>.flac` reference clips and `tts/voices/index.json`.
