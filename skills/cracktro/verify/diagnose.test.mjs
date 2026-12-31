import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { findChrome, launch, serve } from "../perf/perf.mjs";
import { cityQuery, compact, formatBrief, HELP, parseCLI, run } from "./diagnose.mjs";

const SKILL = fileURLToPath(new URL("..", import.meta.url));

test("a stalled diagnostic scan reports the slide and closes its page", async () => {
  let closed = false;
  const page = {
    async emulateMedia() {},
    setDefaultTimeout() {},
    async goto() {},
    async waitForFunction() {},
    async evaluate(_fn, arg) {
      if (Array.isArray(arg)) return new Promise(() => {});
    },
    async close() { closed = true; },
  };
  const options = parseCLI(["http://localhost:8000/deck/", "scan", "live", "--timeout", "25"]);
  const t = AbortSignal.timeout(1000);
  await assert.rejects(Promise.race([
    run(options, { browser: { async newPage() { return page; } } }),
    new Promise((_, reject) => t.addEventListener("abort", () => reject(t.reason), { once: true })),
  ]), /Diagnostic scan live timed out after 25 ms/);
  assert.ok(closed);
});

test("scan and describe keep unfiltered error/warning totals for exit status when --errors or --filter hides findings", async () => {
  const reports = {
    warnOnly: {
      slide: "warnOnly",
      errors: 0,
      warnings: 1,
      timeline: [{ step: 0, substeps: [{ changes: [{ kind: "text", text: "alpha" }] }] }],
      findings: [{ severity: "warning", rule: "contrast", text: "Muted caption", element: "#muted" }],
    },
    mixed: {
      slide: "mixed",
      errors: 1,
      warnings: 1,
      timeline: [{ step: 0, substeps: [{ changes: [{ kind: "text", text: "beta" }] }] }],
      findings: [
        { severity: "error", kind: "overlap", text: "Colliding title", element: "#title" },
        { severity: "warning", rule: "contrast", text: "Dim label", element: "#dim" },
      ],
    },
  };
  const browser = {
    async newPage() {
      return {
        async emulateMedia() {},
        setDefaultTimeout() {},
        async goto() {},
        async waitForFunction() {},
        async evaluate(_fn, arg) {
          if (!Array.isArray(arg)) return;
          const [method, [id]] = arg;
          if (method === "list") return Object.keys(reports).map((k, index) => ({ id: k, index }));
          if (method === "scan" || method === "describe") return structuredClone(reports[id]);
        },
        async close() {},
      };
    },
  };

  // scan --errors --strict: warning is hidden from displayed report, but unfiltered warning still fails --strict.
  const strictErrors = await run(parseCLI(["http://localhost:8000/deck/", "scan", "warnOnly", "--errors", "--strict"]), { browser });
  assert.equal(strictErrors.exitCode, 1);
  assert.equal(strictErrors.output.errors, 0);
  assert.equal(strictErrors.output.warnings, 0);
  assert.deepEqual(strictErrors.output.findings, []);

  // scan --filter contrast: hidden overlap error still fails exitCode even though filtered report shows only the warning.
  const filteredScan = await run(parseCLI(["http://localhost:8000/deck/", "scan", "--filter", "contrast"]), { browser });
  assert.equal(filteredScan.exitCode, 1);
  assert.equal(filteredScan.output.errors, 0);
  assert.equal(filteredScan.output.warnings, 2);
  assert.deepEqual(filteredScan.output.slides.map(s => [s.slide, s.errors, s.warnings, s.findings.length]), [
    ["warnOnly", 0, 1, 1],
    ["mixed", 0, 1, 1],
  ]);

  // describe --errors --strict and --filter behave identically.
  const describeStrict = await run(parseCLI(["http://localhost:8000/deck/", "describe", "warnOnly", "--errors", "--strict"]), { browser });
  assert.equal(describeStrict.exitCode, 1);
  assert.equal(describeStrict.output.warnings, 0);
  assert.deepEqual(describeStrict.output.findings, []);

  const describeFilter = await run(parseCLI(["http://localhost:8000/deck/", "describe", "mixed", "--filter", "contrast"]), { browser });
  assert.equal(describeFilter.exitCode, 1);
  assert.equal(describeFilter.output.errors, 0);
  assert.equal(describeFilter.output.warnings, 1);
  assert.equal(describeFilter.output.findings.length, 1);
});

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

  const served = parseCLI(["--serve", "--root", "/tmp/nested", "scan", "--brief", "--json", "/tmp/out.json"]);
  assert.equal(served.serve, true);
  assert.equal(served.root, resolve("/tmp/nested"));
  assert.equal(served.brief, true);
  assert.equal(served.jsonFile, resolve("/tmp/out.json"));
  assert.equal(served.url, undefined);
  assert.throws(() => parseCLI(["http://x/", "--serve", "list"]), /either a deck URL or --serve/);
  assert.throws(() => parseCLI(["http://x/", "--root", "/tmp", "list"]), /--root requires --serve/);
  assert.throws(() => parseCLI(["--serve", "scan", "--json", "  "]), /--json requires a file path/);
});

test("formatBrief summarizes multi-slide scan and describe reports onto compact lines", () => {
  const deckScan = formatBrief("scan", {
    total: 3,
    summary: { error: 1, warning: 1 },
    slides: [
      { slide: "intro", findings: [] },
      { slide: "scene", findings: [
        { severity: "error", kind: "clipped", address: "scene@1", element: "#box", by: ".frame", text: "Important label that overflows the frame" },
        { severity: "warning", rule: "contrast", address: "scene@0", element: "#muted", contrast: 2.8, need: 4.5, text: "Muted caption" },
      ] },
      { slide: "outro", findings: [] },
    ],
    findings: [
      { severity: "error", kind: "clipped", address: "scene@1", element: "#box", by: ".frame", text: "Important label that overflows the frame" },
      { severity: "warning", rule: "contrast", address: "scene@0", element: "#muted", contrast: 2.8, need: 4.5, text: "Muted caption" },
    ],
  });
  assert.equal(deckScan, [
    "intro ok errors=0 warnings=0 rules=- first=-",
    "scene FAIL errors=1 warnings=1 rules=clipped,contrast first=scene@1:clipped:#box",
    "outro ok errors=0 warnings=0 rules=- first=-",
    "total: 3 slide(s), 1 error(s), 1 warning(s)",
  ].join("\n"));

  const cleanDescribe = formatBrief("describe", { total: 2, summary: {}, slides: [{ slide: "a", findings: [] }, { slide: "b", findings: [] }], findings: [] });
  assert.equal(cleanDescribe, [
    "a ok errors=0 warnings=0 rules=- first=-",
    "b ok errors=0 warnings=0 rules=- first=-",
    "total: 2 slide(s), 0 error(s), 0 warning(s)",
  ].join("\n"));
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
test("@browser diagnostics address, seek, localize and explain rendering and accessibility defects in the fixture deck", {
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
    ["see-through-text", 1, "deck/see-through-text.js"],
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
  assert.deepEqual(scans["see-through-text"].findings.filter(f => f.rule === "see-through-text").map(f => f.text).sort(), [
    "Dimmed card over chart", "Label over a line", "Outlined text card", "Tinted text card",
  ]);
  const surfaces = scans["see-through-text"].findings.filter(f => f.rule === "see-through-text");
  assert.ok(surfaces.every(f => f.severity === "error" && f.source.startsWith("deck/see-through-text.js:") && f.selector && f.step === 0));
  assert.deepEqual(surfaces.map(f => [f.text, f.alpha]).sort(([a], [b]) => a.localeCompare(b)), [
    ["Dimmed card over chart", 0.4], ["Label over a line", 0], ["Outlined text card", 0], ["Tinted text card", 0.1],
  ]);
  for (const theme of ["light", "dark"]) {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
    const themed = await d("scan", "see-through-text", { samples: 1 });
    assert.deepEqual(themed.findings.filter(f => f.rule === "see-through-text").map(f => f.text).sort(), [
      "Dimmed card over chart", "Label over a line", "Outlined text card", "Tinted text card",
    ], `${theme} theme catches the translucent surfaces but accepts opaque and halo fixes`);
  }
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
    const chart = el("svg", { id: "svg-chart", x: 0, y: 105, width: 100, height: 24, viewBox: "0 0 1000 240", overflow: "hidden", "data-cr-chart": "" });
    chart.style.cssText = "position:absolute;top:550px;left:1200px;width:200px;height:48px";
    const marks = el("g", { "data-cr-chart-mark": "", transform: "translate(20 0)" });
    const mark = (id, x, attrs = {}) => el("rect", { id, x, y: 40, width: 280, height: 100, ...attrs });
    marks.append(mark("clipped-mark", 740), mark("inside-mark", 650), mark("hidden-mark", 740, { opacity: 0 }), mark("ignored-mark", 740, { "data-cracktro-overflow": "ignore" }));
    chart.append(marks);
    const visibleChart = el("svg", { x: 250, y: 105, width: 100, height: 24, viewBox: "0 0 1000 240", overflow: "visible" });
    visibleChart.style.cssText = "position:absolute;top:550px;left:1500px;width:200px;height:48px";
    visibleChart.append(mark("overflow-visible-mark", 760, { "data-cr-chart-mark": "" }));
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
    document.querySelector(".slide").append(svg, stretched, proportional, sheared, chart, visibleChart);
    const range = document.createRange();
    range.selectNodeContents(text.firstChild);
    const glyphs = range.getBoundingClientRect(), box = rect.getBoundingClientRect();
    return {
      glyphsFit: glyphs.left >= box.left && glyphs.right <= box.right && glyphs.top >= box.top && glyphs.bottom <= box.bottom,
      spill: marks.firstChild.getBoundingClientRect().right - chart.getBoundingClientRect().right,
      overflow: getComputedStyle(chart).overflowX,
    };
  })()`);
  assert.equal(svgFits.glyphsFit, true);
  assert.equal(svgFits.overflow, "hidden");
  assert.ok(svgFits.spill > 2, `expected projected mark spill, got ${svgFits.spill}`);
  const svgSnapshot = await d("snapshot", null);
  for (const id of ["#svg-text", "#svg-tspan"]) assert.ok(svgSnapshot.elements.some(e => e.id === id && e.vis === 1), id);
  const svgFindings = svgSnapshot.findings;
  assert.ok(!svgFindings.some(f => f.kind === "text-overflow" && ["#svg-text", "#svg-tspan"].includes(f.element)));
  assert.ok(svgFindings.some(f => f.kind === "text-overflow" && f.element === "#foreign-overflow"));
  assert.ok(svgFindings.some(f => f.kind === "clipped" && f.element === "#svg-clipped"));
  assert.deepEqual(svgFindings.filter(f => f.kind === "svg-chart-clipped").map(f => [f.element, f.by, f.severity]),
    [["#clipped-mark", "#svg-chart", "warning"]]);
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

  const navigation = await js(`(async () => {
    const deck = CracktroDeck.deck(), live = document.querySelector(".cr-live[role=status]");
    const snapshot = async () => {
      await deck.whenSettled();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const { id, steps } = deck.state();
      return [id, steps, live.textContent, deck.announcements().length];
    };
    deck.next();
    const forward = await snapshot();
    deck.step();
    await snapshot();
    deck.step(-1);
    const collapsed = await snapshot();
    deck.step(-1);
    const back = await snapshot();
    // Navigate between the announcement event and the frame that populates the live region.
    addEventListener("cracktro:announce", () => deck.next(), { once: true });
    deck.step(-1);
    await deck.whenSettled();
    await new Promise(requestAnimationFrame);
    const interrupted = await snapshot();
    deck.step();
    deck.prev();
    deck.next();
    const revisited = await snapshot();
    deck.step();
    await snapshot();
    deck.setView("reading");
    const reading = await snapshot();
    deck.setView("stage");
    return { forward, collapsed, back, interrupted, revisited, reading };
  })()`);
  const count = announced.log.length;
  assert.deepEqual(navigation.forward, ["transient-overlap", [0, 1], "", count]);
  assert.deepEqual(navigation.collapsed, ["transient-overlap", [0, 1], "Back to step 0 of 1", count + 2]);
  assert.deepEqual(navigation.back, ["clean", [2, 2], "", count + 2]);
  assert.deepEqual(navigation.interrupted, ["transient-overlap", [0, 1], "", count + 3]);
  assert.deepEqual(navigation.revisited, navigation.interrupted, "a pending step cannot follow a rapid exit and return");
  assert.deepEqual(navigation.reading, ["transient-overlap", [1, 1], "", count + 4]);

  await open("band-pattern.html?diagnose");
  for (const theme of ["light", "dark"]) {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
    const dots = await d("scan", "band-dots");
    const exposed = dots.findings.filter(f => f.rule === "see-through-text");
    assert.deepEqual(exposed.map(f => f.text), ["Plain paragraph", "Muted paragraph"], theme);
    assert.ok(exposed.every(f => f.severity === "error" && /band pattern.*--surface/.test(f.hint)));
    assert.deepEqual((await d("scan", "band-plain")).findings, [], theme);
    // Light: #767676 on the #ccc dots fails, not on white. Dark: #999 on #333 fails, not on the darker dots.
    const dimmed = theme === "light" ? 2.76 : 3.52;
    assert.deepEqual(dots.findings.filter(f => f.rule === "contrast").map(f => [f.text, f.severity, f.need, f.contrast]), [
      ["Muted paragraph", "warning", 4.5, theme === "light" ? 2.83 : 4.43],
      ["Dimmed child", "warning", 4.5, dimmed],
      ["Dimmed ancestor", "warning", 4.5, dimmed],
    ], theme);
    await js(`(() => {
      const deck = CracktroDeck.deck();
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.style.cssText = "position:absolute;top:140px;left:120px;width:700px;height:120px;background:white";
      svg.setAttribute("viewBox", "0 0 700 120");
      const add = (name, attrs, content) => {
        const node = document.createElementNS(svg.namespaceURI, name);
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
        if (content) node.textContent = content;
        svg.append(node);
      };
      add("rect", { width: 700, height: 120, fill: "#172743" });
      add("rect", { x: 220, width: 220, height: 120, fill: "white" });
      add("circle", { cx: 500, cy: 65, r: 30, fill: "white" });
      add("text", { id: "navy-on-navy", x: 20, y: 32, fill: "#172743" }, "Navy on navy");
      add("text", { id: "white-on-navy", x: 20, y: 65, fill: "white" }, "White on navy");
      add("text", { id: "white-on-white", x: 240, y: 65, fill: "white" }, "White on white");
      add("text", { id: "mixed-surface", x: 480, y: 65, fill: "white" }, "Mixed surface");
      deck.slides.find(s => s.id === "band-plain").el.append(svg);
    })()`);
    const probe = await d("scan", "band-plain");
    assert.deepEqual(probe.findings.filter(f => f.rule === "contrast").map(f => [f.element, f.contrast]), [
      ["#navy-on-navy", 1],
      ["#white-on-white", 1],
    ], theme);
    await js(`document.querySelector("#white-on-navy").ownerSVGElement.remove()`);
  }

  // Use the shipped starter and its fonts: Mona Sans's content area extends well above its visible capitals.
  await open("band-header.html?diagnose");
  await js("document.fonts.ready");
  assert.equal(await js('[...document.fonts].some(f => f.family === "Mona Sans" && f.status === "loaded")'), true);
  const band = await d("scan", "your-story", { samples: 1 });
  assert.deepEqual(band.findings.filter(f => f.kind === "overlap"), [], "the unmodified starter's kicker and title do not collide");
  assert.deepEqual(band.findings.filter(f => f.rule === "see-through-text").map(f => f.text), [], "the generated band header's cards and gradient title are opaque or not panels");
  await js('document.querySelector(".bh").classList.add("bh-many")');
  const denseBand = await d("scan", "your-story", { samples: 1 });
  assert.deepEqual(denseBand.findings.filter(f => f.kind === "overlap"), [], "dense band headers also keep their existing typography");
  await js('document.querySelector(".bh").classList.remove("bh-many")');
  await js('document.querySelector(".bh .kicker").style.cssText = "position:relative;top:80px"');
  const collision = await d("scan", "your-story", { samples: 1 });
  assert.ok(collision.findings.some(f => f.kind === "overlap" && f.element.includes("kicker")), "an actual kicker/title collision remains detectable");
});

test("@browser diagnose --serve --root serves a nested layout with serve: ../.. and writes --json alongside --brief", async t => {
  let playable = true;
  try { await (await import("./shoot.mjs")).loadPlaywright(); }
  catch { playable = false; }
  if (!chrome || !playable) return t.skip("Playwright/Chrome unavailable");

  const root = mkdtempSync(join(tmpdir(), "cracktro-diagnose-serve-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const shared = join(root, "shared");
  const deck = join(root, "demos", "nested");
  mkdirSync(shared, { recursive: true });
  mkdirSync(join(deck, ".github"), { recursive: true });
  cpSync(join(SKILL, "engine", "runtime.js"), join(shared, "runtime.js"));
  cpSync(join(SKILL, "engine", "diagnose.js"), join(shared, "diagnose.js"));
  writeFileSync(join(deck, ".github", "cracktro.md"), "---\ndeck: .\nslides: slides.md\nserve: ../..\n---\n# Nested\n");
  writeFileSync(join(deck, "slides.md"), "# Nested\n\n## Intro\n\n### `intro`\n\n#### Notes\n\nClean slide.\n");
  writeFileSync(join(deck, "index.html"), `<!doctype html><meta charset="utf-8"><title>Nested</title>
<div id="cracktro-loader">Loading</div>
<script type="module" src="../../shared/runtime.js"></script>
<script type="module">
  CracktroDeck.slide({
    id: "intro",
    build: ({ h }) => ({ group: "paper", el: h("section", { class: "slide" }, h("h1", {}, "Nested preview works")) }),
  });
  CracktroDeck.slide({
    id: "outro",
    build: ({ h }) => ({ group: "paper", el: h("section", { class: "slide" }, h("p", {}, "Clean ending")) }),
  });
  CracktroDeck.create({
    themes: { paper: { light: true, base: [246, 248, 250], pattern: "none", glow: 0 } },
    sound: false,
  });
</script>\n`);

  const jsonPath = join(root, "scan.json");
  const stdout = execFileSync(process.execPath, [
    join(SKILL, "verify", "diagnose.mjs"),
    "--serve", "--root", deck, "scan", "--brief", "--json", jsonPath,
  ], { encoding: "utf8" });
  assert.equal(stdout.trim(), [
    "intro ok errors=0 warnings=0 rules=- first=-",
    "outro ok errors=0 warnings=0 rules=- first=-",
    "total: 2 slide(s), 0 error(s), 0 warning(s)",
  ].join("\n"));
  const saved = JSON.parse(readFileSync(jsonPath, "utf8"));
  assert.equal(saved.slides.length, 2);
  assert.equal(saved.slides[0].slide, "intro");
});

test("@browser diagnose --serve --root preserves an explicit standalone deck inside an ancestor layout", async t => {
  let playable = true;
  try { await (await import("./shoot.mjs")).loadPlaywright(); }
  catch { playable = false; }
  if (!chrome || !playable) return t.skip("Playwright/Chrome unavailable");

  const root = mkdtempSync(join(tmpdir(), "cracktro-diagnose-explicit-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const shared = join(root, "shared");
  const demo = join(root, "demo");
  const study = join(root, "examples", "study");
  mkdirSync(join(root, ".github"), { recursive: true });
  mkdirSync(shared, { recursive: true });
  mkdirSync(demo, { recursive: true });
  mkdirSync(study, { recursive: true });
  cpSync(join(SKILL, "engine", "runtime.js"), join(shared, "runtime.js"));
  cpSync(join(SKILL, "engine", "diagnose.js"), join(shared, "diagnose.js"));
  writeFileSync(join(root, ".github", "cracktro.md"), "---\ndeck: demo\nserve: .\n---\n# Ancestor\n");
  writeFileSync(join(demo, "index.html"), `<!doctype html><meta charset="utf-8"><title>Ancestor</title>
<div id="cracktro-loader">Loading</div>
<script type="module" src="../shared/runtime.js"></script>
<script type="module">
  CracktroDeck.slide({ id: "ancestor-only", build: ({ h }) => ({ group: "paper", el: h("section", { class: "slide" }, h("h1", {}, "Wrong deck")) }) });
  CracktroDeck.create({ themes: { paper: { light: true, base: [246, 248, 250], pattern: "none", glow: 0 } }, sound: false });
</script>\n`);
  writeFileSync(join(study, "index.html"), `<!doctype html><meta charset="utf-8"><title>Study</title>
<div id="cracktro-loader">Loading</div>
<script type="module" src="../../shared/runtime.js"></script>
<script type="module">
  CracktroDeck.slide({ id: "study-slide", build: ({ h }) => ({ group: "paper", el: h("section", { class: "slide" }, h("h1", {}, "Right deck")) }) });
  CracktroDeck.create({ themes: { paper: { light: true, base: [246, 248, 250], pattern: "none", glow: 0 } }, sound: false });
</script>\n`);

  const stdout = execFileSync(process.execPath, [
    join(SKILL, "verify", "diagnose.mjs"),
    "--serve", "--root", study, "list",
  ], { encoding: "utf8" });
  assert.deepEqual(JSON.parse(stdout).map(s => s.id), ["study-slide"]);
});
