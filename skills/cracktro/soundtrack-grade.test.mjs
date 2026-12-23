import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { gradeSoundtrack } from "./soundtrack-grade.mjs";

const bed = { instrument: "pad", notes: [50, 57], gain: .02 };
const rules = r => [...r.failures, ...r.warnings].map(f => `${f.rule} ${f.at}`);

test("a groove needs a deck melody, not just percussion, a gated hook or a local cue", () => {
  const motifs = { riff: { degrees: [8, 12, null, 10] }, reply: { degrees: [12, 10, 9, 8] } };
  const lead = { instrument: "chip", motif: ["riff", "reply"] };
  const grade = part => gradeSoundtrack({ motifs, layers: {
    beat: { instrument: "kick", everyBars: .5 }, bass: { instrument: "bass", motif: "riff" }, part,
  } }, { slides: [{ id: "one" }], dwell: 10 });
  assert.deepEqual(rules(grade(lead)), []);
  assert.deepEqual(rules(grade({ ...lead, probability: .9 })), ["no-tune layers"]);
  assert.deepEqual(rules(grade({ ...lead, gain: 0 })), ["no-tune layers"]);
  const call = { instrument: "tambour", motif: "call" };
  motifs.call = { degrees: [2, 1, 1, 2] };
  assert.deepEqual(rules(grade(call)).filter(r => !r.startsWith("unused")), ["no-tune layers"]);
});

test("drum strokes finish, so a long march never fills the source budget", () => {
  const march = { instrument: "tambour", motif: "march", beats: .5, gain: .04 };
  const r = gradeSoundtrack({ bpm: 100, motifs: { march: { degrees: [3, 1, 2, 1, 5, null, 4, 1] } }, layers: { march } }, { slides: [{ id: "one" }], dwell: 40 });
  assert.deepEqual(r.failures, []);
  assert.ok(r.slides[0].peakSources <= 4, `peak ${r.slides[0].peakSources}`);
});

test("intentional silence passes without a listening review", () => {
  for (const score of [undefined, null, { soundtrack: false }, { soundtrack: undefined, music: false }])
    assert.deepEqual({ ...gradeSoundtrack(score), slides: undefined }, { verdict: "silent", ok: true, failures: [], warnings: [], slides: undefined, review: [] });
});

test("the engine's own contract rejects a declaration before any measurement", () => {
  const r = gradeSoundtrack({ slides: { one: { a: { ...bed, everyBars: 2 } } } });
  assert.equal(r.verdict, "fail");
  assert.deepEqual(rules(r), ["contract slide:one:a"]);
});

test("a manifest exposes dead scopes, unreachable cues and sound on quiet slides", () => {
  const r = gradeSoundtrack({
    layers: { bed },
    bands: { lab: { air: { instrument: "air", gain: .01 } }, gone: { air: { instrument: "air" } } },
    slides: { typo: { a: bed }, code: false, proof: {}, intro: { hit: { instrument: "pluck", notes: [62], cue: { step: 3 } } } },
  }, { slides: [{ id: "intro", group: "lab", steps: 2 }, { id: "code", quiet: true }, { id: "proof", quiet: true }], dwell: 30 });
  assert.equal(r.verdict, "fail");
  assert.deepEqual(rules(r), ["dead-scope slides.typo", "dead-scope bands.gone", "dead-cue slide:intro:hit.cue", "quiet slide proof", "no-tune layers"]);
  assert.deepEqual(r.slides.find(s => s.id === "code"), { id: "code", layers: 0, gain: 0, onsets: 0, onsetsPerMinute: 0, peakSources: 0, voiceLimitHit: false });
});

test("a rejected chord fails even when the admitted sources stay inside the grading budget", () => {
  const chord = { instrument: "bell", notes: [45, 50, 57, 62, 67, 69, 74, 78], everyBars: 5 };
  const grade = layers => gradeSoundtrack({ layers }, { slides: [{ id: "start" }], dwell: 5 });
  assert.equal(grade({ a: chord }).ok, true);
  const crowded = grade({ a: chord, b: chord });
  assert.equal(crowded.slides[0].peakSources, 24);
  assert.deepEqual(rules(crowded), ["voices slide start", "no-tune layers"]);
  assert.match(crowded.failures[0].message, /blocked an attack/);
});

test("a reversed gain cannot hide a dropped chord or double-count the two stress visits", () => {
  const bell = { instrument: "bell", notes: [45, 50, 57, 62, 67, 69, 74, 78], everyBars: 5,
    bind: { gain: { source: "--wait", input: [15, 55], range: [.025, 0] } } };
  const other = { ...bell, bind: { gain: { source: "--wait", input: [55, 95], range: [0, .025] } } };
  const grade = b => gradeSoundtrack({ slides: { lab: { a: bell, b } } }, { slides: [{ id: "lab" }], dwell: 5 });
  const crowded = grade(bell);
  assert.deepEqual(rules(crowded), ["voices slide lab", "no-tune layers"]);
  assert.equal(crowded.slides[0].firstOnsetSeconds, .04);
  const alternating = grade(other);
  assert.deepEqual(rules(alternating), ["no-tune layers"]);
  assert.equal(alternating.slides[0].onsets, 1);
  assert.equal(alternating.slides[0].peakSources, 24);
  const crossfade = grade({ ...other, bind: { gain: { source: "--wait", input: [15, 55], range: [0, .025] } } });
  assert.deepEqual(rules(crossfade), ["voices slide lab", "no-tune layers"]);
});

test("scalar gain bindings replace the base gain; missing ambient poses can still play it", () => {
  const layer = { ...bed, gain: .09, bind: { gain: { source: "--signal", range: [.016, .001] } } };
  const grade = row => gradeSoundtrack({ layers: { a: row, b: row, c: row } }, { slides: [{ id: "walk" }], dwell: 1 });
  const scalar = grade(layer);
  assert.deepEqual(rules(scalar), ["no-tune layers"]);
  assert.equal(scalar.slides[0].gain, .048);
  const pose = grade({ ...layer, bind: { gain: { ambient: "beam", component: "x", input: [-1, 1], range: [.016, .001] } } });
  assert.deepEqual(rules(pose), ["headroom slide walk", "no-tune layers"]);
  assert.equal(pose.slides[0].gain, .27);
});

test("stress simulation fails a crowded, hot mix and warns on busy speech and saturated poses", () => {
  const busy = { instrument: "bell", notes: [60, 64, 67], everyBars: .25, gain: .1 };
  const r = gradeSoundtrack({ bpm: 240, slides: { talk: { busy, more: { ...busy, notes: [72] }, bed: { ...bed, bind: {
    cutoff: { ambient: "core", component: "scale", range: [400, 900] },
    gain: { source: "--energy", range: [.01, .1] } } } } } }, { slides: [{ id: "talk", speech: true }], dwell: 60 });
  assert.deepEqual(rules(r), ["headroom slide talk", "voices slide talk", "neutral-pose slide:talk:bed.bind.cutoff", "no-tune layers", "speech-density slide talk"]);
  const talk = r.slides[0];
  assert.equal(talk.gain, .3);
  assert.ok(talk.peakSources > 24 && talk.peakSources <= 32);
  assert.ok(talk.onsetsPerMinute > 100);
  assert.match(r.review.find(c => c.id === "bindings").check, /core\.scale.*--energy|--energy.*core\.scale/);
});

test("a sparse varied score passes objectively but still needs listening; short identical loops warn", () => {
  const score = { seed: 7, bpm: 72, motifs: { q: { degrees: [1, null, 5] }, a: { degrees: [5, null, 1] }, spare: { degrees: [1] } },
    bands: { lab: { room: { instrument: "air", gain: .012 }, tick: { instrument: "pulse", notes: [62], everyBars: 1 } } },
    slides: { intro: { idea: { instrument: "glass", motif: ["q", "a"], everyBars: 4, probability: .5 } } } };
  const r = gradeSoundtrack(score, { slides: [{ id: "intro", group: "lab", speech: true }], dwell: 120 });
  assert.equal(r.ok, true);
  assert.equal(r.verdict, "needs-listening");
  assert.deepEqual(rules(r), ["short-loop band:lab:tick", "unused motifs.spare", "no-tune layers", "late-melody slide intro"]);
  assert.ok(r.review.every(c => c.status === "pending"));
  assert.ok(r.slides[0].onsets > 0);
  assert.deepEqual(r, gradeSoundtrack(score, { slides: [{ id: "intro", group: "lab", speech: true }], dwell: 120 }));
});

test("the first attack excludes sustained beds and lookahead beyond the visit", () => {
  const score = { seed: 1992, bpm: 60, motifs: { pair: { degrees: [null, 2, 1] } },
    slides: { title: { bed, air: { instrument: "air" }, wind: { instrument: "glass", motif: "pair", everyBars: 12, probability: .55 } } } };
  const visit = dwell => gradeSoundtrack(score, { slides: [{ id: "title" }], dwell }).slides[0];
  assert.equal(visit(.5).onsets, 0);
  const short = visit(49);
  assert.equal(short.onsets, 0);
  assert.equal(short.firstOnsetSeconds, undefined);
  assert.equal(visit(60).firstOnsetSeconds, 49.04);
  const delayed = gradeSoundtrack(score, { slides: [{ id: "title" }] });
  assert.deepEqual(rules(delayed), ["no-tune layers", "late-melody slide title"]);
  assert.equal(delayed.slides[0].onsets, 2, "the default visit covers one minute");
});

test("overlapping bloom notes count as melodic onsets, not a continuous bed", () => {
  const score = { bpm: 60, motifs: { turn: { degrees: [1, 3, null, 2] } },
    layers: { bed, line: { instrument: "bloom", motif: "turn" } } };
  const [visit] = gradeSoundtrack(score, { slides: [{ id: "intro" }], dwell: 4 }).slides;
  assert.equal(visit.onsets, 3);
  assert.equal(visit.peakSources, bed.notes.length + 2);
});

test("the earliest scheduled attack wins even if a noise cue is queued after a chord", () => {
  const layers = { chord: { instrument: "pluck", notes: [50, 57] }, click: { instrument: "mechanical", cue: { row: 0 } } };
  const r = gradeSoundtrack({ slides: { intro: layers } }, { slides: [{ id: "intro" }], dwell: 1 });
  assert.equal(r.slides[0].firstOnsetSeconds, .01);
});

test("bounded grading refuses invalid dwell even in a manifest", () => {
  assert.throws(() => gradeSoundtrack({}, { dwell: Infinity }), /dwell/);
  assert.throws(() => gradeSoundtrack({}, { slides: [{ id: "x", dwell: -1 }] }), /dwell/);
});

test("CLI exit codes separate pass, objective failure and unreadable input", t => {
  const dir = mkdtempSync(join(tmpdir(), "soundtrack-grade-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const cli = fileURLToPath(new URL("./soundtrack-grade.mjs", import.meta.url));
  const run = (...args) => {
    try {
      return [0, execFileSync(process.execPath, [cli, ...args], { encoding: "utf8", stdio: "pipe" })];
    } catch (e) {
      return [e.status, e.stdout];
    }
  };
  writeFileSync(join(dir, "ok.json"), JSON.stringify({ soundtrack: { layers: { bed } } }));
  writeFileSync(join(dir, "bad.json"), JSON.stringify({ slides: { x: { a: bed } } }));
  writeFileSync(join(dir, "slides.json"), JSON.stringify({ slides: [{ id: "y" }] }));
  const [code, out] = run(join(dir, "ok.json"), "--dwell", "10");
  assert.equal(code, 0);
  assert.match(out, /needs-listening[\s\S]*\[ \] silent-control/);
  assert.equal(run(join(dir, "bad.json"), "--slides", join(dir, "slides.json"), "--dwell", "10")[0], 1);
  assert.equal(JSON.parse(run(join(dir, "ok.json"), "--json", "--dwell", "10")[1]).verdict, "needs-listening");
  assert.equal(run(join(dir, "missing.json"))[0], 2);
});
