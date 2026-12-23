import assert from "node:assert/strict";
import test from "node:test";
import { compileSoundtrack, createSoundtrack, soundtrackPlan } from "./soundtrack.js";
import { slideLoopDocuments } from "./loop.js";
import { createRuntime } from "./worker/runtime.js";

const pad = { instrument: "pad", notes: [50, 57] };
const pluck = { instrument: "pluck", notes: [60] };
const slide = { group: "first", id: "one" };

test("invalid voices, ranges, phrases, densities and ambiguous triggers fail before audio", () => {
  for (const row of [{ ...pad, instrument: "unknown" }, { ...pad, notes: [NaN] }, { ...pad, everyBars: 1 },
    { ...pad, sync: "deck" }, { ...pluck, sync: "bar" }, { ...pluck, sync: "deck", cue: { step: 1 } },
    { ...pluck, instrument: "kick" },
    { ...pluck, probability: 2 }, { ...pluck, everyBars: 0 }, { instrument: "glass", motif: "lost" },
    { ...pluck, cue: { step: 1, row: 5 } }, { ...pluck, cue: { source: "--x", above: .5, cooldown: 0 } },
    { ...pad, bind: { gain: { source: "--x", range: [0, 1] } } },
    { ...pad, bind: { pan: { ambient: "a", component: "scale.y", range: [-1, 1] } } }])
    assert.throws(() => compileSoundtrack({ slides: { one: { row } } }), /Invalid soundtrack/);
});

function fixture(t, score, initial = {}) {
  const state = { time: 0, step: 0, ...initial };
  const active = new Set(), events = [], params = [];
  const param = () => ({
    setTargetAtTime(value, time, smooth) { params.push([value, time, smooth]); },
    cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {},
  });
  const node = () => ({
    frequency: param(), gain: param(), pan: param(), playbackRate: param(), connect() {}, disconnect() {},
    start(at) { this.at = at; events.push(this); active.add(this); },
    stop(at) { this.end = at; },
  });
  const createBuffer = (_, length, rate) => {
    const data = new Float32Array(length);
    return { duration: length / rate, getChannelData: () => data };
  };
  const ac = { state: "running", currentTime: 10, sampleRate: 8000, createBuffer, createBufferSource: node, createGain: node, createOscillator: node,
    createStereoPanner: node, createBiquadFilter: node };
  const kit = { ac, style: {}, hz: n => n, osc(type, pitch, at, dur) {
    const src = node();
    src.pitch = pitch;
    src.start(at);
    src.stop(at + dur);
    return src;
  } };
  const player = createSoundtrack(score, kit, () => state);
  t.after(() => { kit.muted = true; player.refresh(); });
  player.enter(slide, 0);
  function tick(time) {
    ac.currentTime += time - state.time;
    state.time = time;
    for (const src of active) if (src.end <= ac.currentTime) {
      active.delete(src);
      src.onended();
    }
    player.refresh();
  }
  return { tick, player, state, events, active, params, kit };
}

test("seeded score on a hold: rests, phrase alternation, precise bounded lookahead and no catch-up", t => {
  function render(seed, probability) {
    const f = fixture(t, { seed, bpm: 120, key: "D", scale: "dorian",
      motifs: { a: { degrees: [1, null, 5] }, b: { degrees: [2, null, 3] } },
      layers: { melody: { instrument: "pluck", motif: ["a", "b"], probability } },
    }, { frame: { t: 0, values: {} } });
    for (let i = 0; i < 2400; i++) {
      f.tick(i / 40);
      if (f.events.length) assert.ok(f.events.at(-1).at <= f.kit.ac.currentTime + .141);
    }
    const count = f.events.length;
    f.tick(100000.3);
    assert.equal(f.events.length, count);
    return f.events.filter(e => e.at < 70).map(e => [e.pitch, e.at]);
  }
  const trace = render(42, .5);
  assert.deepEqual(trace, render(42, .5));
  assert.notDeepEqual(trace, render(43, .5));
  const full = render(42, 1);
  assert.equal(full.length, 60);
  assert.deepEqual(new Set(full.map(([m]) => m)), new Set([50, 57, 52, 53]));
  assert.notEqual(full[0][0], full[2][0]);
  const error = Math.max(...full.map(([, at], i) => Math.abs(at - 10.04 - i)));
  assert.ok(error < 1e-8);
  t.diagnostic(`60 s: ${trace.length} probabilistic notes; full grid max error ${error * 1000} ms`);
});

test("StepRise, shared sync pose, reduced motion, inversion, clamping and voice ducking", t => {
  const breath = { type: "breathe", phase: 0, sync: "core", amplitude: .1 };
  const { graph, tracks } = slideLoopDocuments({ operators: { lift: { op: "StepRise" } }, stepMs: 500,
    tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: { reveal: [{ row: 0, value: 0 }, { row: 500, value: 1 }] } },
    ambient: { variation: 0, intensity: "normal", targets: { a: breath, b: breath } } });
  const runtime = createRuntime();
  assert.equal(runtime.load(graph, tracks), null);
  runtime.input("steps", [0]);
  function frame(time) {
    const { slots, values } = runtime.sampleAt(.5, time);
    const read = (prop, id) => values[slots.find(s => s.prop === prop && s.ambient === id).slot];
    const scale = read("--ambient-scale", "a");
    assert.equal(scale, read("--ambient-scale", "b"));
    return { t: .5, ambientTime: time, values: { "--reveal-1": read("--reveal-1") }, ambient: { a: { scale } } };
  }
  const f = fixture(t, { layers: { bed: { ...pad, bind: {
    gain: { source: "--reveal-1", range: [.04, .02] },
    cutoff: { ambient: "a", component: "scale", input: [.95, 1.05], range: [400, 900], smooth: .2 },
  } } } }, { frame: frame(1) });
  assert.deepEqual(f.params[0], [900, 10, .2]);
  assert.equal(f.params.at(-1)[0], .01);
  f.state.frame = frame(3);
  f.tick(2);
  assert.equal(f.params.at(-1)[0], 400);
  f.state.duck = true;
  f.state.frame = frame(null);
  f.tick(3);
  assert.equal(f.params.at(-2)[0], 650);
  assert.equal(f.params.at(-1)[0], .01 * .12);
  assert.equal(f.events.length, 2);
});

test("cue identities survive repeated samples and mute; observation crossings rearm only below hysteresis", t => {
  let load = 0;
  const cues = [{ step: 1 }, { row: 4 }, { beat: 1 }, { source: "--load", above: .7, hysteresis: .2, cooldown: 2 }];
  const f = fixture(t, { slides: { one: Object.fromEntries(cues.map((cue, i) => [i, { ...pluck, cue }])) } });
  f.player.enter({ ...slide, ambientInputs: () => ({ "--load": load }) }, 0);
  f.state.frame = { values: {}, t: .5, beat: 1, row: 4 };
  f.state.step = 1;
  load = .9;
  f.tick(.5);
  f.tick(.5);
  assert.equal(f.events.length, 4);
  f.kit.muted = true;
  f.tick(.6);
  f.kit.muted = false;
  for (const [i, v] of [.9, .4, .8, .6, .9, .4, .9].entries()) {
    load = v;
    f.tick(.7 + .5 * i);
  }
  assert.equal(f.events.length, 5);
});

test("two accepted steps between audio ticks play their own accents once", t => {
  const f = fixture(t, { slides: { one: {
    jump: { ...pluck, cue: { step: 1 } },
    land: { ...pluck, notes: [67], cue: { step: 2 } },
  } } });
  const step = n => {
    f.state.step = n;
    return f.player.playStep(n);
  };
  assert.equal(step(1), true);
  assert.equal(step(2), true);
  f.tick(.025);
  assert.equal(step(1), false);
  assert.deepEqual(f.events.map(e => e.pitch), [60, 67]);
});

test("waiting for a graph sample does not consume a due cue or future attacks in the lookahead", t => {
  const bind = { gain: { source: "--energy", range: [.01, .04] } };
  const f = fixture(t, { bpm: 240, slides: { one: {
    pulse: { ...pluck, everyBars: .0625, bind },
    arrival: { ...pluck, notes: [67], cue: { step: 1 }, bind },
  } } }, { step: 1 });
  assert.equal(f.events.length, 0);
  f.state.frame = { values: { "--energy": .5 } };
  f.tick(.025);
  f.tick(.025);
  assert.deepEqual(f.events.map(e => e.pitch), [60, 60, 60, 67]);
  assert.ok(Math.abs(f.events[0].at - 10.04) < 1e-8);
  f.state.frame = undefined;
  f.tick(2);
  f.state.frame = { values: { "--energy": .5 } };
  f.tick(2.05);
  assert.equal(f.events.length, 6);
  assert.ok(f.events.slice(4).every(e => e.at > f.kit.ac.currentTime));
});

test("a band survives slide-local clock changes, retired slides cancel queued notes, silence releases every source", t => {
  const f = fixture(t, { bands: { first: { bed: pad, rhythm: pluck } }, slides: { one: { local: pluck }, end: false } });
  f.tick(1.95);
  const [left, right, , , beat, local] = f.events;
  f.state.time = 4;
  f.player.enter({ ...slide, id: "two" }, 1.95);
  assert.equal(local.end, f.kit.ac.currentTime);
  assert.ok(beat.end > local.end);
  f.tick(6);
  assert.equal(f.events.length, 7);
  assert.ok(Math.abs(f.events.at(-1).at - 14.04) < 1e-8);
  assert.equal(left.end, undefined);
  assert.equal(right.end, undefined);
  f.player.enter({ ...slide, id: "end" }, 6);
  f.tick(6.1);
  assert.equal(f.active.size, 0);
});

test("the game tune holds its grid across band changes and backtracking; a new part joins mid-phrase", t => {
  const score = { bpm: 120, motifs: { hook: { degrees: [1, 3, 5, 8] } },
    layers: { lead: { instrument: "chip", motif: "hook" }, bass: { instrument: "bass", motif: "hook", transpose: -12 },
      beat: { instrument: "kick", everyBars: .5 } },
    bands: { second: { answer: { instrument: "pluck", motif: "hook", sync: "deck", transpose: 12 } } },
  };
  const f = fixture(t, score);
  for (let i = 1; i < 40 * 125 - 4; i++) {
    f.tick(i / 40);
    if (i === 13) f.player.enter({ id: "two", group: "second" }, f.state.time);
    if (i === 61) f.player.enter(slide, f.state.time);
  }
  const lead = f.events.filter(e => e.type === "square");
  assert.equal(lead.length, 250);
  for (const [i, note] of lead.entries()) {
    assert.ok(Math.abs(note.at - (10.04 + .5 * i)) < 1e-8);
    assert.equal(note.frequency.value, [48, 52, 55, 60][i % 4]);
  }
  assert.deepEqual(f.events.filter(e => e.pitch && e.pitch !== 155).map(e => e.pitch), [64, 67, 72]);
  assert.equal(f.events.filter(e => e.type === "triangle").length, 250);
  assert.equal(f.events.filter(e => e.pitch === 155).length, 125);
  assert.equal(f.player.voiceLimitHit, false);
});

test("a hidden hold restores only the cancelled, unheard part of a phrase on the resumed grid", t => {
  const f = fixture(t, { bpm: 240, motifs: { run: { degrees: [1, 2, 3, 4] } },
    layers: { line: { instrument: "pluck", motif: "run", beats: .25 } } });
  f.tick(.05);
  const [first, second, third] = f.events;
  assert.ok(first.at < f.kit.ac.currentTime && second.at > f.kit.ac.currentTime);
  f.state.hidden = true;
  f.tick(.05);
  assert.equal(second.end, f.kit.ac.currentTime);
  assert.equal(third.end, f.kit.ac.currentTime);
  f.kit.ac.currentTime += 30;
  f.state.hidden = false;
  f.tick(.05);
  f.tick(.1);
  assert.deepEqual(f.events.slice(3).map(e => e.pitch), [50, 52, 53]);
  assert.ok(Math.abs(f.events[3].at - second.at - 30) < 1e-8);
  f.kit.muted = true;
  f.tick(.1);
  f.kit.muted = false;
  f.tick(5.5);
  assert.equal(f.events.length, 6, "a moving clock skips stale attacks");
});

test("dense dwell, fast visits, hidden pages, mute and skin changes bound polyphony", t => {
  const f = fixture(t, { slides: { one: { dense: { ...pad, instrument: "bell", everyBars: .0625 } } }, bpm: 240 });
  let peak = 0;
  for (let i = 0; i < 24000; i++) {
    f.tick(i / 40);
    if (i < 60) f.player.enter(slide, f.state.time);
    peak = Math.max(peak, f.active.size);
  }
  assert.ok(peak <= 32 && peak >= 24);
  t.diagnostic(`600 s, peak sources: ${peak}`);
  f.state.hidden = true;
  f.tick(601);
  f.tick(602);
  assert.equal(f.active.size, 0);
  f.state.hidden = false;
  f.kit.style.music = false;
  f.tick(603);
  assert.equal(f.active.size, 0);
  f.kit.style.music = "theme";
  f.tick(604);
  assert.ok(f.active.size);
  f.kit.muted = true;
  f.tick(605);
  f.tick(606);
  assert.equal(f.active.size, 0);
});

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} is not ${b}`);

test("tambour strokes keep the grid: flams lead the beat, rolls fill their rests, a second drummer lags", t => {
  const motifs = { call: { degrees: [1, 2, 3, 4, 5, null, null, 2] } };
  const part = { instrument: "tambour", motif: "call", beats: .5 };
  const f = fixture(t, { bpm: 120, key: "G", motifs, layers: { drum: part, corps: { ...part, delay: .012 } } });
  for (let i = 1; i <= 76; i++) f.tick(i / 40);
  const strokes = f.events.map(e => [e.at - 10.04, e.end - e.at, e.buffer, e.loop]).sort((a, b) => a[0] - b[0]);
  const lead = strokes.filter((_, i) => i % 2 === 0), corps = strokes.filter((_, i) => i % 2);
  assert.equal(strokes.length, 14, "one source per stroke, flam or roll");
  for (const [i, at] of [0, .25, .5 - .025, .75, 1, 1.75, 2].entries()) {
    near(lead[i][0], at);
    near(corps[i][0], at + .012);
  }
  near(lead[3][1], .2);
  near(lead[4][1], .75);
  assert.deepEqual(lead.slice(0, 6).map(e => e[3]), [false, false, false, true, true, false]);
  const peak = ([, , buffer], from, to) => Math.max(...buffer.getChannelData(0).slice(from * 8000, to * 8000).map(Math.abs));
  assert.ok(peak(lead[1], 0, .02) > 1.8 * peak(lead[0], 0, .02), "a coup is louder than a tap");
  assert.ok(peak(lead[2], .025, .05) > 1.8 * peak(lead[2], 0, .02), "the accent follows its grace note");
  assert.equal(f.player.voiceLimitHit, false);
});

test("a retuned flam keeps its 25 ms lead and lands its accent on the first beat", t => {
  for (const transpose of [-24, -12, 12]) {
    const f = fixture(t, { motifs: { a: { degrees: [3, null] } }, layers: { drum: { instrument: "tambour", motif: "a", transpose } } });
    const [{ at, buffer, playbackRate }] = f.events, data = buffer.getChannelData(0);
    near(at, 10.04 - .025);
    const accent = Math.round(.025 * playbackRate.value * 8000);
    const peak = (from, to) => Math.max(...data.slice(from, to).map(Math.abs));
    assert.ok(peak(accent, accent + 160) > 1.8 * peak(0, accent), `transpose ${transpose}`);
  }
});

test("hiding the page keeps a delayed stroke that was queued but not heard", t => {
  const f = fixture(t, { bpm: 60, motifs: { a: { degrees: [2, null, null, null] } },
    layers: { drum: { instrument: "tambour", motif: "a", delay: .05 } } });
  f.tick(.06);
  assert.equal(f.events.length, 1);
  f.state.hidden = true;
  f.tick(.06);
  f.state.hidden = false;
  f.tick(.06);
  assert.equal(f.events.length, 2);
  assert.ok(f.events[1].at > f.kit.ac.currentTime);
});

test("tambour rejects pitches and unknown strokes", () => {
  const compile = (degrees, row) => () => compileSoundtrack({ motifs: { a: { degrees } }, layers: { drum: { instrument: "tambour", motif: "a", ...row } } });
  assert.doesNotThrow(compile([1, null, 5]));
  assert.throws(compile([6]), /strokes are 1-5/);
  assert.throws(compile([1], { notes: [60] }), /motif/);
  assert.throws(compile([1], { delay: .06 }), /Invalid soundtrack/);
});

test("a dense corps of drums stays inside the source cap", t => {
  const row = { instrument: "tambour", motif: "run", everyBars: 1, beats: .25 };
  const f = fixture(t, { bpm: 240, motifs: { run: { degrees: Array(16).fill(3) } },
    layers: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i, { ...row, delay: i / 1000 }])) });
  let peak = 0;
  for (let i = 1; i < 400; i++) {
    f.tick(i / 40);
    peak = Math.max(peak, f.active.size);
  }
  assert.equal(peak, 32);
  assert.equal(f.player.voiceLimitHit, true);
});

test("leaving a slide silences a sustained roll and its queued strokes", t => {
  const f = fixture(t, { bpm: 60, motifs: { roll: { degrees: [5, null, null, null] }, run: { degrees: [3, 3, 3, 3] } },
    slides: { one: { roll: { instrument: "tambour", motif: "roll" },
      run: { instrument: "tambour", motif: "run", everyBars: .25, beats: .25 } }, end: false } });
  f.tick(.2);
  const roll = f.events.find(e => e.end - e.at === 4), queued = f.events.at(-1);
  assert.ok(queued.at > f.kit.ac.currentTime);
  f.player.enter({ ...slide, id: "end" }, .2);
  near(roll.end, f.kit.ac.currentTime + .06);
  assert.equal(queued.end, f.kit.ac.currentTime);
  const count = f.events.length;
  f.tick(.3);
  f.tick(5);
  assert.equal(f.active.size, 0);
  assert.equal(f.events.length, count);
});

test("soundtrackPlan previews seeded admissions, phrase choice and holds without audio", () => {
  const score = { seed: 42, bpm: 60, key: "D", scale: "dorian",
    motifs: { sparse: { degrees: [1, null, 5] }, busy: { degrees: [1, 5, 2] } },
    bands: { dark: { room: { instrument: "air" } } },
    slides: { hold: {
      line: { instrument: "pulse", motif: ["sparse", "busy"], everyBars: 1, probability: .5, transpose: 12,
        bind: { intensity: { source: "--load", range: [0, 1] } } },
      rise: { instrument: "glass", notes: [69], cue: { step: 1 } },
    } } };
  const slide = { id: "hold", group: "dark" };
  const quiet = soundtrackPlan(score, slide, { seconds: 40, intensity: 0 });
  const busy = soundtrackPlan(score, slide, { seconds: 40, intensity: 1 });
  assert.deepEqual(quiet[0], { layer: "band:dark:room", at: 0, notes: [] });
  assert.ok(!quiet.some(e => e.layer.endsWith(":rise")));
  const bars = plan => [...new Set(plan.filter(e => e.layer === "slide:hold:line").map(e => Math.floor(e.at / 4)))];
  assert.deepEqual(bars(quiet), bars(busy));
  assert.ok(bars(quiet).length > 2 && bars(quiet).length < 9);
  const first = bars(busy)[0] * 4;
  assert.deepEqual(quiet.filter(e => e.at >= first && e.at < first + 4).map(e => e.notes), [[62], [69]]);
  assert.deepEqual(busy.filter(e => e.at >= first && e.at < first + 4).map(e => [e.at - first, e.notes[0]]), [[0, 62], [1, 69], [2, 64]]);
});

test("a rehearsed visit places only observed step cues inside the hold", () => {
  const score = { slides: { one: {
    writer: { instrument: "glass", notes: [62, 69], transpose: -12, cue: { step: 2 } },
    scan: { instrument: "mechanical", cue: { step: 1 } },
    skipped: { ...pluck, cue: { step: 3 } },
    after: { ...pluck, cue: { step: 4 } },
    track: { ...pluck, cue: { beat: 1 } },
  } } };
  const plan = stepTimes => soundtrackPlan(score, slide, { seconds: 6, stepTimes });
  assert.deepEqual(plan(), []);
  assert.deepEqual(plan({ 1: 0, 2: 4.25, 4: 6 }), [
    { layer: "slide:one:scan", at: 0, notes: [] },
    { layer: "slide:one:writer", at: 4.25, notes: [50, 57] },
  ]);
  for (const times of [{ 0: 1 }, { 1: -1 }, { 2: NaN }, [0, 1]])
    assert.throws(() => plan(times), /stepTimes/);
});

test("a fixed frame trims silent layers and selects the bound phrase in the visit plan", () => {
  const score = {
    motifs: { sparse: { degrees: [1] }, busy: { degrees: [5] } },
    layers: {
      upstream: { ...pad, bind: { gain: { source: "--load", range: [.02, 0] } } },
      downstream: { instrument: "pluck", motif: ["sparse", "busy"], bind: {
        intensity: { source: "--load", range: [0, 1] },
      } },
      motor: { instrument: "air", bind: { pan: { source: "--position", range: [-1, 1] } } },
    },
  };
  const notes = values => soundtrackPlan(score, slide, { seconds: 1, frame: { values } }).map(e => e.notes);
  assert.deepEqual(notes({}), []);
  assert.deepEqual(notes({ "--load": 0 }), [[50, 57]]);
  assert.deepEqual(notes({ "--load": .25 }), [[50, 57], [48]]);
  assert.deepEqual(notes({ "--load": 6 }), [[55]]);
  assert.deepEqual(notes({ "--position": 0 }), [[]]);
  assert.equal(soundtrackPlan(score, slide, { seconds: 1 }).length, 3);
  assert.throws(() => soundtrackPlan(score, slide, { frame: {} }), /frame.values/);
});
