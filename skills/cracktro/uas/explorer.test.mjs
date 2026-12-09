import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { fakeElement, markup } from "./fake-dom.mjs";

const require = createRequire(import.meta.url);
const UAS = require("../engine/uas.js");
const X = require("../engine/uas-explorer.js");
require("../engine/uas-modules.js");

const here = (/** @type {string} */ p) => fileURLToPath(new URL(p, import.meta.url));
const read = (/** @type {string} */ f) => readFileSync(here("./recordings/" + f), "utf8");
const manifest = JSON.parse(read("manifest.json"));
const FAN = read("synthetic-fan-out.jsonl");
const engine = (/** @type {string} */ text = FAN) => X.localEngine(UAS, [{ name: "fan", text }], { clock: "manual", speed: 1 });

// The feature-deck story (starter/deck/feature-uas-explorer.js) in a form that resolves without a DOM.
const STORY = [
  { mode: "branches", layout: "git", time: "end", caption: "fan-out" },
  { mode: "context", session: { label: "researcher" }, compare: [{ label: "main" }, { label: "researcher" }], time: "end", caption: "context" },
  { mode: "mcp", session: null, select: { from: "tools", sort: "result.chars", desc: true }, caption: "mcp" },
  { mode: "economics", select: { from: "calls", sort: "cost.value", desc: true }, caption: "cost" },
  { mode: "security", select: null, time: "end", caption: "security" },
];

/** A minimal valid module; extra fields override. */
const mod = (/** @type {any} */ extra = {}) => ({
  id: "probe", kind: "view", label: "Probe", categories: ["inference"], fields: ["tokens.input"], representations: ["table"],
  interactions: ["select"], zoom: { run: "totals", event: "rows" }, missing: "dotted", lifecycle: "stateless",
  query: (/** @type {any} */ ctx) => ({ calls: { from: "calls", where: ctx.where("calls"), asOf: ctx.state.t, items: false } }),
  render(/** @type {any} */ el, /** @type {any} */ d) { X.dom.fill(el, X.dom.E("p", null, String(d.calls.total))); },
  describe: (/** @type {any} */ d) => `${d.calls.total} calls so far`,
  ...extra,
});

test("module registry validates declarations and accepts new modules without core changes", async () => {
  assert.ok(X.validate({}).length >= 10);
  assert.match(X.validate(mod({ kind: "widget" })).join(), /kind must be/);
  assert.match(X.validate(mod({ describe: undefined })).join(), /describe\(\) is required/);
  assert.throws(() => X.register(mod({ categories: [] })), /categories must be a non-empty array/);
  for (const m of X.modules()) assert.deepEqual(X.validate(m), [], `built-in ${m.kind}:${m.id} is valid`);
  assert.ok(X.modules("track").length >= 12 && X.modules("view").length >= 6);

  X.register(mod());
  try {
    const ex = new X.Explorer({ engine: engine(), initial: { mode: "probe" } });
    await ex.ready;
    assert.equal(ex.state.mode, "probe", "a registered view is a valid mode");
    const ctx = ex.context();
    await ex.set({ t: 60000 });
    const d = await ex.data(X.getModule("probe", "view"), ex.context());
    assert.equal(d.calls.total, UAS.stateAt(engine().trace, 60000).totals.calls);
    assert.ok(ctx.struct.sessions.length > 0);
    await ex.close();
  } finally {
    X.unregister("probe", "view");
  }
  assert.equal(X.getModule("probe", "view"), null);
});

test("tracks compose, reorder and keep per-track prominence", () => {
  const s0 = X.defaults();
  const s1 = X.applyPatch(s0, { tracks: [{ id: "cost", weight: 2 }, "sessions", { id: "context", expanded: true }] });
  const declared = X.getModule("sessions", "track").weight || 1;
  assert.deepEqual(s1.tracks.slice(0, 3).map((/** @type {any} */ t) => [t.id, t.on, t.weight, t.expanded]), [["cost", true, 2, false], ["sessions", true, declared, false], ["context", true, 1, true]]);
  assert.ok(s1.tracks.slice(3).every((/** @type {any} */ t) => !t.on), "unlisted tracks follow, off");
  assert.equal(s1.tracks.length, X.modules("track").length);
  const s2 = X.applyPatch(s1, { tracks: ["sessions", "cost"] });
  assert.equal(s2.tracks.find((/** @type {any} */ t) => t.id === "cost").weight, 2, "reordering keeps prominence");
  assert.deepEqual(X.applyPatch(s1, { tracks: null }).tracks, s0.tracks, "null resets");
  assert.ok(!X.applyPatch(s0, { tracks: ["no-such-track"] }).tracks.some((/** @type {any} */ t) => t.id === "no-such-track"));
});

test("normalize repairs invalid state", () => {
  const s = X.normalize({ mode: "nope", range: [5, 1], t: -4, speed: 0, layout: "zigzag", compare: ["a", "a", ""], sel: "not a ref" }, { duration: 1000, sessions: [{ id: "a" }] });
  assert.equal(s.mode, "timeline");
  assert.equal(s.range, null);
  assert.equal(s.t, 0);
  assert.equal(s.speed, X.defaults().speed);
  assert.equal(s.layout, "git");
  assert.deepEqual(s.compare, ["a"]);
  assert.equal(s.sel, "");
  assert.equal(X.normalize({ t: 5000 }, { duration: 1000, sessions: [] }).t, 1000);
});

test("deep links round-trip sessions, events, time, modes, filters and tracks", () => {
  const state = X.applyPatch(X.defaults(), {
    mode: "context", split: "economics", session: "r0/agent/main", compare: ["r0/agent/main", "r0/agent/x y"], sel: "call:3",
    range: [1000, 90000], t: 4321, speed: 4, layout: "flame", collapsed: ["r0/agent/main"], highlight: ["tool:7"], dims: ["tokens"],
    filter: { text: "web;search", model: "synthetic-fast" }, tracks: [{ id: "cost", weight: 2, expanded: true }, "sessions"],
  });
  const link = X.encodeState(state, { story: 2, dirty: true });
  assert.doesNotMatch(link, /[#&\s]/, "fragment-safe");
  const { patch, story, dirty } = X.decodeState(link);
  assert.equal(story, 2);
  assert.equal(dirty, true);
  assert.deepEqual(X.normalize(X.applyPatch(X.defaults(), patch)), X.normalize(state));
  assert.equal(X.encodeState(X.defaults()), "", "defaults encode to nothing");
  assert.deepEqual(X.decodeState("garbage;;m:;zz:1;r:9,2;t:-1").patch, { mode: "" });
  const h = X.hashParam.set("#feature-uas-explorer&notes", link);
  assert.equal(X.hashParam.get(h), link);
  assert.equal(X.hashParam.set(h, null), "#feature-uas-explorer&notes");
});

test("stories resolve symbolic sessions and selections against the recording", async () => {
  const e = engine();
  const struct = await e.structure();
  const states = await X.resolveStory({}, STORY, { struct, query: q => e.query(q) });
  assert.equal(states.length, STORY.length);
  assert.equal(states[0].t, struct.duration);
  const researcher = struct.sessions.find((/** @type {any} */ s) => s.label === "researcher");
  assert.equal(states[1].session, researcher.id);
  assert.equal(states[1].compare.length, 2);
  assert.equal(states[2].session, "", "session: null clears the focus");
  assert.match(states[2].sel, /^tool:/);
  const biggest = e.trace.tools.reduce((/** @type {any} */ a, /** @type {any} */ b) => ((b.result?.chars || 0) > (a.result?.chars || 0) ? b : a));
  assert.equal(states[2].t, biggest.t, "selection moves the playhead");
  const priciest = e.trace.calls.reduce((/** @type {any} */ a, /** @type {any} */ b) => ((b.cost?.value || 0) > (a.cost?.value || 0) ? b : a));
  assert.equal(states[3].sel, `call:${priciest.index}`);
  assert.equal(states[4].sel, "");
  assert.deepEqual(states[4].compare, states[1].compare, "steps fold cumulatively");
  await e.close();
});

test("story steps reuse one engine; free exploration is undone by return-to-story", async () => {
  const e = engine();
  let structures = 0;
  const counted = { ...e, structure: () => { structures++; return e.structure(); }, onFrame: e.onFrame, seek: e.seek, setSpeed: e.setSpeed, query: e.query, inspect: e.inspect, stateAt: e.stateAt, play: e.play, pause: e.pause, step: e.step, close: e.close };
  const ex = new X.Explorer({ engine: counted, story: STORY });
  await ex.ready;
  assert.equal(ex.index, 0);
  assert.equal(ex.state.mode, "branches");
  for (let i = 1; i < STORY.length; i++) {
    await ex.next();
    assert.equal(ex.state.mode, STORY[i].mode);
    assert.equal(ex.caption(), STORY[i].caption);
  }
  assert.equal(await ex.next(), false, "past the last step");
  assert.equal(structures, 1, "no re-parse or re-index across steps");
  await ex.goto(2);
  const story = JSON.stringify(ex.state);
  ex.set({ mode: "economics", filter: { text: "bash" }, t: 1234 }, { source: "user" });
  assert.equal(ex.dirty, true);
  assert.match(ex.link(), /u:1/);
  await ex.returnToStory();
  assert.equal(ex.dirty, false);
  assert.equal(JSON.stringify(ex.state), story);
  await ex.close();
});

test("deep link restores a story step and an explored configuration", async () => {
  const ex = new X.Explorer({ engine: engine(), story: STORY });
  await ex.ready;
  await ex.goto(3);
  ex.set({ mode: "context", sel: "call:2" }, { source: "user" });
  const link = ex.link();
  const want = JSON.stringify(ex.state);
  await ex.close();
  const ex2 = new X.Explorer({ engine: engine(), story: STORY });
  await ex2.ready;
  await ex2.restore(link);
  assert.equal(ex2.index, 3);
  assert.equal(ex2.dirty, true);
  assert.equal(JSON.stringify({ ...ex2.state, t: JSON.parse(want).t }), want);
  await ex2.close();
});

test("logical clock: play, pause, step, seek and speed under a manual clock", async () => {
  const e = engine();
  const frames = /** @type {any[]} */ ([]);
  const ex = new X.Explorer({ engine: e, initial: { speed: 10 } });
  ex.on("frame", (/** @type {any} */ f) => frames.push(f));
  await ex.ready;
  assert.equal(ex.state.t, 0);
  await ex.play();
  e.tick(1000);
  assert.equal(ex.state.t, 10000, "speed scales the clock");
  await ex.pause();
  e.tick(1000);
  assert.equal(ex.state.t, 10000, "paused clock does not move");
  await ex.stepForward();
  const next = e.trace.events.find((/** @type {any} */ x) => x.t > 10000).t;
  assert.equal(ex.state.t, next, "step lands on the next recorded event");
  await ex.stepBack();
  assert.ok(ex.state.t <= 10000);
  ex.set({ t: e.trace.duration });
  await ex.play();
  assert.equal(ex.state.t, 0, "play at the end restarts");
  ex.set({ t: e.trace.duration - 5 });
  e.tick(10000);
  assert.equal(e.status, "COMPLETED");
  assert.ok(frames.length > 4 && frames.every(f => f.view && typeof f.t === "number"));
  await ex.close();
});

test("synchronized modules share one clock and selection; switching views keeps state", async () => {
  const e = engine();
  const ex = new X.Explorer({ engine: e });
  await ex.ready;
  ex.set({ t: 600000 });
  await ex.select("call:5", { seek: true });
  const call = e.trace.calls[5];
  assert.equal(ex.state.t, call.t);
  const seen = /** @type {any[]} */ ([]);
  for (const mode of ["economics", "context", "models", "timeline"]) {
    ex.set({ mode }, { source: "user" });
    const ctx = ex.context();
    assert.equal(ctx.state.sel, "call:5", `${mode} keeps the selection`);
    seen.push(ctx.state.t);
  }
  assert.ok(seen.every(t => t === call.t), "every view sees the same playback time");
  const before = ex.stats.engineQueries;
  for (const mode of ["economics", "context", "economics", "context"]) {
    ex.set({ mode });
    await ex.data(X.getModule(mode, "view"), ex.context());
  }
  const used = ex.stats.engineQueries - before;
  await ex.data(X.getModule("economics", "view"), ex.context());
  assert.equal(ex.stats.engineQueries - before, used, "revisiting a view is served from the query cache");
  await ex.close();
});

test("filters scope queries and semantic zoom aggregates before showing observations", async () => {
  const ex = new X.Explorer({ engine: engine() });
  await ex.ready;
  ex.set({ filter: { model: "synthetic-mini" } });
  const calls = await ex.query({ from: "calls", where: ex.where("calls"), items: false });
  assert.ok(calls.total > 0 && calls.total < 34);
  assert.equal(ex.where("tools").model, "synthetic-mini", "model filter applies to tool calls made under that model");
  assert.equal(ex.where("events").model, undefined, "model filter does not apply to raw events");
  ex.set({ filter: null });
  assert.equal(ex.context().zoom.id, "run");
  ex.set({ range: [0, 5 * 60e3] });
  assert.equal(ex.context().zoom.id, "phase");
  ex.set({ range: [0, 30e3] });
  assert.equal(ex.context().zoom.id, "turn");
  ex.set({ range: [0, 2e3] });
  assert.equal(ex.context().zoom.id, "event");
  const big = { total: 10000, truncated: true }, small = { total: 3, truncated: false };
  assert.equal(X.detailed(big, ex.context()), false);
  assert.equal(X.detailed(small, ex.context()), true);
  await ex.close();
});

test("every built-in module renders every recording and layout with a text description", async () => {
  for (const r of manifest.recordings) {
    const ex = new X.Explorer({ engine: X.localEngine(UAS, [{ name: r.file, text: read(r.file) }], { clock: "manual" }) });
    await ex.ready;
    const sub = ex.struct.sessions.find((/** @type {any} */ s) => s.kind === "subagent");
    const scenarios = [{}, { session: sub?.id || "" }, { range: [0, ex.struct.duration / 20] },
      { compare: ex.struct.sessions.filter((/** @type {any} */ s) => s.kind === "agent" || s.kind === "subagent").slice(0, 2).map((/** @type {any} */ s) => s.id) },
      ...X.LAYOUTS.map((/** @type {string} */ layout) => ({ mode: "branches", layout }))];
    for (const sc of scenarios) {
      ex.set(sc, { source: "user" });
      for (const m of X.modules()) {
        const ctx = ex.context({ width: 1400, height: 700 });
        if (m.available && m.available(ctx.struct) !== true) {
          assert.equal(typeof m.available(ctx.struct), "string", `${m.id} explains why it is unavailable`);
          continue;
        }
        const data = await ex.data(m, ctx);
        const el = fakeElement();
        if (m.kind === "view") m.render(el, data, ctx);
        else X.dom.fill(el, m.lane(data, ctx, { x0: 150, x1: 1390, y: 0, h: 46, expanded: false }));
        const html = markup(el), d = m.describe(data, ctx);
        const where = `${r.file} ${JSON.stringify(sc).slice(0, 50)} ${m.kind}:${m.id}`;
        assert.ok(typeof d === "string" && d.length > 0, `${where}: screen-reader description`);
        assert.doesNotMatch(html + d, /undefined|NaN|\[object Object\]/, where);
        assert.equal((html.match(/<svg/g) || []).length, (html.match(/<\/svg>/g) || []).length, `${where}: balanced svg`);
        assert.equal((html.match(/<g[\s>]/g) || []).length, (html.match(/<\/g>/g) || []).length, `${where}: balanced g`);
        assert.doesNotMatch(html, /<(svg|g) data-ref="[^"]*"(?![^>]*aria-label)/, `${where}: inspectable marks are labelled`);
      }
    }
    await ex.close();
  }
});

test("chat view reads the whole trace as one ordered conversation that follows the playhead", async () => {
  const ex = new X.Explorer({ engine: X.localEngine(UAS, [{ name: "synthetic-fan-out.jsonl", text: FAN }], { clock: "manual" }) });
  await ex.ready;
  const m = X.getModule("chat", "view");
  ex.set({ t: ex.struct.duration / 2 }, { source: "user" });
  const ctx = ex.context({ width: 1400, height: 700 });
  const data = await ex.data(m, ctx);
  const el = fakeElement();
  m.render(el, data, ctx);
  assert.ok(el.childNodes.length > 1 && el.childNodes.every((/** @type {any} */ n) => n.nodeType === 1), "the chat view builds DOM nodes");
  const html = markup(el);
  for (const side of ["l", "r", "c"]) assert.match(html, new RegExp(`data-side="${side}"`), `${side} rows`);
  for (const kind of ["call", "tool", "session"]) assert.match(html, new RegExp(`data-ref="${kind}:`), `${kind} bubbles are inspectable`);
  assert.match(html, /joined the chat/, "subagents join with a chip");
  assert.match(html, /class="uasx-chat-row cont/, "consecutive messages from one speaker are grouped");
  const at = [...html.matchAll(/data-at="([\d.]+)"/g)].map(x => +x[1]);
  assert.ok(at.length > 20);
  assert.deepEqual(at, [...at].sort((a, b) => a - b), "rows are in time order");
  assert.ok(at.some(t => t > ctx.state.t) && at.some(t => t <= ctx.state.t));
  assert.equal((html.match(/uasx-next/g) || []).length, 1, "exactly one row is typing next");
  assert.ok(html.indexOf("uasx-future") > 0 && at[0] <= ctx.state.t, "past rows stay opaque, future rows fade");
  assert.match(m.describe(data, ctx), /^\d+ messages: \d+ from \d+ agent/);
  assert.match(html, /<path d="M[\d.]+,0C[\d.]+,50 [\d.]+,50 [\d.]+,100"/, "subagents fork off their parent's lane");
  const lanes = Math.max(...[...html.matchAll(/class="uasx-chat-spine"[^>]*style="background:([^"]*)"/g)].map(x => new Set([...x[1].matchAll(/\) ([\d.]+)px 0/g)].map(p => p[1])).size));
  assert.ok(lanes > 1, "concurrent agents run on parallel lanes");
  assert.match(html, /--spine:\d+px/, "the spine widens to fit every lane");
  m.render(el, data, ex.context({ width: 500, height: 700 }));
  assert.match(markup(el), /uasx-chat narrow/, "narrow panes drop the infographic column");
  await ex.close();
});

test("slide authors hide built-in controls per slide and per story step", () => {
  const off = (/** @type {any} */ r) => Object.keys(r.on).filter(k => !r.on[k]);
  assert.deepEqual(off(X.resolveControls(null)), []);
  assert.deepEqual(off(X.resolveControls({ link: false, speed: false })), ["link", "speed"]);
  assert.deepEqual(off(X.resolveControls({ toolbar: false, modes: true })), ["split", "session", "search", "filters", "zoom", "tracks", "story", "link", "fullscreen"], "aliases apply before single groups");
  assert.deepEqual(off(X.resolveControls({ all: false }, { scrubber: true, playback: true })), X.CONTROLS.filter((/** @type {string} */ g) => g !== "scrubber" && g !== "playback"), "a step overrides the slide");
  assert.deepEqual(off(X.resolveControls({ transport: false }, { transport: true })), []);
  assert.deepEqual(X.resolveControls({ tabs: false }).unknown, ["tabs"]);
});

test("close releases the engine and stops frames", async () => {
  const e = engine();
  const ex = new X.Explorer({ engine: e });
  await ex.ready;
  let frames = 0;
  ex.on("frame", () => frames++);
  await ex.play();
  await ex.close();
  assert.equal(e.closed, true);
  assert.equal(ex.engine, null);
  const n = frames;
  e.tick(1000);
  assert.equal(frames, n, "no frames after close");
  const ex2 = new X.Explorer({});
  const s = engine();
  ex2.set({ mode: "economics" });
  await ex2.attach(s);
  assert.equal(ex2.state.mode, "economics", "navigation state survives a new engine (slide re-entry)");
  ex2.detach();
  await s.close();
});
