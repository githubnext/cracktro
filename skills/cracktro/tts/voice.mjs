#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
// Generated voice track for the cracktro kiosk voice (V): one WebM/Opus file per slide, <deck>/voice/<id>.webm,
// plus the lookup table voice/index.js (window.CracktroVoice) mapping each slide id to [caption hash, duration s].
// The layout's optional `voice` key moves the track to another folder; scaffold.mjs then copies it into the deck.
// The runtime plays a slide's file only when its hash matches the slide's current captions, else falls back to
// browser speech synthesis, so a stale track never speaks the wrong words. A caption edit regenerates one file.
//
// Run from the repository root:
//   node <skill-dir>/tts/voice.mjs check              # dependency-free sync report; exit 1 when stale
//   node <skill-dir>/tts/voice.mjs build --python PATH [--force] [--slides a,b] [--jobs N] [--threads N] [--device D] [--deps DIR] [--cache DIR] [--ffmpeg PATH]
//   node <skill-dir>/tts/voice.mjs voices --python PATH [--personas a,b] [--force] [--seeds 1,2,3,4 [--out DIR]] [--threads N] [--device D]
// build first regenerates any persona reference clip (voices/<id>.flac) whose voice.json description, refText or
// designSeed changed (voices regenerates only those; --seeds only auditions candidates), then the stale slides.
// Both run the Qwen3-TTS worker voice.py in a Python venv; build also needs ffmpeg-static (see ../voice.md for setup);
// synthesized caption turns are cached in --cache.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findLayoutRoot, loadLayout } from "../build/layout.js";
import { captionHash, loadSlides as loadDeckSlides } from "../build/slides.js";
import { voiceFingerprint } from "../build/voiceFingerprint.js";
import createDebug from "../debug.mjs";
import { MODEL_SIZE, SKIP_EXIT, VoiceSkipped, ensureSpace, hfHubCache, modelCached } from "./disk.mjs";

const log = createDebug("cracktro:voice");

// The checkout being voiced: git top level of the working directory, never this file's install location.
const ROOT = (() => {
  try {
    return execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    log("git top level unavailable; using cwd %s", process.cwd());
    return process.cwd();
  }
})();
const LAYOUT = loadLayout(findLayoutRoot(ROOT) || ROOT);
// The layout's `voice` folder (default <deck>/voice); scaffold.mjs copies a folder outside the deck into <deck>/voice/.
const VOICE_DIR = LAYOUT.voice;
const TABLE = join(VOICE_DIR, "index.js");
const CONFIG_FILE = fileURLToPath(new URL("./voice.json", import.meta.url));
const loadSlides = () => loadDeckSlides(LAYOUT.slides);

const CONFIG_TEXT = readFileSync(CONFIG_FILE, "utf8");
const CONFIG = JSON.parse(CONFIG_TEXT);
const VOICES_INDEX = join(dirname(CONFIG_FILE), "voices/index.json");
const sha256 = buf => createHash("sha256").update(buf).digest("hex");
// Persona reference clips define the cloned voices, so their bytes are part of every clip's identity.
// They are regenerated (never hand-edited) from the persona's design inputs; voices/index.json records which.
let REFS, FINGERPRINT;
// Any change to voices, reference clips, timing, encoding or lexicon changes FINGERPRINT and invalidates every slide file.
function loadRefs() {
  ({ refs: REFS, fingerprint: FINGERPRINT } = voiceFingerprint(CONFIG, dirname(CONFIG_FILE)));
  log("fingerprint %s for %d personas, voice dir %s", FINGERPRINT, CONFIG.personas.length, VOICE_DIR);
}
loadRefs();

// Everything that determines a persona's designed reference clip.
const designKey = p => {
  const { runtime, designModel, revisions, dtype, language } = CONFIG.engine;
  return sha256(JSON.stringify([runtime, designModel, revisions?.[designModel], dtype, language, p.description, p.refText, p.designSeed])).slice(0, 12);
};
const readVoicesIndex = () => (existsSync(VOICES_INDEX) ? JSON.parse(readFileSync(VOICES_INDEX, "utf8")) : {});

// Personas whose reference clip is missing, or no longer matches its description, refText, designSeed or design model.
export function staleVoices() {
  const index = readVoicesIndex();
  const stale = CONFIG.personas.flatMap(p => {
    const e = index[p.id];
    if (REFS[p.id].sha === "missing") return [[p, `${p.ref}: missing`]];
    if (!e || e.design !== designKey(p)) return [[p, `${p.ref}: description, refText, designSeed or design model changed since it was designed`]];
    if (e.sha !== REFS[p.id].sha) return [[p, `${p.ref}: file differs from the designed clip`]];
    return [];
  });
  for (const [p, why] of stale) log("stale persona %s: %s", p.id, why);
  return stale;
}

export const voiceFile = id => join(VOICE_DIR, `${id}.webm`);

export function readTable(file = TABLE) {
  if (!existsSync(file)) return { version: CONFIG.version, config: "", slides: {} };
  // Parse the generated `window.CracktroVoice = {...};` as JSON; never execute it.
  const m = /^(?:\s*\/\/[^\n]*\n)*\s*window\.CracktroVoice\s*=\s*([\s\S]*?);?\s*$/.exec(readFileSync(file, "utf8"));
  try {
    if (!m) throw new Error("expected window.CracktroVoice = {...};");
    return JSON.parse(m[1]);
  } catch (error) {
    throw new Error(`${file}: not a generated voice table: ${error.message}`, { cause: error });
  }
}

// Sync report: slides missing or stale in the table, entries for removed slides, missing or orphan files.
export function check(slides = loadSlides(), table = readTable()) {
  const problems = staleVoices().map(([, why]) => `${why}: regenerate it`);
  if (table.config !== FINGERPRINT) problems.push(`voice.json changed (table ${table.config || "none"}, config ${FINGERPRINT}): rebuild every slide`);
  const ids = new Set(slides.map(s => s.id));
  for (const s of slides) {
    const e = table.slides[s.id];
    if (!e) problems.push(`#${s.id}: no voice file in the table`);
    else if (e[0] !== captionHash(s.captions)) problems.push(`#${s.id}: captions changed since its voice was generated`);
    else if (!existsSync(voiceFile(s.id))) problems.push(`#${s.id}: missing voice/${s.id}.webm`);
    else if (!(e[1] > 0)) problems.push(`#${s.id}: bad duration ${e[1]}`);
  }
  for (const id of Object.keys(table.slides)) if (!ids.has(id)) problems.push(`#${id}: entry for a removed slide`);
  if (existsSync(VOICE_DIR)) for (const f of readdirSync(VOICE_DIR)) if (f !== "index.js" && !(f.endsWith(".webm") && ids.has(f.slice(0, -5)))) problems.push(`voice/${f}: orphan file`);
  return problems;
}

// Text as spoken: lexicon substitutions (longest first, whole tokens) so acronyms and product names read correctly.
// Captions stay unchanged; only the synthesized text differs.
export function spoken(text, lexicon = CONFIG.lexicon) {
  const keys = Object.keys(lexicon).sort((a, b) => b.length - a.length);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?<![\\w-])(?:${keys.map(esc).join("|")})(?![\\w-])`, "g");
  return text.replace(re, m => lexicon[m]);
}

function wav(samples, rate) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + samples.length * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  return b;
}

// Decoded duration in seconds, read from ffmpeg's null-muxer progress (ffmpeg-static ships no ffprobe).
function decodedSeconds(ffmpeg, file) {
  const { stderr } = spawnSync(ffmpeg, ["-hide_banner", "-stats", "-i", file, "-f", "null", "-"], { encoding: "utf8" });
  const m = [...String(stderr).matchAll(/time=(\d+):(\d+):([\d.]+)/g)].pop();
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : NaN;
}

function ffmpegPath(o) {
  if (o.ffmpeg) {
    log("ffmpeg from --ffmpeg %s", o.ffmpeg);
    return o.ffmpeg;
  }
  const dir = resolve(o.deps);
  try {
    const found = createRequire(join(dir, "package.json"))("ffmpeg-static");
    log("ffmpeg-static from %s: %s", dir, found);
    return found;
  } catch (e) {
    log("ffmpeg-static not found in %s: %s", dir, e.code || e.message);
    throw new Error(`missing ffmpeg in ${dir}; run: npm install --prefix "${dir}" ffmpeg-static@5.3.0 (or pass --ffmpeg PATH)`);
  }
}

// A caption turn is synthesized whole, so the model phrases it as one utterance.
const clipKey = (text, p) =>
  createHash("sha256")
    .update(JSON.stringify([CONFIG.engine, p, REFS[p.id].sha, text]))
    .digest("hex");
const clipFile = (o, text, p) => join(resolve(o.cache), `${clipKey(text, p)}.f32`);

// Every [text, persona] clip a slide list needs, in order: one per caption turn, anchors alternating.
function clips(slides) {
  return slides.flatMap(s => s.captions.map((line, turn) => [spoken(line), CONFIG.personas[turn % CONFIG.personas.length]]));
}

function formatEta(seconds) {
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainder = total % 60;
  if (hours) return `${hours}h${minutes}m`;
  if (minutes) return `${minutes}m${remainder}s`;
  return `${remainder}s`;
}

export function formatProgress({ done, total, elapsedMs, active }) {
  const percent = total ? Math.round((done / total) * 100) : 100;
  const rate = elapsedMs > 0 && done > 0 ? (done * 60_000) / elapsedMs : 0;
  const eta = rate ? formatEta(((total - done) / rate) * 60) : "calculating";
  return `[${done}/${total}] ${percent}% · ${rate ? `${rate.toFixed(1)} turns/min` : "calculating rate"} · ETA ${eta} · ${active}`;
}

// Fill the clip cache with N Qwen3-TTS worker processes (voice.py), each with its own model and a slice of the cores.
async function synthesize(o, slides) {
  const seen = new Set();
  const todo = clips(slides).filter(([t, p]) => {
    const k = clipKey(t, p);
    return !seen.has(k) && seen.add(k) && !existsSync(clipFile(o, t, p));
  });
  log("clips: %d unique for %d slides, %d to synthesize", seen.size, slides.length, todo.length);
  console.log(`${seen.size - todo.length} turns cached, ${todo.length} to synthesize`);
  if (!todo.length) return;
  const missing = CONFIG.personas.filter(p => REFS[p.id].sha === "missing").map(p => p.ref);
  if (missing.length) throw new Error(`missing persona reference clips: ${missing.join(", ")}`);
  checkSpace([CONFIG.engine.model], { cache: o.cache });
  const jobs = Math.max(1, Math.min(+o.jobs, todo.length));
  const threads = o.threads || String(Math.max(1, Math.floor(availableParallelism() / jobs)));
  const cache = resolve(o.cache);
  mkdirSync(cache, { recursive: true });
  const personas = CONFIG.personas.map(p => ({ id: p.id, ref: REFS[p.id].file, refText: p.refText }));
  const t0 = Date.now();
  log("synthesize: %d jobs x %s threads on %s, python %s, cache %s", jobs, threads, o.device, o.python, cache);
  console.log(`synthesizing ${todo.length} turns with ${jobs} workers x ${threads} threads (${o.device})`);
  const labels = new Map();
  for (const s of slides) {
    for (const [turn, line] of s.captions.entries()) {
      const persona = CONFIG.personas[turn % CONFIG.personas.length];
      const key = clipKey(spoken(line), persona);
      if (!labels.has(key)) labels.set(key, `#${s.id} (${persona.id})`);
    }
  }
  const active = new Map();
  let lastLabel = "starting";
  let workStartedAt;
  let done = 0;
  let ttyProgress = false;
  const clearProgress = () => {
    if (process.stdout.isTTY && ttyProgress) {
      process.stdout.write("\r\x1b[2K");
      ttyProgress = false;
    }
  };
  const announce = message => {
    clearProgress();
    console.log(message);
  };
  const render = () => {
    const current = [...active.values()][0] || lastLabel;
    const elapsedMs = workStartedAt ? Date.now() - workStartedAt : 0;
    const line = formatProgress({ done, total: todo.length, elapsedMs, active: current });
    if (process.stdout.isTTY) {
      process.stdout.write(`\r\x1b[2K${line}`);
      ttyProgress = true;
    } else {
      console.log(line);
    }
  };
  const handleWorkerLine = (line, worker) => {
    const fields = line.split("\t");
    if (fields[0] === "phase" && fields[1] === "loading") {
      const message = `loading model ${fields[2]} on ${fields[3]} (worker ${worker + 1}/${jobs})...`;
      active.set(worker, message);
      announce(message);
    } else if (fields[0] === "phase" && fields[1] === "ready") {
      active.delete(worker);
      announce(`worker ${worker + 1}/${jobs} model ready in ${fields[2]}s`);
    } else if (fields[0] === "started" && fields[1]) {
      workStartedAt ??= Date.now();
      lastLabel = labels.get(fields[1]) || fields[1];
      active.set(worker, lastLabel);
    } else if (fields[0] === "progress" && fields[1]) {
      lastLabel = labels.get(fields[1]) || fields[1];
      active.delete(worker);
      done++;
      render();
    } else if (line && !suppressFlashWarning(line)) {
      announce(line);
    }
  };
  // Job specs go in a private 0700 directory, never the shared cache, so a pre-planted path cannot redirect the write.
  const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), "cracktro-voice-jobs-"));
  const children = [];
  const runs = [];
  const warnings = new Set();
  let benignWarningShown = false;
  const suppressFlashWarning = line => {
    if (o.device === "cuda" || !/flash[-_]attn/i.test(line)) return false;
    if (!benignWarningShown) {
      benignWarningShown = true;
      announce(`optional flash-attn warning suppressed on ${o.device}`);
    }
    return true;
  };
  let failure;
  const heartbeat = setInterval(render, 5000);
  heartbeat.unref();
  // The first failure stops the surviving workers; it is reported only after all of them have exited.
  const fail = e => {
    failure ??= e;
    for (const c of children) if (c.exitCode === null && c.signalCode === null) c.kill("SIGTERM");
  };
  try {
    for (let k = 0; k < jobs; k++) {
      const spec = join(dir, `${k}.json`);
      const mine = todo.filter((_, i) => i % jobs === k).map(([text, p]) => ({ key: clipKey(text, p), text, persona: p.id }));
      writeFileSync(spec, JSON.stringify({ engine: CONFIG.engine, cache, personas, clips: mine }), { flag: "wx", mode: 0o600 });
      const child = spawn(o.python, [fileURLToPath(new URL("./voice.py", import.meta.url)), "synth", spec, `--threads=${threads}`, `--device=${o.device}`], { stdio: ["ignore", "pipe", "pipe"] });
      children.push(child);
      log("worker %d spawned (pid %s) with %d clips", k, child.pid, mine.length);
      let out = "";
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", chunk => {
        out += chunk;
        const lines = out.split("\n");
        out = lines.pop();
        for (const line of lines) handleWorkerLine(line, k);
      });
      child.stdout.on("end", () => {
        if (out) handleWorkerLine(out, k);
      });
      let err = "";
      child.stderr.on("data", d => {
        err = (err + d).slice(-4000);
        for (const line of String(d).split("\n")) {
          if (!/^warning:/i.test(line)) continue;
          if (suppressFlashWarning(line)) continue;
          if (warnings.has(line)) continue;
          warnings.add(line);
          log("worker %d %s", k, line);
          clearProgress();
          console.warn(line);
        }
      });
      child.on("error", e => {
        log("worker %d failed to start: %s", k, e.code || e.message);
        fail(new Error(`cannot run ${o.python} (set --python to the Qwen3-TTS venv python): ${e.message}`));
      });
      runs.push(
        new Promise(done =>
          child.on("close", (code, signal) => {
            log("worker %d closed: code %s, signal %s", k, code, signal);
            if (code !== 0) fail(new Error(`voice.py worker ${k} ${signal ? `killed by ${signal}` : `exited ${code}`}:\n${err}`));
            done();
          })
        )
      );
    }
  } catch (e) {
    fail(e);
  } finally {
    clearInterval(heartbeat);
    await Promise.all(runs);
    clearProgress();
    rmSync(dir, { recursive: true, force: true });
  }
  if (failure) throw failure;
  const left = todo.filter(([t, p]) => !existsSync(clipFile(o, t, p))).length;
  log("synthesis done in %dms, %d clips missing", Date.now() - t0, left);
  if (left) throw new Error(`${left} clips still missing after synthesis; rerun build (cached clips are kept)`);
  console.log(`synthesized in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

// Refuse before Python runs when the model download (skipped if the pinned snapshot is cached) and outputs would fill the disk.
export function checkSpace(models, { cache, env = process.env, ...options } = {}) {
  const hub = hfHubCache(env);
  const needs = models
    .filter(m => !modelCached(hub, m, CONFIG.engine.revisions?.[m]))
    .map(m => ({ path: hub, bytes: MODEL_SIZE, what: `${m} download` }));
  if (cache) needs.push({ path: cache, bytes: 256 * 1024 ** 2, what: "clip cache and encodes" });
  log("disk: hub %s, needs %o", hub, needs);
  ensureSpace(needs, options);
}

const readClip = (o, text, p) => new Float32Array(new Uint8Array(readFileSync(clipFile(o, text, p))).buffer);

function runDesign(o, p, seeds, out, format) {
  const args = [fileURLToPath(new URL("./voice.py", import.meta.url)), "design", p.id, `--seeds=${seeds}`, `--out=${out}`, `--format=${format}`, `--device=${o.device}`];
  if (o.threads) args.push(`--threads=${o.threads}`);
  log("design %s: seeds %s, format %s, out %s", p.id, seeds, format, out);
  const r = spawnSync(o.python, args, { stdio: "inherit" });
  log("design %s exited %s", p.id, r.error ? r.error.code || r.error.message : r.status);
  if (r.error) throw new Error(`cannot run ${o.python} (set --python to the Qwen3-TTS venv python): ${r.error.message}`);
  if (r.status) throw new Error(`voice.py design ${p.id} exited ${r.status}`);
}

// Regenerate reference clips from voice.json: stale personas by default, or the --personas list with --force.
// With --seeds, only audition: render one candidate per seed under --out and leave voices/ untouched.
function voices(o) {
  const want = o.personas ? new Set(o.personas.split(",").map(id => id.trim())) : null;
  const unknown = want ? [...want].filter(id => !CONFIG.personas.some(p => p.id === id)) : [];
  if (unknown.length) throw new Error(`unknown personas: ${unknown.join(", ")}`);
  if (o.seeds) {
    checkSpace([CONFIG.engine.designModel], { cache: o.out });
    for (const p of CONFIG.personas) if (!want || want.has(p.id)) runDesign(o, p, o.seeds, resolve(o.out), "wav");
    console.log(`auditions in ${resolve(o.out)}; set the chosen designSeed in voice.json, then run build`);
    return 0;
  }
  const todo = o.force
    ? CONFIG.personas.filter(p => !want || want.has(p.id))
    : staleVoices()
        .map(([p]) => p)
        .filter(p => !want || want.has(p.id));
  log("voices: %d to design (force %s)", todo.length, !!o.force);
  if (!todo.length) return 0;
  checkSpace([CONFIG.engine.designModel]);
  const tmp = mkdtempSync(join(process.env.TMPDIR || tmpdir(), "cracktro-voice-design-"));
  try {
    const index = readVoicesIndex();
    for (const p of todo) {
      console.log(`designing ${p.ref} from its description (seed ${p.designSeed})`);
      runDesign(o, p, String(p.designSeed), tmp, "flac");
      const file = REFS[p.id].file; // validated to stay under voices/
      mkdirSync(dirname(file), { recursive: true });
      renameSync(join(tmp, `${p.id}-${p.designSeed}.flac`), file);
      index[p.id] = { design: designKey(p), sha: sha256(readFileSync(file)) };
    }
    const ordered = Object.fromEntries(CONFIG.personas.filter(p => index[p.id]).map(p => [p.id, index[p.id]]));
    writeFileSync(VOICES_INDEX, `${JSON.stringify(ordered, null, 2)}\n`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  loadRefs();
  return 0;
}

async function build(o) {
  voices({ ...o, seeds: undefined, force: false, personas: undefined });
  const slides = loadSlides();
  const old = readTable();
  // A slide is current when the config, its caption hash and its file are unchanged.
  const want = o.slides ? new Set(o.slides.split(",").map(id => id.trim())) : null;
  const stale = slides.filter(s => (!want || want.has(s.id)) && (o.force || old.config !== FINGERPRINT || old.slides[s.id]?.[0] !== captionHash(s.captions) || !existsSync(voiceFile(s.id))));
  const table = { version: CONFIG.version, config: FINGERPRINT, slides: {} };
  if (old.config === FINGERPRINT) for (const s of slides) if (old.slides[s.id] && !stale.includes(s)) table.slides[s.id] = old.slides[s.id];
  log(() => ["build: %d slides; stale %o (force %s, table config %s, current %s)", slides.length, stale.map(s => s.id), !!o.force, old.config || "none", FINGERPRINT]);
  console.log(`config ${FINGERPRINT}; ${slides.length} slides, ${stale.length} to generate`);

  if (stale.length) {
    mkdirSync(VOICE_DIR, { recursive: true });
    const ffmpeg = ffmpegPath(o);
    await synthesize(o, stale);
    const { personas, timing, encode } = CONFIG;
    const rate = CONFIG.engine.sampleRate;
    const silence = s => new Float32Array(Math.round(s * rate));
    // trim leading/trailing near-silence the model adds, so pauses come only from timing
    const trim = a => {
      let i = 0,
        j = a.length;
      while (i < j && Math.abs(a[i]) < 0.002) i++;
      while (j > i && Math.abs(a[j - 1]) < 0.002) j--;
      return a.subarray(Math.max(0, i - Math.round(0.02 * rate)), Math.min(a.length, j + Math.round(0.05 * rate)));
    };
    for (const s of stale) {
      console.log(`assembling #${s.id}`);
      const t1 = Date.now();
      const parts = [silence(timing.lead)];
      for (const [turn, line] of s.captions.entries()) {
        if (turn) parts.push(silence(timing.turn));
        parts.push(trim(readClip(o, spoken(line), personas[turn % personas.length])));
      }
      parts.push(silence(timing.tail));
      const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
      let off = 0,
        sum = 0,
        n = 0,
        peak = 0;
      for (const p of parts) (all.set(p, off), (off += p.length));
      // one gain per slide: target RMS (dBFS) over speech, never past -1 dBFS peak, so every slide plays equally loud
      for (const x of all) if (Math.abs(x) > 0.01) ((sum += x * x), n++, (peak = Math.max(peak, Math.abs(x))));
      const gain = Math.min(10 ** (encode.loudness / 20) / Math.sqrt(sum / Math.max(1, n)), 10 ** (-1 / 20) / Math.max(peak, 1e-6));
      for (let i = 0; i < all.length; i++) all[i] *= gain;
      log("#%s: gain %s over %d turns", s.id, gain.toFixed(3), s.captions.length);
      const tmp = join(resolve(o.cache), `${s.id}.${process.pid}.wav`);
      writeFileSync(tmp, wav(all, rate));
      const out = voiceFile(s.id);
      execFileSync(ffmpeg, [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        tmp,
        "-ac",
        "1",
        "-c:a",
        encode.codec,
        "-b:a",
        encode.bitrate,
        "-vbr",
        "on",
        "-application",
        encode.application,
        "-compression_level",
        "10",
        "-map_metadata",
        "-1",
        "-fflags",
        "+bitexact",
        "-flags:a",
        "+bitexact",
        "-f",
        "webm",
        out,
      ]);
      rmSync(tmp);
      const duration = +(all.length / rate).toFixed(3);
      const decoded = decodedSeconds(ffmpeg, out);
      log("#%s: encoded in %dms, duration %ss, decoded %ss", s.id, Date.now() - t1, duration, decoded);
      if (!(Math.abs(decoded - duration) < 0.1)) throw new Error(`#${s.id}: encoded ${decoded}s, expected ${duration}s`);
      table.slides[s.id] = [captionHash(s.captions), duration];
      console.log(`#${s.id}: ${duration}s, ${(statSync(out).size / 1024).toFixed(0)} KiB`);
    }
  }
  // drop files of removed slides, write the table in deck order
  const ids = new Set(slides.map(s => s.id));
  if (existsSync(VOICE_DIR))
    for (const f of readdirSync(VOICE_DIR))
      if (f !== "index.js" && !(f.endsWith(".webm") && ids.has(f.slice(0, -5)))) {
        log("removing orphan %s", f);
        rmSync(join(VOICE_DIR, f));
      }
  const ordered = { version: table.version, config: table.config, slides: {} };
  for (const s of slides) if (table.slides[s.id]) ordered.slides[s.id] = table.slides[s.id];
  writeFileSync(
    TABLE,
    `// Generated by Cracktro tts/voice.mjs from slides.md Captions and voice.json; do not edit.\n// Synthetic speech: Qwen3-TTS (Apache-2.0). slides: id -> [caption hash, duration s] of voice/<id>.webm.\nwindow.CracktroVoice = ${JSON.stringify(ordered, null, 0).replace(/\],"/g, '],\n  "')};\n`
  );
  const problems = check(slides, ordered);
  log("build finished with %d stale problems", problems.length);
  problems.forEach(p => console.log(`stale: ${p}`));
  return problems.length ? 1 : 0;
}

if (isMain(import.meta.url)) {
  const { values: o, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      force: { type: "boolean", default: false },
      deps: { type: "string", default: join(process.env.TMPDIR || tmpdir(), "voicegen") },
      python: { type: "string" },
      device: { type: "string", default: "cpu" },
      cache: { type: "string", default: join(process.env.TMPDIR || tmpdir(), "cracktro-voice-cache") },
      ffmpeg: { type: "string" },
      jobs: { type: "string", default: String(Math.max(1, Math.min(3, Math.floor(availableParallelism() / 6)))) },
      threads: { type: "string" },
      slides: { type: "string" },
      personas: { type: "string" },
      seeds: { type: "string" },
      out: { type: "string", default: join(process.env.TMPDIR || tmpdir(), "cracktro-voice-design") },
    },
  });
  const cmd = positionals[0] || "check";
  try {
    if ((cmd === "build" || cmd === "voices") && (!o.python || !isAbsolute(o.python))) {
      throw new Error("set --python to the absolute path of a trusted Qwen3-TTS venv interpreter");
    }
    if (cmd === "check") {
      const problems = check();
      problems.forEach(p => console.log(p));
      const script = `'${fileURLToPath(import.meta.url).replace(/'/g, "'\\''")}'`;
      console.log(
        problems.length
          ? `${problems.length} voice problems; see ${new URL("../voice.md#setup-once-per-machine", import.meta.url).href}; run: HF_HOME="$TMPDIR/hf" node ${script} build --python "\${VOICE_VENV:?set VOICE_VENV to the existing trusted venv}/bin/python" --jobs 3`
          : "voice track in sync"
      );
      process.exitCode = problems.length ? 1 : 0;
    } else if (cmd === "build") process.exitCode = await build(o);
    else if (cmd === "voices") process.exitCode = voices(o);
    else throw new Error(`unknown command ${cmd}: use check, build or voices`);
  } catch (e) {
    if (e instanceof VoiceSkipped) {
      console.error(e.message);
      process.exit(SKIP_EXIT);
    }
    console.error(e.stack || e);
    process.exit(1);
  }
}
