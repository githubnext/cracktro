import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { findChrome, launch, serve } from "../perf/perf.mjs";
import { cityQuery, compact, HELP, parseCLI } from "./diagnose.mjs";

const SKILL = fileURLToPath(new URL("..", import.meta.url));

test("diagnose CLI parses commands, arity and options without a browser", () => {
  assert.deepEqual(parseCLI(["--help"]), { help: true });
  assert.match(HELP, /slide>@<step>\.<substep>/);
  const o = parseCLI(["http://localhost:8000/deck/", "scan", "intro", "--samples", "2", "--errors", "--filter", "overlap"]);
  assert.equal(o.url, "http://localhost:8000/deck/?diagnose");
  assert.deepEqual([o.command, o.args, o.samples, o.errorsOnly, o.filter], ["scan", ["intro"], 2, true, "overlap"]);
  assert.equal(parseCLI(["http://x/deck/?a=1#2", "list"]).url, "http://x/deck/?a=1&diagnose#2");
  assert.throws(() => parseCLI(["http://x/", "inspect", "a@1"]), /inspect takes 2/);
  assert.throws(() => parseCLI(["http://x/", "paint"]), /Unknown command/);
  assert.throws(() => parseCLI(["ftp://x/", "list"]), /http:, https: or file:/);
  assert.throws(() => parseCLI(["http://x/", "list", "--samples", "x"]), /non-negative/);
  assert.equal(compact({ a: 1, b: null, c: undefined, d: [null, 2] }), '{"a":1,"d":[null,2]}');
  assert.deepEqual(parseCLI(["http://x/", "city"]).args, []);
  const timed = parseCLI(["http://x/", "city", "town", "screenshot", "--game", "1.25"]);
  assert.deepEqual(timed.advance, { game: 1.25 });
  assert.ok(new URL(timed.url).searchParams.has("cityTime"));
  assert.deepEqual(parseCLI(["http://x/", "city", "town", "state", "--wall", "0"]).advance, { wall: 0 });
  assert.throws(() => parseCLI(["http://x/", "city", "town", "state", "--wall", "1", "--game", "1"]), /either/);
  assert.throws(() => parseCLI(["http://x/", "city", "town", "state", "--game", "Infinity"]), /seconds/);
  assert.deepEqual(cityQuery(["town@1"], 40), { target: "town@1", query: null });
  assert.deepEqual(cityQuery(["town", "npc", "mona"], 40), { target: "town", query: { what: "npc", limit: 40, ref: "mona" } });
  assert.deepEqual(cityQuery(["town", "entities", "kind=pull", "state=open", "match=flaky test"], 5),
    { target: "town", query: { what: "entities", limit: 5, kind: "pull", state: "open", match: "flaky test" } });
  assert.throws(() => parseCLI(["http://x/", "city", "town", "npcs", "colour=red"]), /unknown filter colour=/);
  assert.throws(() => parseCLI(["http://x/", "city", "town", "kind=pull"]), /name the query/);
  assert.throws(() => parseCLI(["http://x/", "city", "town", "npc", "a", "b"]), /unexpected argument "b"/);
});

test("addresses parse and format round-trip", () => {
  const window = {};
  runInNewContext(readFileSync(new URL("../engine/diagnose.js", import.meta.url), "utf8"), { window });
  const { parseAddress, formatAddress } = window.CracktroDiagnose;
  const cases = {
    intro: { slide: "intro" },
    "intro@0": { slide: "intro", step: 0 },
    "intro@2.3": { slide: "intro", step: 2, sub: 3 },
    "intro@1+250": { slide: "intro", step: 1, ms: 250 },
    "4@1": { slide: "4", step: 1 },
  };
  for (const [text, want] of Object.entries(cases)) {
    assert.deepEqual(Object.fromEntries(Object.entries(parseAddress(text)).filter(([, v]) => v != null)), want, text);
    assert.equal(formatAddress(parseAddress(text)), text);
  }
  for (const bad of ["", "@1", "intro@", "intro@x", "intro@1.", "intro@1+-5", "intro@1.2+3"]) assert.throws(() => parseAddress(bad), /address/i, bad);
});

const chrome = findChrome();
test("diagnostics address, seek, localize and explain rendering and accessibility defects in the fixture deck", {
  skip: !chrome && "Chrome/Chromium is not installed",
  timeout: 240000,
}, async t => {
  const server = await serve(SKILL);
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = launch(chrome, ["--force-prefers-no-reduced-motion"]);
  t.after(() => browser.close());
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  const js = async expression => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    assert.ok(!exceptionDetails, exceptionDetails?.exception?.description || exceptionDetails?.text);
    return result.value;
  };
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const base = `http://127.0.0.1:${server.address().port}/verify/fixtures/diagnose/`;
  const open = async suffix => {
    await send("Page.navigate", { url: base + suffix });
    for (let attempt = 0; attempt < 200; attempt++) {
      try {
        if (await js("document.readyState === 'complete' && !!window.CracktroDeck?.deck()")) break;
      } catch (error) {
        if (!/execution context/i.test(error.message)) throw error;
      }
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    await js("CracktroDeck.deck().whenSettled({ timeout: 10000 }).catch(() => {})");
  };
  const d = (method, ...args) => js(`CracktroDeck.deck().diagnose().then(d => d.${method}(...${JSON.stringify(args)}))`);

  await open("?diagnose");
  // enumeration: every slide, its source module and step count (positions, including the entrance)
  const list = await d("list");
  assert.deepEqual(list.map(s => [s.id, s.steps, s.source]), [
    ["clean", 3, "deck/clean.js"], ["transient-overlap", 2, "deck/transient-overlap.js"], ["clip-parent", 1, "deck/clip-parent.js"], ["flicker", 2, "deck/flicker.js"],
    ["assets", 1, "deck/assets.js"], ["code", 1, "deck/code.js"], ["transient-text", 2, "deck/transient-text.js"], ["described", 2, "deck/described.js"], ["authored-steps", 3, "deck/authored-steps.js"],
  ]);
  // the timeline lists each animation boundary as an addressable sub-step without annotations in the deck
  const timeline = await d("timeline", "transient-overlap");
  assert.deepEqual(timeline.timeline.map(s => s.substeps.map(x => x.address)), [["transient-overlap@0.0", "transient-overlap@0.1"], ["transient-overlap@1.0", "transient-overlap@1.1"]]);
  assert.deepEqual(timeline.timeline[1].animations.map(a => [a.name, a.start, a.end]), [["to-sweep", 0, 600]]);

  // deterministic seeking: the same address yields the same snapshot, whatever was visited before
  const mid = await d("snapshot", "transient-overlap@1+300");
  await d("seek", "flicker@1.1");
  await d("seek", "transient-overlap@1.1");
  assert.deepEqual(await d("snapshot", "transient-overlap@1+300"), mid);
  const badge = mid.elements.find(e => e.text === "Moving badge");
  assert.deepEqual([badge.box[0], badge.anim], [690, ["to-sweep:active@0.5"]]);

  // scanning finds each planted defect once, at the sub-step it first appears, and nothing on the controls
  const scans = {};
  for (const { id } of list) scans[id] = await d("scan", id, { samples: 1 });
  const kinds = id => scans[id].findings.map(f => `${f.severity}:${f.rule || f.kind}`).sort();
  for (const id of ["clean", "described", "authored-steps", "transient-text"]) assert.deepEqual(scans[id].findings, [], `${id} has no rendering defects`);
  assert.deepEqual(kinds("transient-overlap"), ["error:overlap"]);
  const overlap = scans["transient-overlap"].findings[0];
  assert.equal(overlap.transient, true);
  assert.equal(overlap.firstSeen, "transient-overlap@1+300");
  assert.equal(overlap.cause.animation, "to-sweep");
  assert.match(overlap.source, /^deck\/transient-overlap\.js:\d+:\d+$/);
  assert.deepEqual(kinds("flicker"), ["error:flicker"]);
  const flicker = scans.flicker.findings[0];
  assert.deepEqual([flicker.visibleAt, flicker.firstSeen, flicker.cause.cause, flicker.cause.animation.name, flicker.cause.animation.fill], ["flicker@1.0", "flicker@1.1", "opacity", "fl-fade", "none"]);
  assert.deepEqual(kinds("clip-parent"), ["error:clipped", "error:text-overflow"]);
  assert.equal(scans["clip-parent"].findings.find(f => f.kind === "clipped").by, "div.cp-window");
  assert.deepEqual(kinds("assets"), ["error:image-alt", "error:missing-asset", "error:offstage"]);
  assert.deepEqual(scans.code.findings.map(f => [f.severity, f.kind, f.element, f.lines]), [["warning", "unhighlighted-code", "div.cd-grid>pre.cd-plain:nth-of-type(1)", 2]]);

  await d("seek", "clean@0");
  const svgFits = await js(`(() => {
    const ns = "http://www.w3.org/2000/svg";
    const el = (name, attrs = {}) => {
      const node = document.createElementNS(ns, name);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
      return node;
    };
    const svg = el("svg", { viewBox: "0 0 600 240" });
    svg.style.cssText = "position:absolute;left:1000px;top:650px;width:600px;height:240px";
    const rect = el("rect", { x: 0, y: 0, width: 300, height: 100, fill: "none" });
    const text = el("text", { id: "svg-text", x: 150, y: 50, "text-anchor": "middle", "dominant-baseline": "central", fill: "white" });
    text.textContent = "Centered";
    const parent = el("text", { x: 450, y: 50, "text-anchor": "middle", "dominant-baseline": "central", fill: "white" });
    const span = el("tspan", { id: "svg-tspan" });
    span.textContent = "Span";
    span.style.display = "block";
    parent.append(span);
    // Reproduce SVG layout metrics reported by browsers independently of the installed Chrome version.
    for (const node of [text, span]) Object.defineProperties(node, { scrollWidth: { value: 35 }, clientWidth: { value: 20 } });
    const foreign = el("foreignObject", { x: 0, y: 130, width: 200, height: 80 });
    const div = document.createElement("div");
    div.id = "foreign-overflow";
    div.textContent = "HTML overflow remains detectable";
    div.style.cssText = "width:50px;white-space:nowrap;display:block;color:white";
    foreign.append(div);
    const clip = el("svg", { x: 350, y: 130, width: 100, height: 70, viewBox: "0 0 100 70", overflow: "hidden" });
    const cut = el("text", { id: "svg-clipped", x: 75, y: 35, fill: "white" });
    cut.textContent = "Clipped label";
    clip.append(cut);
    svg.append(rect, text, parent, foreign, clip);
    const axis = (id, preserveAspectRatio, left) => {
      const chart = el("svg", { viewBox: "0 0 300 200", preserveAspectRatio });
      chart.style.cssText = "position:absolute;top:950px;width:300px;height:80px;left:" + left + "px";
      const tick = el("text", { id, x: 25, y: 80, fill: "white" });
      tick.textContent = "100";
      chart.append(tick);
      return chart;
    };
    const stretched = axis("axis-stretched", "none", 10);
    const proportional = axis("axis-proportional", "xMidYMid meet", 330);
    const sheared = axis("axis-sheared", "xMidYMid meet", 650);
    proportional.firstChild.setAttribute("transform", "rotate(15 25 80)");
    sheared.firstChild.setAttribute("transform", "skewX(20)");
    document.querySelector(".slide").append(svg, stretched, proportional, sheared);
    const range = document.createRange();
    range.selectNodeContents(text.firstChild);
    const glyphs = range.getBoundingClientRect(), box = rect.getBoundingClientRect();
    return glyphs.left >= box.left && glyphs.right <= box.right && glyphs.top >= box.top && glyphs.bottom <= box.bottom;
  })()`);
  assert.equal(svgFits, true);
  const svgSnapshot = await d("snapshot", null);
  for (const id of ["#svg-text", "#svg-tspan"]) assert.ok(svgSnapshot.elements.some(e => e.id === id && e.vis === 1), id);
  const svgFindings = svgSnapshot.findings;
  assert.ok(!svgFindings.some(f => f.kind === "text-overflow" && ["#svg-text", "#svg-tspan"].includes(f.element)));
  assert.ok(svgFindings.some(f => f.kind === "text-overflow" && f.element === "#foreign-overflow"));
  assert.ok(svgFindings.some(f => f.kind === "clipped" && f.element === "#svg-clipped"));
  assert.deepEqual(svgFindings.filter(f => f.kind === "svg-text-distortion").map(f => f.element).sort(),
    ["#axis-sheared", "#axis-stretched"]);

  // scans are reproducible
  assert.deepEqual(await d("scan", "transient-overlap", { samples: 1 }), scans["transient-overlap"]);

  // causal explanation names the clipping ancestor, its rule and its source
  const why = await d("explain", "clip-parent@0", ".cp-gone");
  assert.equal(why.visible, false);
  assert.deepEqual([why.reasons[0].cause, why.reasons[0].element, why.reasons[0].rule], ["clipped", "div.cp-window", ".cp-window { overflow: hidden }"]);
  assert.match(why.reasons[0].source, /^deck\/clip-parent\.js:\d+$/);
  // intentional states are labeled, not reported: reveal() dims future items
  const future = await d("explain", "clean@0", "text=Idea three");
  assert.ok(future.reasons.some(r => r.cause === "reveal-future"), JSON.stringify(future));

  // diff names what an animation moved and which findings it introduced
  const diff = await d("diff", "transient-overlap@1.0", "transient-overlap@1+300");
  assert.deepEqual(diff.changes.map(c => [c.change, c.from[0], c.to[0]]), [["moved", 140, 690]]);
  assert.deepEqual(diff.newFindings.map(f => f.kind), ["overlap"]);

  // snapshots scope resource errors to the slide that raised them
  assert.equal((await d("snapshot", "clean@0")).errors, undefined);
  assert.equal((await d("snapshot", "assets@0")).errors[0].url, "missing-diagram.png");

  // time-aware accessibility: every meaningful text change in consecutive sub-steps has a textual equivalent
  const described = {};
  for (const { id } of list) described[id] = await d("describe", id, { samples: 1 });
  for (const id of ["clean", "described", "authored-steps", "transient-overlap", "clip-parent", "assets", "code"]) assert.deepEqual(described[id].findings, [], `${id} describes every change`);
  const toast = described["transient-text"].findings;
  assert.deepEqual(toast.map(f => [f.rule, f.severity, f.change, f.text, f.transient]), [["undescribed-change", "error", "shown", "Saving draft", true]]);
  assert.equal(toast[0].address, "transient-text@1+500");
  const steps = id => described[id].timeline.filter(s => s.step > 0).map(s => s.announce);
  assert.deepEqual(steps("described"), [{ source: "slide", text: "Step 1 of 1. A Saving draft notice flashes, then Draft saved appears." }]);
  assert.deepEqual(steps("authored-steps"), [{ source: "authored", text: "Step 1 of 2. Alpha joins the list." }, { source: "authored", text: "Step 2 of 2. Beta joins the list." }]);
  assert.deepEqual(steps("clean").map(a => a.source), ["derived", "derived"]);
  const changes = described.described.timeline[1].substeps.flatMap(s => s.changes.map(c => [c.change, c.text, c.described]));
  assert.deepEqual(changes, [["shown", "Saving draft", "announcement"], ["hidden", "Saving draft", "announcement"], ["shown", "Draft saved", "announcement"]]);
  // the flicker's disappearance and return have no textual equivalent either
  assert.deepEqual(described.flicker.findings.map(f => [f.severity, f.change]), [["warning", "hidden"], ["error", "shown"]]);

  // normal mode: the same announcements reach the polite live region as each step settles, without ?diagnose
  await open("");
  assert.equal(await js("document.querySelectorAll('script[src$=\"diagnose.js\"]').length"), 0);
  const announced = await js(`(async () => {
    const deck = CracktroDeck.deck(), out = [];
    for (const index of ${JSON.stringify(["described", "authored-steps", "clean"].map(id => list.find(s => s.id === id).index))}) {
      deck.go(index, { restart: true });
      await deck.whenSettled({ timeout: 10000 });
      for (let k = 0; k < 2; k++) { if (!deck.step(1)) break; await deck.whenSettled({ timeout: 10000 }); await new Promise(r => setTimeout(r, 100)); }
      await new Promise(r => setTimeout(r, 300));
    }
    const live = document.querySelector(".cr-live");
    return { log: deck.announcements().map(a => [a.id, a.source, a.announcement]), live: live && [live.getAttribute("role"), live.getAttribute("aria-live"), live.textContent] };
  })()`);
  assert.deepEqual(announced.log.slice(0, 3), [
    ["described", "slide", "Step 1 of 1. A Saving draft notice flashes, then Draft saved appears."],
    ["authored-steps", "authored", "Step 1 of 2. Alpha joins the list."],
    ["authored-steps", "authored", "Step 2 of 2. Beta joins the list."],
  ]);
  assert.deepEqual(announced.log.slice(3).map(a => a.slice(0, 2)), [["clean", "derived"], ["clean", "derived"]]);
  assert.deepEqual(announced.log.slice(3).map(a => a[2]), steps("clean").map(a => a.text));
  assert.deepEqual(announced.live.slice(0, 2), ["status", "polite"]);
  assert.equal(announced.live[2], announced.log.at(-1)[2]);

  // Use the shipped starter and its fonts: Mona Sans's content area extends well above its visible capitals.
  await open("band-header.html?diagnose");
  await js("document.fonts.ready");
  assert.equal(await js('[...document.fonts].some(f => f.family === "Mona Sans" && f.status === "loaded")'), true);
  const band = await d("scan", "your-story", { samples: 1 });
  assert.deepEqual(band.findings.filter(f => f.kind === "overlap"), [], "the unmodified starter's kicker and title do not collide");
  await js('document.querySelector(".bh").classList.add("bh-many")');
  const denseBand = await d("scan", "your-story", { samples: 1 });
  assert.deepEqual(denseBand.findings.filter(f => f.kind === "overlap"), [], "dense band headers also keep their existing typography");
  await js('document.querySelector(".bh").classList.remove("bh-many")');
  await js('document.querySelector(".bh .kicker").style.cssText = "position:relative;top:80px"');
  const collision = await d("scan", "your-story", { samples: 1 });
  assert.ok(collision.findings.some(f => f.kind === "overlap" && f.element.includes("kicker")), "an actual kicker/title collision remains detectable");
});

test("diagnose city and the city WebMCP tools read a lazily loaded city game's state", {
  skip: !chrome && "Chrome/Chromium is not installed",
  timeout: 120000,
}, async t => {
  const server = await serve(SKILL);
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = launch(chrome, ["--force-prefers-no-reduced-motion"]);
  t.after(() => browser.close());
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  const js = async expression => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  // A stand-in for the browser's WebMCP API: records registered tools so the test can call them.
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.webMcpTools = new Map();
    Object.defineProperty(document, "modelContext", { value: { async registerTool(tool) { webMcpTools.set(tool.name, tool); } } });` });
  await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/verify/fixtures/diagnose/city.html?diagnose&cityTime` });
  for (let i = 0; i < 300 && !(await js("document.readyState === 'complete' && !!window.CracktroDeck?.deck()").catch(() => false)); i++) await new Promise(r => setTimeout(r, 30));
  const d = (method, ...args) => js(`CracktroDeck.deck().diagnose().then(d => d.${method}(...${JSON.stringify(args)}))`);
  const tool = (name, input = {}) => js(`webMcpTools.get(${JSON.stringify(name)}).execute(${JSON.stringify(input)}, { signal: new AbortController().signal })`);
  const tools = () => js("[...webMcpTools.keys()].filter(n => n.startsWith('cracktro_city_'))");

  // Before the city slide, engine/city.js is not loaded: no city tools, and diagnose says what to do.
  assert.deepEqual(await tools(), []);
  assert.match((await d("city")).hint, /no repository city/);

  // Seeking the city slide loads the engine, mounts the city and registers its read-only WebMCP tools.
  const shot = await d("city", "town", { what: "screenshot" }, { wall: 0 });
  assert.deepEqual([shot.wallTime, shot.time, shot.frame], [0, 0, 0]);
  assert.equal(shot.city, "town");
  assert.match(shot.dataUrl, /^data:image\/png;base64,iVBORw0KGgo/);
  assert.ok(await js("webMcpTools.get('cracktro_city_query').inputSchema.properties.what.enum.includes('screenshot')"));
  const live = await tool("cracktro_city_query", { what: "screenshot", city: "town" });
  assert.equal(live.frame, 0);
  assert.match(live.dataUrl, /^data:image\/png;base64,iVBORw0KGgo/);
  const town = await d("city", "town");
  assert.match(town.address, /^town@0/);
  assert.deepEqual(town.cities.map(c => [c.id, c.slide, c.repo, c.game, c.npcs, c.entities]), [["town", "town", "octo-org/fixture-city", "fixture", 2, 3]]);
  assert.equal(town.cities[0].vitals.openPulls, 1);
  assert.deepEqual(await tools(), ["cracktro_city_state", "cracktro_city_query"]);
  assert.ok(await js("[...webMcpTools.values()].filter(t => t.name.startsWith('cracktro_city_')).every(t => t.annotations.readOnlyHint && t.annotations.untrustedContentHint)"));
  assert.deepEqual((await d("snapshot", "town")).cities.map(c => [c.id, c.game, c.npcs]), [["town", "fixture", 2]]);

  // Queries at a step address read the game after that step.
  const merged = await d("city", "town@1", { what: "entity", ref: "#2" });
  assert.match(merged.address, /^town@1/);
  assert.deepEqual([merged.city, merged.id, merged.kind, merged.state, merged.closes, merged.stack.feature], ["town", "pull-2", "pull", "merged", "issue-1", ""]);
  assert.deepEqual((await d("city", "town@1", { what: "entities", kind: "issue" })).items.map(e => [e.id, e.ref, e.state]), [["issue-1", "#1", "closed"]]);

  // The planted script error reaches errors, the NPC and the event log, through WebMCP as well.
  assert.equal((await tool("cracktro_city_query", { what: "errors" })).total, 0);
  await assert.rejects(d("city", null, null, { wall: 1, game: 2 }), /exactly one/);
  await assert.rejects(d("city", null, null, { game: -1 }), /seconds/);
  const partial = await d("city", null, { what: "state" }, { wall: 0.01 });
  assert.deepEqual([partial.wallTime, partial.frame], [0.01, 0]);
  const early = await d("city", null, { what: "state" }, { wall: 0.09 });
  assert.deepEqual([early.wallTime, early.frame, early.errors], [0.1, 3, 0]);
  const later = await d("city", null, { what: "screenshot" }, { game: 2 });
  assert.deepEqual([later.wallTime, later.time, later.frame], [2.1, 2.1, 63]);
  assert.ok(await js(`(() => {
    const shot = () => CracktroCity.query("town", "screenshot").dataUrl;
    const first = shot();
    return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(first === shot()))));
  })()`));
  const errors = await tool("cracktro_city_query", { what: "errors" });
  assert.deepEqual(errors.items.map(e => [e.id, e.script, e.message]), [["ducky", "clumsy", "dropped the build"]]);
  const ducky = await tool("cracktro_city_query", { what: "npc", ref: "ducky", city: "town" });
  assert.deepEqual([ducky.script, ducky.avatar, ducky.error, ducky.visits], ["clumsy", "ducky", "dropped the build", ["issue-1"]]);
  assert.deepEqual((await tool("cracktro_city_query", { what: "npcs", state: "error" })).items.map(n => n.id), ["ducky"]);
  const events = await tool("cracktro_city_query", { what: "events", type: "npc:" });
  assert.ok(events.items.some(e => e.type === "npc:error" && e.id === "ducky" && e.message === "dropped the build"), JSON.stringify(events.items));
  const state = await tool("cracktro_city_state");
  assert.deepEqual(state.cities.map(c => [c.id, c.errors]), [["town", 1]]);
  assert.ok(state.queries.includes("events"));
  await assert.rejects(tool("cracktro_city_query", { what: "nothing" }), /what must be one of/);
  await assert.rejects(tool("cracktro_city_query", { what: "entity", ref: "#99" }), /no building or person #99/);
  assert.deepEqual(await js(`(() => {
    const C = CracktroCity, box = document.createElement("div"), url = location.href;
    document.body.append(box);
    const check = (search, options = {}) => {
      history.replaceState(null, "", search);
      const v = C.view(box, { name: "test" }, { id: "probe", paused: true, ...options });
      try {
        const wall = C.advanceTime("probe", { wall: 2 });
        const game = C.advanceTime("probe", { game: 1 });
        return [wall.wallTime, wall.frame, game.frame];
      } catch (e) {
        if (!e.message.includes("time travel requires")) throw e;
        return false;
      } finally { v.destroy(); }
    };
    const results = [check("?cityTime"), check("?diagnose"), check("?debug&cityTime"),
      check("?diagnose&cityTime&room"), check("?diagnose&cityTime", { playlist: {} })];
    const room = window.CracktroRoom;
    window.CracktroRoom = { status: () => "connecting" };
    results.push(check("?diagnose&cityTime"));
    window.CracktroRoom = room;
    history.replaceState(null, "", url);
    box.remove();
    return results;
  })()`), [false, false, [2, 0, 30], false, false, false]);
  await assert.rejects(d("city", "intro", { what: "npcs" }).then(r => { if (!r.cities?.length) throw new Error(r.hint); }), /no live city on slide intro/);
});
