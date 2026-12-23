#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { isMain } from "./is-main.mjs";
import { compileSoundtrack, createSoundtrack, soundtrackPlan } from "./engine/soundtrack.js";

export const HELP = `Usage: node <skill-dir>/soundtrack-grade.mjs <score.json> [options]

Minimum-quality gate for a Cracktro soundtrack. score.json holds the plain data
passed as CracktroDeck.synth({ soundtrack }) (or the whole synth definition).
Validates with the engine, simulates each slide offline, then lists the
listening review a person must still complete. Never judges taste.

  --slides <file>  JSON [{ id, group, steps, speech, quiet, dwell }] (or { slides })
  --dwell <s>      Simulated hold per slide in seconds (default: 60)
  --json           Print the full report as JSON
  --help           Show help

Exit 0: no objective failure (silent, or listening review pending); 1: failures;
2: unreadable input or tool error. See soundtrack-grade.md.
`;

export const DEFAULTS = { dwell: 60, maxSources: 24, maxGain: .25, warnGain: .12, speechOnsets: 30 };
const neutral = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1 };
const bright = new Set(["chip", "glass", "bell", "pulse", "pluck", "mechanical", "tambour"]);
const entries = o => Object.entries(o ?? {});

function scopes(score) {
  const out = [["deck", score.layers]];
  for (const [k, v] of entries(score.bands)) out.push([`band:${k}`, v]);
  for (const [k, v] of entries(score.slides)) if (v) out.push([`slide:${k}`, v]);
  return out;
}

function layersFor(score, slide) {
  if (score.slides?.[slide.id] === false) return [];
  return [["deck", score.layers], [`band:${slide.group}`, score.bands?.[slide.group]],
    [`slide:${slide.id}`, score.slides?.[slide.id]]].flatMap(([scope, rows]) =>
    entries(rows).map(([name, row]) => ({ id: `${scope}:${name}`, scope, row })));
}

function peakGain(row) {
  const binding = row.bind?.gain;
  const base = row.gain ?? .025;
  if (!binding) return base;
  return Math.max(...binding.range, binding.ambient ? base : 0);
}

function stress(score, slide, layers, dwell) {
  const spans = new Map(), cues = new Map();
  let sweep = false;
  for (const { row } of layers) {
    for (const [param, b] of entries(row.bind)) {
      if (param === "gain" || param === "intensity") sweep = true;
      const key = b.ambient ? `${b.ambient}.${b.component}` : b.source;
      const [lo, hi] = b.input ?? [0, 1];
      const prev = spans.get(key);
      spans.set(key, prev ? [Math.min(prev[0], lo), Math.max(prev[1], hi)] : [lo, hi]);
    }
    if (row.cue?.source) cues.set(row.cue.source, row.cue);
  }
  // Share each input across layers. Opposite fades may overlap only in the middle.
  const visits = (sweep ? [0, .5, 1] : [1]).map(fraction => {
    const sample = new Map();
    for (const [key, [lo, hi]] of spans) sample.set(key, lo * (1 - fraction) + hi * fraction);
    return simulate(score, slide, dwell, sample, cues);
  });
  const first = Math.min(...visits.map(v => v.firstOnsetSeconds ?? Infinity));
  return {
    onsets: Math.max(...visits.map(v => v.onsets)),
    onsetsPerMinute: Math.max(...visits.map(v => v.onsetsPerMinute)),
    peakSources: Math.max(...visits.map(v => v.peakSources)),
    voiceLimitHit: visits.some(v => v.voiceLimitHit),
    ...(first < Infinity && { firstOnsetSeconds: first }),
  };
}

function simulate(score, slide, dwell, sample, cues) {
  let tick = 0;
  const value = key => {
    const cue = cues.get(key);
    if (cue) return tick % 2 ? cue.above + 1 : cue.above - (cue.hysteresis ?? .05) - 1;
    return sample.get(key);
  };
  const values = new Proxy({}, { get: (_, key) => value(key) });
  const ambient = new Proxy({}, { get: (_, id) => new Proxy({}, { get: (_, c) => sample.get(`${id}.${c}`) }) });
  const state = { time: 0, step: 0, frame: undefined };
  const active = new Set(), onsets = new Set();
  let peak = 0, first = Infinity;
  function onset(at) {
    if (at >= dwell) return; // Lookahead can queue an attack beyond the visit.
    first = Math.min(first, at);
    onsets.add(at.toFixed(3));
  }
  const param = () => ({ setTargetAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} });
  const node = () => ({
    frequency: param(), gain: param(), pan: param(), playbackRate: param(), connect() {}, disconnect() {},
    start(at) { this.at = at; active.add(this); },
    stop(at) {
      this.end = at;
      // Articulated voices schedule a stop; sustains stop only at teardown.
      if (!kit.muted) onset(this.at);
    },
  });
  const ac = { state: "running", currentTime: 0, sampleRate: 64, createGain: node, createOscillator: node,
    createStereoPanner: node, createBiquadFilter: node,
    createBuffer: (_, n, rate) => ({ duration: n / rate, getChannelData: () => new Float32Array(n) }),
    createBufferSource: node };
  const kit = { ac, style: {}, dry: node(), hz: n => n, env() {}, osc(type, pitch, at, dur) {
    const src = node();
    src.start(at);
    src.stop(at + dur);
    return src;
  } };
  const player = createSoundtrack(score, kit, () => state);
  player.enter(slide, 0);
  const steps = Math.max(0, slide.steps ?? 0);
  for (; tick * .025 <= dwell; tick++) {
    const time = tick * .025;
    ac.currentTime = time;
    state.time = time;
    state.step = Math.min(steps, Math.floor(time / 2));
    state.frame = { t: time, ambientTime: time, beat: 1e9, row: 1e9, values, ambient };
    for (const src of active) if (src.end <= time) {
      active.delete(src);
      src.onended?.();
    }
    player.refresh();
    peak = Math.max(peak, active.size);
  }
  kit.muted = true;
  player.refresh();
  return { onsets: onsets.size, ...(onsets.size && { firstOnsetSeconds: +first.toFixed(3) }),
    onsetsPerMinute: +(onsets.size * 60 / dwell).toFixed(1), peakSources: peak,
    voiceLimitHit: player.voiceLimitHit };
}

/** Grade plain soundtrack data. Returns { verdict, failures, warnings, slides, review }. */
export function gradeSoundtrack(input, { slides, ...options } = {}) {
  const o = { ...DEFAULTS, ...options };
  const duration = d => Number.isFinite(d) && d > 0 && d <= 3600;
  if (!duration(o.dwell) || slides?.some(s => s.dwell !== undefined && !duration(s.dwell)))
    throw new RangeError("Expected dwell in (0, 3600] seconds");
  const failures = [], warnings = [];
  const fail = (rule, at, message) => failures.push({ rule, at, message });
  const warn = (rule, at, message) => warnings.push({ rule, at, message });
  const synth = input && typeof input === "object" && "soundtrack" in input ? input : undefined;
  const score = synth ? synth.soundtrack : input;
  const result = (verdict, extra = {}) => ({ verdict, ok: !failures.length, failures, warnings, slides: [], review: [], ...extra });
  if (score === undefined || score === null || score === false) return result("silent");
  try {
    compileSoundtrack(score);
  } catch (e) {
    fail("contract", e.message.replace(/^Invalid soundtrack: /, ""), e.message);
    return result("fail");
  }
  if (synth?.music) warn("double-score", "music", "Both a music theme and a soundtrack are declared; do not double-score a band.");

  const used = new Set();
  for (const [scope, rows] of scopes(score)) for (const [name, row] of entries(rows)) {
    const at = `${scope}:${name}`;
    for (const m of [row.motif ?? []].flat()) used.add(m);
    for (const [param, b] of entries(row.bind)) {
      const n = neutral[b.component];
      const [lo, hi] = b.input ?? [0, 1];
      if (b.ambient && n !== undefined && !(lo < n && n < hi))
        warn("neutral-pose", `${at}.bind.${param}`, `input [${lo}, ${hi}] does not straddle the neutral ${b.component} ${n}; the mapping saturates.`);
    }
    const varied = (row.probability ?? 1) < 1 || [row.motif].flat().length > 1 || row.bind?.intensity;
    if (scope !== "deck" && !scope.startsWith("band:")) continue;
    if (!row.cue && !["pad", "air", "drone", "kick", "bass", "mechanical", "tambour"].includes(row.instrument) && (row.everyBars ?? 1) * 240 / (score.bpm ?? 120) <= 8 && !varied)
      warn("short-loop", at, "An unvaried phrase repeats every 8 s or less across slides; add rests, probability or alternatives.");
  }
  for (const m of Object.keys(score.motifs ?? {})) if (!used.has(m)) warn("unused", `motifs.${m}`, "Motif is never played.");
  const tune = entries(score.layers).some(([, row]) => row.motif && !["bass", "tambour"].includes(row.instrument) &&
    (row.gain ?? .025) > 0 && (row.probability ?? 1) === 1 && !row.bind?.gain && !row.bind?.intensity &&
    [row.motif].flat().every(name => new Set(score.motifs[name].degrees.filter(n => n !== null)).size >= 2));
  if (!tune) warn("no-tune", "layers", "No reliable deck melody. Give a repeating lead a pitched motif independent of slide state, bindings and probability.");

  const review = [
    ["silent-control", "Traverse silently first: controls, captions, narration, reduced motion, reading view, embed, capture and PDF keep every distinction."],
    ["opt-in", "Nothing sounds before interaction or explicit opt-in; mute, music: false and a zero-volume skin stop the score."],
    ["speech", "Words stay intelligible over the ducked bed with recorded voice or speech; a live speaker has a manual mix."],
    ["transitions", "Jump between bands and back mid-phrase. The tune keeps time without restarts, clicks or stuck notes."],
    ["actions", "Step, reverse and operate controls. Each action gets one distinct response without interrupting the tune."],
    ["dwell", "Hold through several loop seams. The hook stays recognizable, the answers change and the groove never runs out."],
    ["devices", "Balance holds on headphones, a mono laptop speaker and the room."],
  ];
  const bindings = scopes(score).flatMap(([scope, rows]) => entries(rows).flatMap(([name, row]) =>
    entries(row.bind).map(([p, b]) => `${scope}:${name}.${p} <- ${b.ambient ? `${b.ambient}.${b.component}` : b.source}`)));
  if (bindings.length) review.push(["bindings", `Each input really moves its layer, and a missing input stays acceptable: ${bindings.join("; ")}.`]);
  const cueList = scopes(score).flatMap(([scope, rows]) => entries(rows).filter(([, r]) => r.cue).map(([n]) => `${scope}:${n}`));
  if (cueList.length) review.push(["cues", `Each cue marks a real transition, not correctness or severity: ${cueList.join(", ")}.`]);

  const deck = slides ?? Object.keys(score.slides ?? {}).map(id => ({ id }))
    .concat(Object.keys(score.bands ?? {}).map(group => ({ id: `(band ${group})`, group })), [{ id: "(deck)" }]);
  if (slides) {
    const ids = new Set(slides.map(s => s.id)), groups = new Set(slides.map(s => s.group));
    for (const id of Object.keys(score.slides ?? {})) if (!ids.has(id)) fail("dead-scope", `slides.${id}`, "No slide has this id; it never plays.");
    for (const g of Object.keys(score.bands ?? {})) if (!groups.has(g)) fail("dead-scope", `bands.${g}`, "No slide has this group; it never plays.");
    for (const s of slides) for (const [name, row] of entries(score.slides?.[s.id]))
      if (row.cue?.step > (s.steps ?? 0)) fail("dead-cue", `slide:${s.id}:${name}.cue`, `Step ${row.cue.step} never happens; the slide has ${s.steps ?? 0} steps.`);
  } else warn("no-manifest", "slides", "Without --slides, ids, groups, steps, speech and quiet slides are not checked.");

  const report = [];
  for (const slide of deck) {
    const layers = layersFor(score, slide);
    const at = `slide ${slide.id}`;
    const gain = +layers.reduce((sum, l) => sum + peakGain(l.row), 0).toFixed(4);
    const row = { id: slide.id, layers: layers.length, gain, onsets: 0, onsetsPerMinute: 0, peakSources: 0, voiceLimitHit: false };
    report.push(row);
    if (slide.quiet && layers.length)
      fail("quiet", at, `Marked for an explicit rest but plays ${layers.map(l => l.id).join(", ")}; use slides["${slide.id}"]: false.`);
    if (!layers.length) continue;
    const dwell = slide.dwell ?? o.dwell;
    Object.assign(row, stress(score, slide, layers, dwell));
    const motifs = new Set(layers.filter(l => l.row.motif && l.row.instrument !== "tambour").map(l => l.id));
    if (motifs.size && !soundtrackPlan(score, slide, { seconds: Math.min(dwell, 2) }).some(e => motifs.has(e.layer)))
      warn("late-melody", at, "No motif starts in the opening two seconds. Start the lead on the first beat; keep probability for accents.");
    if (gain > o.maxGain) fail("headroom", at, `Peak layer gains sum to ${gain} (> ${o.maxGain}); lower gains or drop layers.`);
    else if (gain > o.warnGain) warn("headroom", at, `Peak layer gains sum to ${gain} (> ${o.warnGain}); audition for masking.`);
    if (row.voiceLimitHit)
      fail("voices", at, `The 32-source limit blocked an attack; peak admitted sources: ${row.peakSources}.`);
    else if (row.peakSources > o.maxSources)
      fail("voices", at, `${row.peakSources} simultaneous sources (> ${o.maxSources} of the 32 budget); chords may drop.`);
    if (slide.speech && row.onsetsPerMinute > o.speechOnsets && layers.some(l => bright.has(l.row.instrument)))
      warn("speech-density", at, `${row.onsetsPerMinute} articulated onsets/min under speech (> ${o.speechOnsets}); check the ducked mix for masking.`);
  }
  return result(failures.length ? "fail" : "needs-listening",
    { slides: report, review: review.map(([id, check]) => ({ id, check, status: "pending" })) });
}

function print(r, log = console.log) {
  log(`Soundtrack grade: ${r.verdict}`);
  for (const f of r.failures) log(`FAIL ${f.rule} ${f.at}: ${f.message}`);
  for (const w of r.warnings) log(`warn ${w.rule} ${w.at}: ${w.message}`);
  for (const s of r.slides) {
    const attack = s.onsets ? `, first attack at ${s.firstOnsetSeconds} s` : "";
    log(`  ${s.id}: ${s.layers} layers, gain ${s.gain}, ${s.onsetsPerMinute} onsets/min${attack}, peak ${s.peakSources} sources`);
  }
  if (r.verdict === "silent") log("Intentional silence: no listening review required beyond the silent traversal.");
  else if (r.review.length) {
    log("Listening review (a person must confirm; automation cannot):");
    for (const c of r.review) log(`  [ ] ${c.id}: ${c.check}`);
  }
}

if (isMain(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: {
      slides: { type: "string" }, dwell: { type: "string" }, json: { type: "boolean" }, help: { type: "boolean" } } });
    if (values.help || !positionals[0]) {
      process.stdout.write(HELP);
      process.exit(values.help ? 0 : 2);
    }
    const read = async f => JSON.parse(await readFile(f, "utf8"));
    const manifest = values.slides && await read(values.slides);
    const dwell = values.dwell === undefined ? DEFAULTS.dwell : Number(values.dwell);
    if (!(dwell > 0)) throw new Error("--dwell must be a positive number of seconds");
    const r = gradeSoundtrack(await read(positionals[0]),
      { slides: manifest && (Array.isArray(manifest) ? manifest : manifest.slides), dwell });
    if (values.json) console.log(JSON.stringify(r, null, 2));
    else print(r);
    process.exit(r.ok ? 0 : 1);
  } catch (e) {
    console.error(`soundtrack-grade: ${e.message}`);
    process.exit(2);
  }
}
