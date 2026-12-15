#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { accessSync, constants, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { findLayoutRoot, loadLayout } from "../build/layout.js";
import { captionHash, loadSlides as loadDeckSlides } from "../build/slides.js";
import { readVoiceFingerprint } from "../build/voiceFingerprint.js";
import createDebug from "../debug.mjs";
import { voiceDeps, voiceHome } from "./bootstrap.mjs";
import { GB, SKIP_EXIT, VoiceSkipped, ensureSpace } from "./disk.mjs";
import { synthesizeWebGpu, WebGpuUnavailable } from "./webgpu.mjs";

const log = createDebug("cracktro:voice");
const shellQuote = value => `'${value.replaceAll("'", "'\\''")}'`;
const script = shellQuote(fileURLToPath(import.meta.url));
const root = findLayoutRoot(process.cwd()) || process.cwd();
const layout = loadLayout(root);
const voiceDir = layout.voice;
const tableFile = join(voiceDir, "index.js");
const { config, fingerprint } = readVoiceFingerprint();
const loadSlides = () => loadDeckSlides(layout.slides);

export const voiceFile = id => join(voiceDir, `${id}.webm`);

export function readTable(file = tableFile) {
  if (!existsSync(file)) return { version: config.version, config: "", slides: {} };
  const m = /^(?:\s*\/\/[^\n]*\n)*\s*window\.CracktroVoice\s*=\s*([\s\S]*?);?\s*$/.exec(readFileSync(file, "utf8"));
  try {
    if (!m) throw new Error("expected window.CracktroVoice = {...};");
    return JSON.parse(m[1]);
  } catch (error) {
    throw new Error(`${file}: not a generated voice table: ${error.message}`, { cause: error });
  }
}

function orphans(slides) {
  const files = new Set(["index.js", ...slides.map(s => `${s.id}.webm`)]);
  return existsSync(voiceDir) ? readdirSync(voiceDir).filter(file => !files.has(file)) : [];
}

export function check(slides = loadSlides(), table = readTable()) {
  const problems = [];
  if (table.config !== fingerprint) problems.push(`voice.json changed (table ${table.config || "none"}, config ${fingerprint}): rebuild every slide`);
  const ids = new Set(slides.map(s => s.id));
  for (const s of slides) {
    const e = table.slides[s.id];
    if (!e) problems.push(`#${s.id}: no voice file in the table`);
    else if (e[0] !== captionHash(s.captions)) problems.push(`#${s.id}: captions changed since its voice was generated`);
    else if (!existsSync(voiceFile(s.id))) problems.push(`#${s.id}: missing voice/${s.id}.webm`);
    else if (!(e[1] > 0)) problems.push(`#${s.id}: bad duration ${e[1]}`);
  }
  for (const id of Object.keys(table.slides)) if (!ids.has(id)) problems.push(`#${id}: entry for a removed slide`);
  for (const file of orphans(slides)) problems.push(`voice/${file}: orphan file`);
  return problems;
}

export function spoken(text, lexicon = config.lexicon) {
  const keys = Object.keys(lexicon).sort((a, b) => b.length - a.length);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(`(?<![\\w-])(?:${keys.map(esc).join("|")})(?![\\w-])`, "g"), m => lexicon[m]);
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

function decodedSeconds(ffmpeg, file) {
  const { stderr, error } = spawnSync(ffmpeg, ["-hide_banner", "-stats", "-i", file, "-f", "null", "-"], { encoding: "utf8" });
  if (error) throw error;
  const m = [...String(stderr).matchAll(/time=(\d+):(\d+):([\d.]+)/g)].pop();
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : NaN;
}

function ffmpegPath(options) {
  if (options.ffmpeg) return options.ffmpeg;
  const ffmpeg = join(resolve(options.deps), "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
  try {
    accessSync(ffmpeg, constants.X_OK);
    return ffmpeg;
  } catch (error) {
    const setup = shellQuote(fileURLToPath(new URL("./bootstrap.mjs", import.meta.url)));
    throw new Error(`Missing voice tools in ${options.deps}; first run: node ${setup}`, { cause: error });
  }
}

const { engine, personas, timing, encode } = config;

function turns(slide, cache) {
  return slide.captions.map((line, turn) => {
    const text = spoken(line);
    const voice = personas[turn % personas.length].voice;
    if (!/^[ab][fm]_[a-z]+$/.test(voice)) throw new Error(`Unsupported Kokoro voice ID: ${voice}`);
    const key = createHash("sha256").update(JSON.stringify([engine, voice, text])).digest("hex");
    return { text, voice, file: join(cache, `${key}.f32`), label: `#${slide.id}` };
  });
}

export function formatProgress({ done, total, elapsedMs, active }) {
  const percent = total ? Math.round((done / total) * 100) : 100;
  const rate = elapsedMs > 0 && done > 0 ? (done * 60_000) / elapsedMs : 0;
  const remaining = rate ? Math.max(0, Math.round(((total - done) / rate) * 60)) : 0;
  const h = Math.floor(remaining / 3600), m = Math.floor((remaining % 3600) / 60), s = remaining % 60;
  const eta = !rate ? "calculating" : h ? `${h}h${m}m` : m ? `${m}m${s}s` : `${s}s`;
  return `[${done}/${total}] ${percent}% · ${rate ? `${rate.toFixed(1)} turns/min` : "calculating rate"} · ETA ${eta} · ${active}`;
}

async function synthesize(options, wanted) {
  const cache = resolve(options.cache);
  const modelCache = join(voiceHome(), "models");
  const unique = new Map(wanted.map(turn => [turn.file, turn]));
  const clips = [...unique.values()].filter(turn => !existsSync(turn.file));
  console.log(`${unique.size - clips.length} turns cached, ${clips.length} to synthesize`);
  if (!clips.length) return;
  const modelFile = join(modelCache, engine.revision, "onnx", "model.onnx");
  ensureSpace([
    { path: modelCache, bytes: existsSync(modelFile) ? 0 : 512 * 1024 ** 2, what: "Kokoro model cache" },
    { path: cache, bytes: Math.max(0.25 * GB, clips.length * 60 * engine.sampleRate * 4), what: "clip cache and encodes" },
  ]);
  mkdirSync(cache, { recursive: true, mode: 0o700 });
  let start;
  let done = 0;
  await synthesizeWebGpu({
    engine, clips: clips.map(({ text, voice }) => ({ text, voice })), deps: resolve(options.deps),
    modelCache, chromePath: options.chrome, onReady: () => { start = Date.now(); },
    onClip: (clip, samples) => {
      const { file, label } = clips[done];
      if (clip.text !== clips[done].text || clip.voice !== clips[done].voice) throw new Error("WebGPU returned clips out of order");
      const temp = `${file}.${randomUUID()}.part`;
      try {
        writeFileSync(temp, samples, { flag: "wx", mode: 0o600 });
        renameSync(temp, file);
      } finally {
        rmSync(temp, { force: true });
      }
      const progress = formatProgress({ done: ++done, total: clips.length, elapsedMs: Date.now() - start, active: label });
      if (process.stdout.isTTY && done < clips.length) process.stdout.write(`\r\x1b[2K${progress}`);
      else console.log(`${process.stdout.isTTY ? "\r\x1b[2K" : ""}${progress}`);
    },
  });
}

function assemble(slide, options, ffmpeg, wanted) {
  const rate = engine.sampleRate;
  const silence = seconds => new Float32Array(Math.round(seconds * rate));
  const parts = [silence(timing.lead)];
  for (const [turn, { file }] of wanted.entries()) {
    if (turn) parts.push(silence(timing.turn));
    const audio = new Float32Array(new Uint8Array(readFileSync(file)).buffer);
    let start = 0, end = audio.length;
    while (start < end && Math.abs(audio[start]) < 0.002) start++;
    while (end > start && Math.abs(audio[end - 1]) < 0.002) end--;
    parts.push(audio.subarray(Math.max(0, start - Math.round(0.02 * rate)), Math.min(audio.length, end + Math.round(0.05 * rate))));
  }
  parts.push(silence(timing.tail));
  const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let off = 0, sum = 0, n = 0, peak = 0;
  for (const p of parts) {
    all.set(p, off);
    off += p.length;
  }
  for (const x of all) if (Math.abs(x) > 0.01) {
    sum += x * x;
    n++;
    peak = Math.max(peak, Math.abs(x));
  }
  const gain = Math.min(10 ** (encode.loudness / 20) / Math.sqrt(sum / Math.max(1, n)), 10 ** (-1 / 20) / Math.max(peak, 1e-6));
  for (let i = 0; i < all.length; i++) all[i] *= gain;
  const temp = join(resolve(options.cache), `${slide.id}.${randomUUID()}.wav`);
  const out = voiceFile(slide.id);
  try {
    writeFileSync(temp, wav(all, rate), { flag: "wx", mode: 0o600 });
    execFileSync(ffmpeg, [
      "-hide_banner", "-loglevel", "error", "-y", "-i", temp, "-ac", "1",
      "-c:a", encode.codec, "-b:a", encode.bitrate, "-vbr", "on", "-application", encode.application,
      "-compression_level", "10", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", "-f", "webm", out,
    ]);
  } finally {
    rmSync(temp, { force: true });
  }
  const duration = +(all.length / rate).toFixed(3);
  const decoded = decodedSeconds(ffmpeg, out);
  if (!(Math.abs(decoded - duration) < 0.1)) throw new Error(`#${slide.id}: encoded ${decoded}s, expected ${duration}s`);
  console.log(`#${slide.id}: ${duration}s, ${(statSync(out).size / 1024).toFixed(0)} KiB`);
  return [captionHash(slide.captions), duration];
}

async function build(options) {
  const slides = loadSlides();
  const old = readTable();
  const want = options.slides && new Set(options.slides.split(",").map(id => id.trim()));
  const unknown = want ? [...want].filter(id => !slides.some(s => s.id === id)) : [];
  if (unknown.length) throw new Error(`Unknown slides: ${unknown.join(", ")}`);
  const stale = slides.filter(s => (!want || want.has(s.id)) &&
    (options.force || old.config !== fingerprint || old.slides[s.id]?.[0] !== captionHash(s.captions) || !existsSync(voiceFile(s.id))));
  const table = { version: config.version, config: fingerprint, slides: {} };
  const rebuilt = new Map();
  console.log(`config ${fingerprint}; ${slides.length} slides, ${stale.length} to generate`);
  if (stale.length) {
    const ffmpeg = ffmpegPath(options);
    const wanted = stale.map(slide => turns(slide, resolve(options.cache)));
    await synthesize(options, wanted.flat());
    mkdirSync(resolve(options.cache), { recursive: true, mode: 0o700 });
    mkdirSync(voiceDir, { recursive: true });
    for (const [i, slide] of stale.entries()) rebuilt.set(slide.id, assemble(slide, options, ffmpeg, wanted[i]));
  }
  for (const slide of slides) {
    const entry = rebuilt.get(slide.id) || (old.config === fingerprint && old.slides[slide.id]);
    if (entry) table.slides[slide.id] = entry;
  }
  for (const file of orphans(slides)) rmSync(join(voiceDir, file));
  mkdirSync(dirname(tableFile), { recursive: true });
  writeFileSync(tableFile, `// Generated by Cracktro tts/voice.mjs from slides.md Captions and voice.json; do not edit.\n` +
    `// Synthetic speech: Kokoro-82M (Apache-2.0). slides: id -> [caption hash, duration s] of voice/<id>.webm.\n` +
    `window.CracktroVoice = ${JSON.stringify(table).replace(/\],"/g, '],\n  "')};\n`);
  const problems = check(slides, table);
  log("build finished with %d stale problems", problems.length);
  problems.forEach(p => console.log(`stale: ${p}`));
  return problems.length ? 1 : 0;
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  try {
    const { values, positionals } = parseArgs({
      args, allowPositionals: true,
      options: {
        force: { type: "boolean" },
        deps: { type: "string", default: voiceDeps() },
        cache: { type: "string", default: join(voiceHome(), "clips") },
        ffmpeg: { type: "string" },
        chrome: { type: "string" },
        slides: { type: "string" },
      },
    });
    const command = positionals[0] || "check";
    if (command === "check") {
      const problems = check();
      problems.forEach(p => console.log(p));
      console.log(problems.length
        ? `${problems.length} voice problems; see ${new URL("../voice.md#setup-shared-across-local-decks", import.meta.url).href}; run: node ${script} build`
        : "voice track in sync");
      process.exitCode = problems.length ? 1 : 0;
    } else if (command === "build") process.exitCode = await build(values);
    else throw new Error(`Unknown command ${command}: use check or build`);
  } catch (error) {
    console.error(error.message);
    if (error instanceof WebGpuUnavailable) {
      const chrome = process.env.CHROME_PATH ? `CHROME_PATH=${shellQuote(process.env.CHROME_PATH)} ` : "";
      console.error(`Run the same voice command in a terminal with GPU access:\ncd ${shellQuote(process.cwd())} && ${chrome}node ${[script, ...args.map(shellQuote)].join(" ")}`);
    }
    process.exitCode = error instanceof VoiceSkipped ? SKIP_EXIT : 1;
  }
}
