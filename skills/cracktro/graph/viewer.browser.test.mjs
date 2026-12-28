// Real-browser check of the graph viewer: MSAGL lays out in a dedicated Worker (never on the page), the viewer is built
// with the Cracktro UI framework (CracktroDeck.h / .s from runtime.js) in both SVG and WebGL, the toolbar search selects
// nodes, full screen moves the viewer into a viewport overlay and back, a slide reuses a fresh precomputed layout
// (JSON or packed .cgl) but re-lays out a stale one, a tour compiles in the worker and plays back along its route, and
// avatar, Octicon and evidence nodes draw in both renderers. Needs Chrome or Chromium.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { test } from "node:test";
import { findChrome, launch } from "../perf/perf.mjs";
import { msagl, Graph } from "./layout.mjs";
import { iconBundle } from "../icons/bundle.mjs";

const file = (/** @type {string} */ p) => readFileSync(new URL(p, import.meta.url), "utf8");
const SMALL = { nodes: [{ id: "api", group: "svc" }, { id: "db", shape: "ellipse", group: "data" }, { id: "cache", shape: "diamond" }], edges: [["api", "db", "reads"], ["api", "cache"], ["cache", "db"]] };
const PRE = Graph.layoutSync(msagl(), SMALL, { direction: "LR" });
const CLUSTERED = Graph.layoutSync(msagl(), JSON.parse(file("./clusters-example.json")), { direction: "LR" });
const FILES = new Map([
  ["/runtime.js", iconBundle('["dev.docker", "ci.runner", "git.pr"]') + file("../engine/runtime.js")],
  ["/shared/msagl.js", file("../engine/msagl.js")],
  ["/shared/graph.js", file("../engine/graph.js")],
  ["/pre.json", JSON.stringify(PRE)],
  ["/pre.cgl", Buffer.from(Graph.encodeLayout(PRE))],
  ["/shared/assets/avatars/ducky.jpg", readFileSync(new URL("../engine/assets/avatars/ducky.jpg", import.meta.url))],
  ["/avatar.svg", '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#ff0000"/></svg>'],
]);
const EV = { kind: "issue", title: "Tracking issue", lines: ["Ship it"], first: 1, href: "https://github.com/o/r/issues/1" };
const MEDIA = { nodes: [{ id: "mona", label: "Mona", image: "/avatar.svg" }, { id: "gone", image: "/missing.png", icon: "unknown-icon" }, { id: "pr", icon: "pr", evidence: EV }, { id: "bot", icon: "copilot", shape: "circle" }, { id: "duck", mascot: "ducky" }],
  edges: [["mona", "pr"], ["gone", "pr"], ["pr", "bot"], ["duck", "pr"]] };
const HTML = `<!doctype html><meta charset="utf-8">
<div id="a" style="width:900px;height:600px"></div><div id="b" style="width:900px;height:600px"></div><div id="c" style="width:900px;height:600px"></div><div id="d" style="width:900px;height:400px"></div><div id="t" style="width:900px;height:600px"></div><div id="m" style="width:600px;height:400px"></div><div id="n" style="width:600px;height:400px"></div><div id="q" style="width:600px;height:400px"></div><div id="cs" style="width:600px;height:400px"></div><div id="cw" style="width:600px;height:400px"></div>
<style>#q { color: #fff; background: #000; } body.light #q { color: #000; background: #fff; }</style>
<script type="module">
// Count main-thread MSAGL: the page must never define it.
Object.defineProperty(window, "msagl", { set() { window.__msaglOnPage = true; }, get() { return undefined; }, configurable: true });
</script>
<script type="module" src="/runtime.js"></script><script type="module" src="/shared/graph.js"></script>`;

const chrome = findChrome();
test("the graph viewer lays out in a worker, renders SVG and WebGL with CracktroDeck.h, searches, and reuses only fresh precomputed layouts", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)",
  timeout: 90000,
}, async () => {
  const server = createServer((req, res) => {
    const body = FILES.get(String(req.url));
    const u = String(req.url);
    res.setHeader("Content-Type", body ? (u.endsWith(".js") ? "text/javascript" : u.endsWith(".svg") ? "image/svg+xml" : u.endsWith(".jpg") ? "image/jpeg" : "application/json") : "text/html");
    // Graph workers are engine/graph.js itself: a blob:, data: or inline worker would be blocked here.
    if (!body) res.setHeader("Content-Security-Policy", "worker-src 'self'");
    res.end(body ?? HTML);
  });
  await new Promise(done => server.listen(0, "127.0.0.1", () => done(undefined)));
  const browser = launch(/** @type {string} */ (chrome), ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (/** @type {string} */ m, /** @type {any} */ p) => browser.send(m, p, sessionId);
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });
    const loaded = new Promise(done => browser.on((/** @type {any} */ e) => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") done(undefined); }));
    await send("Page.navigate", { url: `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/` });
    await loaded;
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      awaitPromise: true, returnByValue: true,
      expression: `(async () => {
        const G = CracktroGraph, small = ${JSON.stringify(SMALL)};
        const out = { deckUi: typeof CracktroDeck?.h === "function" };
        const csvg = G.view(document.getElementById("cs"), ${JSON.stringify(CLUSTERED)}, { renderer: "svg" });
        const cweb = G.view(document.getElementById("cw"), ${JSON.stringify(CLUSTERED)}, { renderer: "webgl" });
        await new Promise(resolve => requestAnimationFrame(resolve));
        out.clusters = { svg: csvg.el.querySelectorAll(".cg-cluster").length, svgLabels: csvg.el.querySelectorAll(".cg-cluster-label").length,
          webgl: cweb.el.querySelectorAll(".cg-cluster").length, webglGroup: !!cweb.el.querySelector(".cg-cs g[transform]") };
        csvg.destroy(); cweb.destroy();
        const iconLayout = await G.layout({ nodes: [{ id: "runner", icon: "ci.runner", state: "success" },
          { id: "docker", icon: "dev.docker" }, { id: "copy", icon: "dev.docker" }], edges: [["runner", "docker"], ["runner", "copy"]] });
        const svgMarks = G.view(document.getElementById("cs"), iconLayout, { renderer: "svg" });
        const gpuMarks = G.view(document.getElementById("cw"), iconLayout, { renderer: "webgl" });
        svgMarks.select("runner");
        const { icons, aw } = CracktroDeck;
        const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
        icons.draw(ctx, "dev.docker", 0, 0, 64);
        out.icons = { announced: svgMarks.describe().includes("success"),
          count: svgMarks.el.querySelectorAll(".cg-i svg").length,
          alias: aw.iconSvg("git.pr").querySelector("path").getAttribute("d") === icons.paths("git.pull-request")[0],
          legacy: icons.svg("merge").querySelector("path").getAttribute("d") === aw.icons.merge[0],
          color: [...ctx.getImageData(20, 30, 1, 1).data], entries: gpuMarks.textures().entries };
        svgMarks.destroy(); gpuMarks.destroy();
        const l = await G.layout(small, { direction: "LR" });
        out.small = { algorithm: l.engine.algorithm, arrows: l.edges.filter(e => e.arrow).length, key: l.key === G.graphKey(small, { direction: "LR" }) };
        const v = G.view(document.getElementById("a"), l, { renderer: "svg" });
        out.svg = { renderer: v.renderer, nodes: document.querySelectorAll("#a .cg-n").length, bar: !!document.querySelector("#a .cg-bar[role=toolbar]") };
        const input = document.querySelector("#a .cg-bar input");
        input.value = "cache";
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        out.search = v.describe();
        v.focus(["db"], { neighbors: true, animate: false });
        out.focused = document.querySelectorAll("#a .cg-n.on").length;
        v.focus([{ group: "data" }], { animate: false });
        out.group = document.querySelectorAll("#a .cg-n.on").length;
        const fsBtn = document.querySelector("#a .cg-bar button[aria-pressed]");
        const k0 = v.camera().k, leaked = [];
        const spy = e => leaked.push(e.key);
        document.addEventListener("keydown", spy);
        fsBtn.click();
        const fsHost = v.el.getBoundingClientRect();
        fsBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        out.full = { on: v.isFullscreen(), inOverlay: v.el.parentElement?.matches(".cg-fs[role=dialog][aria-modal=true]"), pressed: fsBtn.getAttribute("aria-pressed"),
          fills: Math.round(fsHost.width) === innerWidth && Math.round(fsHost.height) === innerHeight, zoomed: v.camera().k > k0 * 1.1, leaked: leaked.length };
        v.el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        document.removeEventListener("keydown", spy);
        out.exit = { on: v.isFullscreen(), back: v.el.parentElement?.id, overlays: document.querySelectorAll(".cg-fs").length, k: Math.abs(v.camera().k - k0) < k0 * 1e-6, pressed: fsBtn.getAttribute("aria-pressed") };
        v.el.focus();
        v.el.dispatchEvent(new KeyboardEvent("keydown", { key: "f", bubbles: true }));
        out.key = v.isFullscreen();
        out.toggled = v.fullscreen();
        v.fullscreen(true);
        const sq = v.el.querySelector(".cg-find input[role=combobox]"), wait = async (f) => { for (let i = 0; i < 100 && !f(); i++) await new Promise(r => setTimeout(r, 20)); return f(); };
        const litIds = () => [...document.querySelectorAll(".cg-n.on title")].map(t => t.textContent).sort().join();
        const selId = () => document.querySelector(".cg-n.sel title")?.textContent;
        sq.value = "a"; sq.dispatchEvent(new Event("input", { bubbles: true }));
        await wait(() => sq.getAttribute("aria-expanded") === "true");
        const opts = () => [...v.el.querySelectorAll(".cg-find li[role=option] span")].map(x => x.textContent);
        out.lit = { listed: opts().sort().join(), lit: litIds(), active: selId() === opts()[0] };
        sq.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        out.lit.moved = selId() === opts()[1] && litIds() === out.lit.lit;
        sq.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        out.lit.cleared = litIds() === "" && !selId();
        v.fullscreen(false);
        const edges = [];
        for (let i = 1; i < 3000; i++) edges.push(["n" + Math.floor(i / 4), "n" + i]);
        const t0 = performance.now();
        const big = await G.layout({ edges, directed: false });
        out.big = { algorithm: big.engine.algorithm, routing: big.engine.routing, nodes: big.nodes.length, ms: Math.round(performance.now() - t0) };
        const w = G.view(document.getElementById("b"), big);
        await new Promise(r => setTimeout(r, 100));
        out.webgl = { renderer: w.renderer, canvases: document.querySelectorAll("#b canvas").length };
        {
          w.focus(["n12"]);
          await new Promise(r => setTimeout(r, 50));
          const wc = w.camera(), wr = w.el.getBoundingClientRect(), sx = wr.width * .7, sy = wr.height * .6;
          const world = c => [(sx - wr.width / 2) / c.k + c.x, (sy - wr.height / 2) / c.k + c.y];
          let wheelLeaks = 0;
          const wheelSpy = () => wheelLeaks++;
          document.addEventListener("wheel", wheelSpy);
          const wheel = (deltaY, target = w.el.querySelector("canvas")) => {
            const e = new WheelEvent("wheel", { deltaY, deltaMode: 0, clientX: wr.left + sx, clientY: wr.top + sy, bubbles: true, cancelable: true });
            target.dispatchEvent(e);
            return e.defaultPrevented;
          };
          const prevented = Array.from({ length: 20 }, () => wheel(-1)).every(Boolean), zoomed = w.camera();
          await new Promise(r => setTimeout(r, 550));
          const settled = w.camera(), anchor = world(wc), after = world(zoomed);
          const outPrevented = wheel(40), zoomedOut = w.camera();
          const barPrevented = wheel(-20, w.el.querySelector(".cg-bar input"));
          out.wheel = { prevented, outPrevented, inRatio: zoomed.k / wc.k, outRatio: zoomedOut.k / settled.k,
            anchored: Math.hypot(anchor[0] - after[0], anchor[1] - after[1]) < 1e-6,
            interrupted: Math.hypot(settled.x - zoomed.x, settled.y - zoomed.y, settled.k - zoomed.k) < 1e-6,
            barIgnored: !barPrevented && w.camera().k === zoomedOut.k, leaks: wheelLeaks, unfocused: document.activeElement !== w.el };
          document.removeEventListener("wheel", wheelSpy);
        }
        const named = [], RealWorker = window.Worker;
        window.Worker = class extends RealWorker { constructor(u, o) { super(u, o); named.push(o?.name); } };
        const fBox = w.el.querySelector(".cg-find"), fq = fBox.querySelector("input[role=combobox]"), fOut = fBox.querySelector("small");
        out.find = { hiddenBefore: fBox.hidden };
        w.fullscreen(true);
        const fRect = fBox.getBoundingClientRect(), fLeak = [], fSpy = e => fLeak.push(e.key);
        document.addEventListener("keydown", fSpy);
        out.find.corner = !fBox.hidden && Math.abs(innerWidth - fRect.right - 10) < 2 && Math.abs(fRect.top - 10) < 2;
        w.el.dispatchEvent(new KeyboardEvent("keydown", { key: "/", bubbles: true }));
        out.find.slash = document.activeElement === fq;
        fq.dispatchEvent(new KeyboardEvent("keydown", { key: "f", bubbles: true }));
        fq.value = "n12"; fq.dispatchEvent(new Event("input", { bubbles: true }));
        await wait(() => fOut.textContent);
        out.find.many = { text: fOut.textContent, options: fBox.querySelectorAll("li[role=option]").length, expanded: fq.getAttribute("aria-expanded"), first: fBox.querySelector("li")?.textContent, mark: fBox.querySelector("li b")?.textContent };
        fq.value = "n1234"; fq.dispatchEvent(new Event("input", { bubbles: true }));
        const target = big.nodes.find(n => n.id === "n1234");
        const framed = await wait(() => {
          const fc = w.camera();
          return fOut.textContent === "1 match, highlighted" && Math.hypot(fc.x - target.x, fc.y - target.y) * fc.k < 40;
        });
        out.find.few = { text: fOut.textContent, framed };
        fq.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        out.find.picked = w.describe().split(":")[0];
        fq.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        out.find.cleared = fq.value === "" && fOut.textContent === "";
        fq.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        out.find.stays = { full: w.isFullscreen(), focus: document.activeElement === w.el };
        document.removeEventListener("keydown", fSpy);
        out.find.leaked = fLeak.length;
        w.fullscreen(false);
        out.find.hiddenAfter = fBox.hidden;
        out.find.worker = named.includes("cracktro-graph-search");
        window.Worker = RealWorker;
        const stale = [];
        const fresh = await G.resolve({ graph: small, precomputed: "/pre.json" }, { onStale: r => stale.push(r) });
        out.fresh = { same: fresh.key === ${JSON.stringify(PRE.key)} && fresh.engine.ms === ${PRE.engine.ms}, stale: stale.length };
        const changed = { ...small, edges: [...small.edges, ["db", "api"]] };
        const re = await G.resolve({ graph: changed, precomputed: "/pre.json" }, { onStale: r => stale.push(r) });
        out.stale = { relaid: re.edges.length === 4, warned: stale.length === 1, keptOptions: re.options.direction === "LR" };
        const warned = stale.length;
        const packed = await G.resolve({ graph: small, precomputed: "/pre.cgl" }, { onStale: r => stale.push(r) });
        const pv = G.view(document.getElementById("b"), packed, { renderer: "webgl" });
        const gl = pv.el.querySelector("canvas").getContext("webgl");
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); pv.resize(); await new Promise(r => requestAnimationFrame(r));
        const px = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
        gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let lit = 0; for (let i = 3; i < px.length; i += 4) if (px[i]) lit++;
        out.packed = { key: packed.key === ${JSON.stringify(PRE.key)}, typed: !!packed.paths, stale: stale.length - warned, renderer: pv.renderer, drawn: lit > 100 };
        pv.destroy();
        const ctrl = new AbortController();
        const p = G.layout({ edges }, { signal: ctrl.signal }); ctrl.abort();
        out.abort = await p.then(() => "resolved", e => e.name);
        const s = G.slide({ id: "g", title: "Deps", graph: small, story: [{ focus: "api", caption: "The API" }, { focus: "db", neighbors: true }] });
        document.getElementById("c").appendChild(s.el);
        s.enter(); await s.ready();
        out.slide = { caption: s.describe(), steps: s.steps(), next: s.onNext(), after: s.steps(), title: s.el.querySelector("h2")?.textContent };
        const e = G.slide({ id: "e", layout: ${JSON.stringify(PRE)}, embed: true });
        const d = document.getElementById("d"); d.textContent = ""; d.appendChild(e.el);
        e.enter(); await e.ready();
        out.embed = Math.round(e.el.querySelector(".cg").getBoundingClientRect().height);
        const tl = await G.tour(l, [{ caption: "Everything" }, { path: ["api", "db"], caption: "API to DB" }]);
        out.tour = { engine: tl.engine.name, kinds: tl.stops.map(x => x.kind).join(), ends: [tl.stops[1].path[0], tl.stops[1].path.at(-1)].join(), routed: tl.stops[1].route.length > 1 };
        const heard = [];
        v.play(tl.stops[1], { position: "Stop 2 of 2", onNode: (k, n) => heard.push(k + "/" + n), onArrive: () => heard.push("arrive") });
        out.play = { drawn: !!document.querySelector("#a .cg-cap"), sr: document.querySelector("#a .cg-sr").textContent };
        const cams = [], sample = () => { if (heard.includes("arrive")) return; cams.push({ ...v.camera(), t: performance.now() }); requestAnimationFrame(sample); };
        requestAnimationFrame(sample);
        for (const t0 = Date.now(); !heard.includes("arrive") && Date.now() - t0 < 15000;) await new Promise(r => setTimeout(r, 100));
        // One continuous flight: away from the first and last 15% of the move, camera speed (screen px of pan plus
        // log-zoom, per ms between drawn frames at least 150 ms apart, so a busy machine's long or uneven frames don't
        // read as stops) never sinks to a near stop, as it did between separately eased legs.
        const moves = cams.filter((c, i) => i && (c.x !== cams[i - 1].x || c.y !== cams[i - 1].y || c.k !== cams[i - 1].k));
        const speed = [];
        if (moves.length > 1) for (let t = moves[0].t; t + 150 <= moves.at(-1).t; t += 75) {
          const p = moves.findLast(c => c.t <= t), c = moves.find(c => c.t >= p.t + 150);
          if (!c) break;
          speed.push((Math.hypot(c.x - p.x, c.y - p.y) * Math.sqrt(c.k * p.k) + 200 * Math.abs(Math.log(c.k / p.k))) / (c.t - p.t));
        }
        const cut = Math.round(speed.length * .15), mid = speed.slice(cut, speed.length - cut), peak = Math.max(...speed);
        out.glide = { moved: speed.length > 4, stall: mid.length > 0 && Math.min(...mid) > peak * .05 };
        out.glideSpeeds = { min: mid.length ? Math.min(...mid) : null, peak, frames: moves.length };
        out.heard = { got: heard.join(), want: [...tl.stops[1].path.map((_, k) => k + "/" + tl.stops[1].path.length), "arrive"].join() };
        const fr = tl.stops[1].frame, cm = v.camera();
        out.walked = { edges: document.querySelectorAll("#a .cg-e.on").length, want: tl.stops[1].path.length - 1, trace: (document.querySelector("#a .cg-tr")?.getAttribute("d") || "").length > 0 };
        out.played = { on: document.querySelectorAll("#a .cg-n.on").length === tl.stops[1].nodes.length, framed: cm.x >= fr.x && cm.x <= fr.x + fr.w && cm.y >= fr.y - 60 / cm.k && cm.y <= fr.y + fr.h };
        const ts = G.slide({ id: "t", layout: ${JSON.stringify(PRE)}, renderer: "svg", embed: true, tour: { start: { view: { x: 0, y: 0, w: 200, h: 120 }, caption: "Zero" }, stops: [{ caption: "One" }, { node: "db", neighbors: true, select: "db", caption: "Two" }] } });
        document.getElementById("t").appendChild(ts.el);
        ts.enter(); await ts.ready();
        const marks = () => [ts.el.querySelectorAll(".cg-n.on").length, ts.el.querySelectorAll(".cg-n.sel").length];
        out.tourSlide = { steps: ts.steps(), open: ts.describe(), opened: marks(), next: ts.onNext(), first: ts.describe(), again: ts.onNext(), second: ts.describe(), lit: marks(), end: ts.onNext(), last: ts.steps(), back: (ts.enter(-1), ts.steps()), fwd: (ts.enter(1), ts.steps()) };
        out.tourSlide.compiled = ts.tour.engine.name;
        const sc = document.createElement("div");
        sc.style.cssText = "position:relative;width:1200px;height:700px;transform:scale(.5);transform-origin:0 0";
        document.body.appendChild(sc);
        const bs = G.slide({ id: "b", title: "Bleed", layout: ${JSON.stringify(PRE)}, renderer: "svg", bleed: true, tour: [{ caption: "Spoken" }] });
        bs.el.style.cssText += ";position:absolute;inset:0";
        sc.appendChild(bs.el);
        bs.enter(); await bs.ready();
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const br = q => bs.el.querySelector(q).getBoundingClientRect();
        const vr = br(".cg"), tr = br("h2"), sr = bs.el.getBoundingClientRect();
        const nodes = [...bs.el.querySelectorAll(".cg-n")].map(n => n.getBoundingClientRect());
        out.bleed = {
          fills: Math.abs(vr.top - sr.top) < 1 && Math.abs(vr.height - sr.height) < 1,
          overlaid: tr.top >= vr.top && tr.bottom <= vr.bottom,
          noBar: getComputedStyle(bs.el.querySelector(".cg-bar")).display === "none",
          noCaption: bs.onNext() && !bs.el.querySelector(".cg-cap") && bs.describe() === "Spoken" && bs.el.querySelector("[aria-live]")?.textContent.includes("Spoken"),
          clear: nodes.length > 0 && nodes.every(n => n.top >= tr.bottom && n.bottom <= vr.bottom),
        };
        // A one-node stop zooms until the node's label matches the deck body text (28px) on screen: 14px in this .5 scaled slide.
        const bv = bs.viewer, bn = bv.layout.nodes.find(n => n.id === "db");
        bv.play({ nodes: ["db"], frame: { x: bn.x - bn.w / 2, y: bn.y - bn.h / 2, w: bn.w, h: bn.h } }, { animate: false });
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const lab = [...bs.el.querySelectorAll(".cg-t")].find(t => t.textContent === bn.label);
        out.readable = Math.round(parseFloat(getComputedStyle(lab).fontSize) * lab.getScreenCTM().a * 10) / 10;
        const stage = document.createElement("div");
        stage.className = "stage";
        stage.style.cssText = "position:absolute;left:100px;top:100px;width:400px;height:225px";
        const ss = document.createElement("section");
        ss.className = "slide active";
        stage.appendChild(ss);
        document.body.appendChild(stage);
        const ws = G.slide({ id: "w", layout: ${JSON.stringify(PRE)}, renderer: "svg", embed: true, screen: true, inset: r => ({ top: 30 - r.top, bottom: 0 }) });
        ss.appendChild(ws.el);
        ws.enter(); await ws.ready();
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const wr = ws.viewer.el.getBoundingClientRect(), layer = document.querySelector(".cg-screen");
        const wn = [...document.querySelectorAll(".cg-screen .cg-n")].map(n => n.getBoundingClientRect());
        out.screen = {
          fills: wr.width === innerWidth && wr.height === innerHeight,
          under: layer?.nextElementSibling === stage,
          through: getComputedStyle(stage).pointerEvents === "none" && getComputedStyle(ss).pointerEvents === "none",
          hit: !!document.elementFromPoint(300, 200)?.closest(".cg-screen"),
          clear: wn.length > 0 && wn.every(n => n.top >= 30),
        };
        ws.leave();
        out.screenLeft = { layers: document.querySelectorAll(".cg-screen").length, back: ws.el.contains(ws.viewer.el), pe: stage.style.pointerEvents + ss.style.pointerEvents };
        const compact = await G.layout({ nodes: [{ id: "engine", icon: "claude", shape: "circle", evidence: ${JSON.stringify(EV)} }] });
        const mini = G.view(document.getElementById("m"), compact, { controls: false, labels: "never" });
        mini.select("engine");
        mini.zoom(.05 / mini.camera().k);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const cg = mini.el.querySelector("canvas").getContext("webgl"), cr = mini.el.getBoundingClientRect(), cc = mini.camera(), cn = compact.nodes[0];
        const cx = (cn.x - cc.x) * cc.k + cr.width / 2, cy = (cn.y - cc.y) * cc.k + cr.height / 2, cd = cg.drawingBufferWidth / cr.width;
        const row = new Uint8Array(48 * cd * 4);
        const drawArrays = cg.drawArrays;
        const upload = cg.texSubImage2D;
        let uploads = 0;
        cg.texSubImage2D = function(...args) { uploads++; return upload.apply(this, args); };
        cg.drawArrays = function(...args) {
          drawArrays.apply(this, args);
          if (args[0] === this.TRIANGLES) this.readPixels(Math.round((cx - 24) * cd), Math.round(this.drawingBufferHeight - cy * cd), 48 * cd, 1, this.RGBA, this.UNSIGNED_BYTE, row);
        };
        mini.resize(); await new Promise(r => requestAnimationFrame(r));
        cg.drawArrays = drawArrays;
        const cached = uploads === 0;
        mini.el.style.setProperty("--cg-stroke", "#ff00ff");
        mini.resize();
        const themed = uploads > 0;
        cg.texSubImage2D = upload;
        let opaque = 0, branded = 0;
        for (let i = 0; i < row.length; i += 4) {
          if (row[i + 3] > 128) opaque++;
          if (Math.abs(row[i] - 217) < 10 && Math.abs(row[i + 1] - 119) < 10 && Math.abs(row[i + 2] - 87) < 10) branded++;
        }
        mini.el.dispatchEvent(new PointerEvent("pointermove", { clientX: cr.left + cx + 8, clientY: cr.top + cy, bubbles: true }));
        out.compact = { renderer: mini.renderer, dpr: cd, cssWidth: opaque / cd, branded: branded > 0, hit: mini.el.classList.contains("cg-open"), cached, themed, error: cg.getError() };
        mini.destroy();
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(kind, ...args) { return kind === "webgl" ? null : getContext.call(this, kind, ...args); };
        const fallback = G.view(document.getElementById("m"), compact);
        out.fallback = { renderer: fallback.renderer, nodes: fallback.el.querySelectorAll(".cg-n").length };
        fallback.destroy();
        HTMLCanvasElement.prototype.getContext = getContext;
        const ml = await G.layout(${JSON.stringify(MEDIA)}), opened = [];
        const mv = G.view(document.getElementById("m"), ml, { renderer: "webgl", onOpen: n => opened.push(n.id) });
        for (let i = 0; i < 100 && mv.textures().loaded + mv.textures().failed < 3; i++) await new Promise(r => setTimeout(r, 50));
        const mgl = mv.el.querySelector("canvas").getContext("webgl"), mc = mv.camera(), mr = mv.el.getBoundingClientRect();
        const at = id => { const n = ml.nodes.find(x => x.id === id); return [(n.x - mc.x) * mc.k + mr.width / 2, (n.y - mc.y) * mc.k + mr.height / 2]; };
        mv.select("mona"); mv.resize(); await new Promise(r => requestAnimationFrame(r));
        const pixel = id => { const [x, y] = at(id), d = mgl.drawingBufferWidth / mr.width, p = new Uint8Array(4); mgl.readPixels(Math.round(x * d), Math.round(mgl.drawingBufferHeight - y * d), 1, 1, mgl.RGBA, mgl.UNSIGNED_BYTE, p); return [...p]; };
        const red = p => p[0] > 200 && p[1] < 60 && p[2] < 60 && p[3] > 200;
        out.media = { textures: mv.textures(), avatar: red(pixel("mona")), fallback: !red(pixel("gone")) && pixel("gone")[3] > 0,
          mascot: pixel("duck").slice(0, 3).reduce((a, v, i) => a + Math.abs(v - pixel("gone")[i]), 0) > 60, evb: mv.el.querySelectorAll(".cr-evb").length };
        const [px0, py0] = at("pr");
        mv.el.dispatchEvent(new PointerEvent("pointermove", { clientX: mr.left + px0, clientY: mr.top + py0, bubbles: true }));
        out.media.pointer = mv.el.classList.contains("cg-open");
        mv.select("pr"); mv.el.focus();
        mv.el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        out.media.opened = opened.join();
        out.media.describe = mv.describe();
        // A click on empty space holds no pointer capture; a pan starts only after the pointer moves and ends once the
        // mouse button is up, even when the pointerup was missed.
        const ptr = (type, x, y, buttons) => mv.el.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: "mouse", isPrimary: true, button: type === "pointermove" ? -1 : 0, buttons, clientX: mr.left + x, clientY: mr.top + y, bubbles: true }));
        const ex = 6, ey = mr.height - 6, cam0 = mv.camera();
        ptr("pointerdown", ex, ey, 1);
        out.media.click = { captured: mv.el.hasPointerCapture(1), drag: mv.el.classList.contains("drag") };
        ptr("pointerup", ex, ey, 0);
        ptr("pointerdown", ex, ey, 1); ptr("pointermove", ex + 40, ey, 1);
        out.media.pan = { drag: mv.el.classList.contains("drag"), moved: mv.camera().x !== cam0.x };
        const cam1 = mv.camera();
        ptr("pointermove", ex + 80, ey, 0);
        out.mouse = { click: out.media.click, pan: out.media.pan, released: { drag: mv.el.classList.contains("drag"), still: mv.camera().x === cam1.x } }; delete out.media.click; delete out.media.pan;
        mv.destroy();
        const sv = G.view(document.getElementById("n"), ml, { renderer: "svg" }), mona = ml.nodes.find(x => x.id === "mona");
        const monaT = [...sv.el.querySelectorAll(".cg-t")].find(t => t.textContent === "Mona");
        out.svgMedia = { patterns: sv.el.querySelectorAll("pattern image").length, mascot: !!sv.el.querySelector('image[href$="/shared/assets/avatars/ducky.jpg"]'), filled: sv.el.querySelectorAll('.cg-n[style*="url("]').length, icons: sv.el.querySelectorAll(".cg-i").length,
          dashed: sv.el.querySelectorAll(".cg-n.cg-ev").length, below: +monaT.getAttribute("y") > mona.y + mona.h / 2 };
        sv.focus(["pr"], { neighbors: true, animate: false });
        out.svgMedia.lit = sv.el.querySelectorAll(".cg-i.on").length;
        // A WebGL viewer mounted under a dark theme, opened full screen after the deck turns light, draws in the light theme.
        const qv = G.view(document.getElementById("q"), ml, { renderer: "webgl", skin: { node: "currentColor" } });
        qv.select("gone");
        document.body.classList.add("light");
        qv.fullscreen(true);
        await new Promise(r => requestAnimationFrame(r));
        const qgl = qv.el.querySelector("canvas").getContext("webgl"), qc = qv.camera(), qr = qv.el.getBoundingClientRect(), gone = ml.nodes.find(x => x.id === "gone");
        const qd = qgl.drawingBufferWidth / qr.width, qp = new Uint8Array(4);
        qgl.readPixels(Math.round(((gone.x - qc.x) * qc.k + qr.width / 2) * qd), Math.round(qgl.drawingBufferHeight - ((gone.y - qc.y) * qc.k + qr.height / 2) * qd), 1, 1, qgl.RGBA, qgl.UNSIGNED_BYTE, qp);
        out.light = { node: qp[0] < 60 && qp[1] < 60 && qp[2] < 60 && qp[3] > 200, overlay: getComputedStyle(qv.el.parentElement).backgroundColor, find: getComputedStyle(qv.el.querySelector(".cg-find")).backgroundColor };
        qv.destroy();
        document.body.classList.remove("light");
        out.msaglOnPage = !!window.__msaglOnPage;
        return out;
      })()`,
    });
    assert.equal(exceptionDetails, undefined, JSON.stringify(exceptionDetails?.exception?.description || exceptionDetails));
    const r = result.value;
    assert.equal(r.deckUi, true);
    assert.deepEqual(r.clusters, { svg: 4, svgLabels: 4, webgl: 4, webglGroup: true }, "nested cluster frames render in SVG and above WebGL geometry");
    assert.deepEqual(r.icons, { announced: true, count: 3, alias: true, legacy: true, color: [36, 150, 237, 255], entries: 4 });
    assert.deepEqual(r.small, { algorithm: "layered", arrows: 3, key: true });
    assert.deepEqual(r.svg, { renderer: "svg", nodes: 3, bar: true });
    assert.match(r.search, /^cache: 2 neighbors/);
    assert.equal(r.focused, 3);
    assert.equal(r.group, 1, "a { group } focus entry lights that group's nodes");
    assert.deepEqual(r.full, { on: true, inOverlay: true, pressed: "true", fills: true, zoomed: true, leaked: 0 }, "full screen fills the viewport, keeps the framing and keeps keys from the deck");
    assert.deepEqual(r.exit, { on: false, back: "a", overlays: 0, k: true, pressed: "false" }, "Escape restores the viewer in place at its old zoom");
    assert.equal(r.key, true, "f toggles full screen");
    assert.equal(r.toggled, false);
    assert.deepEqual(r.lit, { listed: "api,cache", lit: "api,cache", active: true, moved: true, cleared: true },
      "the full-screen search lights every listed option as it types, marks the active option and clears both with the text");
    assert.equal(r.big.algorithm, "mds");
    assert.equal(r.big.routing, "straight");
    assert.equal(r.big.nodes, 3000);
    assert.deepEqual(r.webgl, { renderer: "webgl", canvases: 2 });
    assert.equal(r.compact.renderer, "webgl", "the first graph uses WebGL without a size threshold");
    assert.equal(r.compact.dpr, 2);
    assert.ok(r.compact.cssWidth >= 22 && r.compact.cssWidth <= 25, JSON.stringify(r.compact));
    assert.equal(r.compact.branded, true, "engine icons retain their engine-colored disc at compact scale");
    assert.equal(r.compact.hit, true, "the entire compact sprite remains interactive");
    assert.equal(r.compact.cached, true, "an unchanged theme reuses its atlas");
    assert.equal(r.compact.themed, true, "a changed palette repaints the sprite cells");
    assert.equal(r.compact.error, 0, "sprite uploads, mipmaps and draws leave no WebGL error");
    assert.deepEqual(r.fallback, { renderer: "svg", nodes: 1 }, "unavailable WebGL falls back to SVG on the first frame");
    assert.ok(Math.abs(r.wheel.inRatio - Math.exp(.03)) < 1e-9, "fine pixel trackpad deltas accumulate into zoom in");
    assert.ok(Math.abs(r.wheel.outRatio - Math.exp(-.06)) < 1e-9, "positive trackpad deltas zoom out");
    assert.deepEqual({ ...r.wheel, inRatio: undefined, outRatio: undefined }, {
      prevented: true, outPrevented: true, inRatio: undefined, outRatio: undefined, anchored: true,
      interrupted: true, barIgnored: true, leaks: 1, unfocused: true,
    }, "hover scrolling anchors at the pointer, interrupts camera animation and stays inside the viewer; toolbar scrolling is untouched");
    assert.deepEqual(r.find, {
      hiddenBefore: true, corner: true, slash: true,
      many: { text: r.find.many.text, options: 8, expanded: "true", first: "n12", mark: "n12" },
      few: { text: "1 match, highlighted", framed: true }, picked: "n1234", cleared: true, stays: { full: true, focus: true }, leaked: 0, hiddenAfter: true, worker: true,
    }, "full screen shows the node search in the top right; it ranks in a worker, lists options, lights and frames a few matches, picks on Enter and keeps keys from the viewer and deck");
    assert.match(r.find.many.text, /^\d[\d,]* matches, top 8 highlighted$/);
    assert.deepEqual(r.fresh, { same: true, stale: 0 });
    assert.deepEqual(r.stale, { relaid: true, warned: true, keptOptions: true });
    assert.deepEqual(r.packed, { key: true, typed: true, stale: 0, renderer: "webgl", drawn: true }, "a packed .cgl precomputed layout loads fresh and draws with WebGL");
    assert.equal(r.abort, "AbortError");
    assert.deepEqual(r.slide, { caption: "The API", steps: [0, 1], next: true, after: [1, 1], title: "Deps" });
    assert.equal(r.embed, 400, "a titleless embed gives the viewer its full height");
    assert.deepEqual(r.tour, { engine: "msagl", kinds: "overview,path", ends: "api,db", routed: true }, "the tour compiles with MSAGL in the worker");
    assert.deepEqual(r.play, { drawn: false, sr: "Stop 2 of 2. API to DB" }, "a stop announces its position and caption to screen readers only");
    assert.deepEqual(r.played, { on: true, framed: true }, "the camera flies the route and ends framing the lit path");
    assert.equal(r.heard.got, r.heard.want, "onNode fires once per path node as it lights, then onArrive once the camera settles");
    assert.deepEqual(r.tourSlide, { steps: [0, 2], open: "Zero", opened: [0, 0], next: true, first: "One", again: true, second: "Two", lit: [3, 1], end: false, last: [2, 2], back: [2, 2], fwd: [0, 2], compiled: "msagl" });
    assert.deepEqual(r.glide, { moved: true, stall: true }, `a path stop flies through its nodes without stopping between legs: ${JSON.stringify(r.glideSpeeds)}`);
    assert.deepEqual(r.walked, { edges: r.walked.want, want: r.walked.want, trace: true }, "a path stop lights only the edges it walks and keeps its route traced");
    assert.equal(r.readable, 14, "a focused node's label renders at the deck body size (28px) times the slide's .5 scale");
    assert.deepEqual(r.bleed, { fills: true, overlaid: true, noBar: true, noCaption: true, clear: true }, "a bleed slide fills the scaled slide, floats the title, leaves controls to the deck dock, speaks rather than draws captions and frames the graph below the title");
    assert.deepEqual(r.screen, { fills: true, under: true, through: true, hit: true, clear: true }, "a screen slide's viewer fills the window under the stage, which lets pointer events through, and frames below the inset");
    assert.deepEqual(r.screenLeft, { layers: 0, back: true, pe: "" }, "leaving puts the viewer back in its slide and restores the stage");
    assert.deepEqual(r.media, { textures: { entries: 10, cell: 128, size: 512, loaded: 2, failed: 1, dropped: 0 }, avatar: true, fallback: true, mascot: true, evb: 1, pointer: true, opened: "pr", describe: r.media.describe },
      "WebGL draws a loaded avatar from the atlas, keeps the plain fill for a failed one, draws the bundled ducky mascot, and an evidence node shows a pointer and opens on Enter");
    assert.match(r.media.describe, /Enter shows evidence/);
    assert.deepEqual(r.mouse,
      { click: { captured: false, drag: false }, pan: { drag: true, moved: true }, released: { drag: false, still: true } },
      "a click on empty space never captures the mouse; a pan starts on movement and stops once the button is up");
    assert.deepEqual(r.svgMedia, { patterns: 3, mascot: true, filled: 3, icons: 2, dashed: 1, below: true, lit: 2 }, "SVG fills image nodes with patterns, draws Octicons, dashes evidence nodes and puts media labels below");
    assert.deepEqual(r.light, { node: true, overlay: "rgb(255, 255, 255)", find: "rgba(230, 234, 239, 0.933)" }, "full screen draws WebGL nodes, the overlay and the search in the theme current when it opens");
    assert.equal(r.msaglOnPage, false, "MSAGL must only run in the layout worker");
  } finally {
    await browser.close();
    server.close();
  }
});
