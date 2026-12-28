import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { findChrome, launch } from "../perf/perf.mjs";
import { checkOverflow, inspectOverflow, parseCLI, run, verifyOverflow } from "./overflow.mjs";
import { inspectImages } from "./images.mjs";

test("overflow help and argument errors need no browser package", async () => {
  const script = fileURLToPath(new URL("./overflow.mjs", import.meta.url));
  const help = spawnSync(process.execPath, [script, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /1920x1080/);
  assert.match(help.stdout, /data-cracktro-overflow="ignore"/);
  assert.match(help.stdout, /text overlap/);
  assert.match(help.stdout, /data-cracktro-bleed="ignore"/);
  assert.match(help.stdout, /no dependency is installed/);
  const invalid = spawnSync(process.execPath, [script, "javascript:alert(1)"], { encoding: "utf8" });
  assert.equal(invalid.status, 2);
  assert.match(invalid.stderr, /must use http/);
  assert.equal(await run(["--help"], () => {}), 0);
  const options = parseCLI(["http://localhost:4321/deck/", "intro,table", "outro", "--tolerance", ".5", "--max-steps", "12", "--json", "fit.json"]);
  assert.deepEqual(options.ids, ["intro", "table", "outro"]);
  assert.equal(options.tolerance, .5);
  assert.equal(options.maxSteps, 12);
  for (const tolerance of ["-1", "NaN", "Infinity", ""]) assert.throws(() => parseCLI(["https://example.test/", `--tolerance=${tolerance}`]), /nonnegative/);
  assert.throws(() => parseCLI([]), /URL is required/);
  assert.throws(() => parseCLI(["https://example.test/", "--timeout", "0"]), /positive integers/);
  await assert.rejects(checkOverflow({}, [], { tolerance: NaN }), /nonnegative/);
});

const runtime = readFileSync(new URL("../engine/runtime.js", import.meta.url), "utf8");
const fixture = `<!doctype html><meta charset="utf-8"><body>
<script type="module">window.errors=[];addEventListener("error",event=>errors.push(event.message));</script>
<script type="module" src="/runtime.js"></script>
<template id="slides">
<section class="slide">
  <div id="fit" style="position:absolute;left:1860px;top:80px;width:60px;height:40px;background:black">Fits</div>
  <div style="width:4000px;height:4000px"></div>
  <div style="display:none;position:absolute;left:2400px">Display none</div>
  <img src="/missing-hidden.png" style="display:none">
  <img src="/missing-decoration.png" data-cracktro-overflow="ignore">
  <div style="opacity:0"><b style="position:absolute;left:2400px;opacity:1">Inherited opacity</b></div>
  <div style="visibility:hidden;position:absolute;left:2400px">Invisible</div>
  <div style="content-visibility:hidden;position:absolute;left:2400px"><b>Hidden content</b></div>
  <div style="position:absolute;left:0;top:0;width:100px;height:100px;overflow:hidden"><b style="position:absolute;left:2400px">Clipped decoration</b></div>
  <div style="transform:translateZ(0);width:100px;height:100px;overflow:hidden">
    <b style="position:absolute;left:2400px">Clipped absolute decoration</b>
    <b style="position:fixed;left:2400px">Clipped fixed decoration</b>
  </div>
  <div data-cracktro-overflow="ignore" style="position:absolute;left:-900px;top:-900px;width:4000px;height:4000px;background:red"><b>Intentional backdrop</b></div>
  <div style="position:absolute;left:2400px;width:1px;height:1px;clip-path:inset(50%);background:black">Screen reader only</div>
  <div style="position:absolute;left:2400px;clip:rect(0px,0px,0px,0px);background:black">Legacy screen reader only</div>
  <svg style="position:absolute;left:1600px;top:200px;width:100px;height:100px">
    <defs><rect id="definition" x="3000" width="100" height="100"/></defs>
    <text x="400" y="50">Clipped SVG decoration</text>
    <text x="400" y="90" fill="none" stroke="none">Unpainted SVG</text>
  </svg>
  <svg style="position:absolute;left:1600px;top:400px;width:100px;height:100px;overflow:visible;color:black">
    <text x="400" y="40" fill="none" stroke="none">Unpainted, unclipped SVG text</text>
    <text x="400" y="80" fill="black" fill-opacity="0" stroke="black" stroke-opacity="0">Transparent SVG text paint</text>
  </svg>
</section>
<section class="slide">
  <div id="long-text" style="position:absolute;left:1840px;top:200px;width:20px;white-space:nowrap;color:black">A long text line overflowing its small box</div>
  <table id="dense-table" style="position:absolute;left:1700px;top:1000px;color:black"><tbody>${Array.from({length:6},(_,i)=>'<tr><td style="height:48px">Dense row '+i+'</td></tr>').join('')}</tbody></table>
  <div id="negative" style="position:absolute;left:-90px;top:-50px;background:black;width:100px;height:70px">Above and left</div>
  <div id="aria-hidden" aria-hidden="true" style="position:absolute;left:2200px">Visible, not exempt</div>
  <div style="width:100px;height:100px;overflow:hidden">
    <b id="escaped-absolute" style="position:absolute;left:2000px;top:600px;white-space:nowrap">Escaped absolute label</b>
    <div style="position:absolute;left:2000px;top:660px;white-space:nowrap"><b id="escaped-descendant">Escaped nested label</b></div>
  </div>
  <div style="position:relative;width:100px;height:100px;overflow:hidden">
    <b id="escaped-fixed" style="position:fixed;left:2000px;top:720px;white-space:nowrap">Escaped fixed label</b>
  </div>
  <svg style="position:absolute;left:1700px;top:300px;width:220px;height:200px;overflow:visible" viewBox="0 0 220 200">
    <text id="svg-text" x="200" y="50" style="font:40px sans-serif">Long SVG label</text>
    <rect id="svg-shape" x="300" y="100" width="80" height="50" fill="black"/>
    <path id="svg-stroke" d="M218 120L218 180" stroke="black" stroke-width="20" fill="none"/>
    <g data-cracktro-overflow="ignore"><text x="200" y="190">Ignored SVG artwork</text></g>
  </svg>
</section>
<section class="slide"><div id="late" data-cracktro-overlap="ignore" style="position:absolute;left:100px;top:100px;white-space:nowrap">Appears out of bounds only on step one</div></section>
<section class="slide">
  <div id="behind" style="position:absolute;left:90px;top:90px;width:500px;height:180px;background:#eee"></div>
  <div id="subtitle" style="position:absolute;left:100px;top:100px;width:450px;font:32px/42px sans-serif">Prompts, data stories, slides,<br>and publishing</div>
  <div id="card" style="position:absolute;z-index:1;left:100px;top:250px;width:300px;height:100px;background:rgba(255,255,255,.8);border-top:4px solid purple"></div>
  <div id="intentional-cover" data-cracktro-overlap="ignore" style="position:absolute;z-index:1;left:1500px;top:800px;width:250px;height:80px;background:white"></div>
  <span id="intentional-text" style="position:absolute;left:1520px;top:820px">Under an intentional overlay</span>
  <div id="label" style="position:absolute;left:650px;top:100px">First label</div>
  <div id="other-label" style="position:absolute;left:670px;top:110px">Second label</div>
  <h2 id="inline-heading" style="position:absolute;left:900px;top:100px">Inline <em>emphasis</em></h2>
  <div id="hidden-label" style="position:absolute;left:650px;top:100px;opacity:0">Hidden label</div>
  <div data-cracktro-overlap="ignore"><div style="position:absolute;left:650px;top:100px">Intentional text effect</div></div>
  <div style="position:absolute;left:0;top:0;width:10px;height:10px;overflow:hidden"><div style="position:absolute;left:650px;top:100px;white-space:nowrap">Clipped label</div></div>
  <div id="touch" style="position:absolute;z-index:1;left:100px;top:176px;width:300px;height:1px;background:red"></div>
  <div style="position:absolute;left:1100px;top:100px;background:#eee"><span>Unobscured card content</span></div>
  <svg id="slips" style="position:absolute;left:100px;top:500px;width:300px;height:140px">${Array.from({length:11},(_,i)=>`<rect x="0" y="${i*12}" width="300" height="8" fill="#e8664f"/>`).join("")}</svg>
  <div id="source" style="position:absolute;left:60px;top:610px;white-space:nowrap;font:24px monospace">Sydow, Schreyögg &amp; Koch (2009) · PDF p. 1</div>
  <hr id="rule" style="position:absolute;left:600px;top:520px;width:500px;margin:0;border:0;border-top:3px solid #333">
  <div id="struck" style="position:absolute;left:650px;top:500px;font:32px/40px sans-serif">Struck through by a rule</div>
  <svg style="position:absolute;left:1200px;top:500px;width:400px;height:80px"><rect width="400" height="80" fill="#333"/></svg>
  <div style="position:absolute;left:1220px;top:520px;color:white">Label on its bar</div>
  <div style="position:absolute;left:700px;top:620px;width:400px;height:2px;background:rgba(128,128,128,.08)"></div>
  <div style="position:absolute;left:750px;top:600px;font:32px/40px sans-serif">Faint grid line</div>
  <div style="position:absolute;left:1200px;top:640px;width:500px;height:3px;background:#333"></div>
  <span style="position:absolute;left:1250px;top:622px;padding:4px 12px;background:#eee;font:24px/30px sans-serif">[1] Sydow et al., 2009</span>
  <svg style="position:absolute;left:100px;top:700px;width:900px;height:120px">
    <text id="rpc" x="29" y="60" style="font:40px sans-serif">RPC logs observations; no probes.</text>
  </svg>
  <div id="footer" style="position:absolute;left:100px;top:734px;width:900px;border-top:1px solid #a2aaa0;padding-top:35px;font:18px monospace">Mechanism schematic</div>
  <hr style="position:absolute;left:100px;top:760px;width:900px;margin:0;border:0;border-top:1px solid black">
</section>
<section class="slide">
  <div style="position:absolute;left:100px;top:100px;width:300px;height:80px;box-sizing:border-box;padding:10px;display:grid;align-content:start;background:#eee;font:30px/36px monospace">
    <b>Station</b><span id="tall-bleed">wraps past the bottom edge</span>
  </div>
  <div style="position:absolute;left:100px;top:300px;width:200px;height:60px;border:2px solid black;font:30px/36px sans-serif"><span id="wide-bleed" style="white-space:nowrap">A label wider than its frame</span></div>
  <div style="position:absolute;left:100px;top:500px;box-shadow:inset 0 0 0 2px black;font:60px/.8 sans-serif">Snug tight line</div>
  <div style="position:absolute;left:600px;top:100px;width:200px;height:60px;background:#eee"><span style="position:absolute;left:0;top:70px;white-space:nowrap">Hanging caption below the card</span></div>
  <div style="position:absolute;left:600px;top:300px;width:200px;height:60px;background:#eee;overflow:hidden;white-space:nowrap">Clipped instead of bleeding</div>
  <div data-cracktro-bleed="ignore" style="position:absolute;left:600px;top:500px;width:100px;height:40px;background:#eee;white-space:nowrap">Intentional spill effect</div>
</section></template>
<script type="module">
const [fit,bad,build,overlap,bleed]=document.getElementById("slides").content.children;
let step=0;
let overlapStep=0;
const slides=[
  {id:"fits",group:"dark",el:fit},
  {id:"dense",group:"dark",el:bad},
  {id:"build",group:"dark",el:build,enter(){step=0;build.firstChild.style.left="100px"},onNext(){if(step)return false;step++;build.firstChild.style.left="1900px";return true}},
  {id:"overlap",group:"dark",el:overlap,enter(){overlapStep=0;overlap.querySelector("#card").style.top="250px"},onNext(){if(overlapStep)return false;overlapStep++;overlap.querySelector("#card").style.top="159px";return true}},
  {id:"bleed",group:"dark",el:bleed},
];
CracktroDeck.create({slides,skins:{plain:{},contrast:{css:"[data-ct-disclosure]{display:none!important}"}},sound:{muted:true,cut(){},techno(){},slide(){},touch(){},step(){}},css:".slide{font:32px sans-serif}.slide table{border-collapse:collapse}"});
</script>`;

// Use the existing dependency-free CDP driver to exercise the exact evaluator and walker.
const chrome = findChrome();
test("@browser rendered scaled stages detect overflow and text collisions on actual build steps", {
  skip: !chrome && "Chrome/Chromium is not installed (set CHROME_PATH)",
  timeout: 60000,
}, async t => {
  const browser = launch(chrome, (process.env.CRACKTRO_TEST_CHROME_ARGS || "").split(/\s+/).filter(Boolean));
  t.after(() => browser.close());
  const server = createServer((req, res) => {
    if (req.url === "/art.png") {
      res.setHeader("Content-Type", "image/png");
      return res.end(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64"));
    }
    res.setHeader("Content-Type", req.url === "/runtime.js" ? "text/javascript" : "text/html");
    res.end(req.url === "/runtime.js" ? runtime : fixture);
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  t.after(() => new Promise(done => server.close(done)));
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  const evaluate = async (fn, arg) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      expression: `(${fn})(${JSON.stringify(arg) ?? ""})`, awaitPromise: true, returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
  for (let attempt = 0; attempt < 200; attempt++) {
    if (await evaluate(() => !!window.CracktroDeck?.deck())) break;
    await new Promise(done => setTimeout(done, 20));
  }
  assert.equal(await evaluate(() => !!window.CracktroDeck?.deck()), true, await evaluate(() => JSON.stringify(window.errors)));
  await evaluate(() => { CracktroDeck.deck().motion(false); CracktroDeck.deck().kiosk(false); });
  const slides = await evaluate(() => CracktroDeck.deck().list()), page = { evaluate };
  const fits = await checkOverflow(page, [slides[0]], { log() {} });
  assert.deepEqual(fits.findings, []);
  assert.deepEqual(fits.overlaps, []);
  assert.equal(fits.frames, 1);
  const messages = [];
  const dense = await checkOverflow(page, [slides[1]], { log: message => messages.push(message) });
  const bySelector = selector => dense.findings.find(f => f.selector === selector);
  assert.ok(bySelector("#long-text").overflow.right > 100, "DOM ranges, not just element boxes, expose overflowing black text");
  assert.ok(dense.findings.some(f => f.selector.includes("#dense-table") && f.overflow.bottom > 100), "dense rows extend below stage");
  assert.ok(bySelector("#svg-text").overflow.right > 100, "SVG text extent extends beyond its viewport");
  assert.ok(bySelector("#svg-shape").overflow.right > 100, "SVG geometry extends beyond stage");
  assert.ok(bySelector("#svg-stroke").overflow.right >= 8, "visible SVG strokes count even when the path itself fits");
  assert.deepEqual(bySelector("#negative").overflow, { left: 90, top: 50, right: 0, bottom: 0 });
  assert.ok(bySelector("#aria-hidden"), "ARIA semantics do not hide visibly rendered content");
  for (const id of ["escaped-absolute", "escaped-descendant", "escaped-fixed"]) {
    assert.ok(bySelector(`#${id}`)?.overflow.right > 80, `${id} escapes clips outside its containing block`);
  }
  assert.ok(dense.findings.every(f => f.slide === "dense" && f.step === 0 && f.stage.width === 1920 && f.stage.height === 1080));
  assert.ok(messages.some(line => /OVERFLOW dense step 0: #long-text.*right/.test(line)));
  assert.match(messages.at(-1), /^FAIL:/);
  const builds = await checkOverflow(page, [slides[2]], { log() {} });
  assert.equal(builds.frames, 2, "onNext steps are traversed without a steps indicator");
  assert.ok(builds.findings.length > 0);
  assert.ok(builds.findings.every(f => f.step === 1 && f.selector === "#late"));
  const overlapMessages = [];
  const overlap = await checkOverflow(page, [slides[3]], { log: line => overlapMessages.push(line) });
  assert.deepEqual(overlap.findings, [], "overlapping content still fits inside the stage");
  assert.deepEqual(overlap.overlaps.map(({ step, kind, selector, otherSelector }) => [step, kind, selector, otherSelector.replace(/ > rect.*/, "")]), [
    [0, "text", "#label", "#other-label"],
    [0, "graphic", "#source", "#slips"],
    [0, "graphic", "#struck", "#rule"],
    [0, "graphic", "#rpc", "#footer"],
    [1, "cover", "#subtitle", "#card"],
    [1, "text", "#label", "#other-label"],
    [1, "graphic", "#source", "#slips"],
    [1, "graphic", "#struck", "#rule"],
    [1, "graphic", "#rpc", "#footer"],
  ], JSON.stringify(overlap.overlaps));
  assert.ok(overlap.overlaps.every(f => !f.selector.includes("#inline-heading") && !f.otherSelector.includes("#inline-heading")),
    "inline child text is not mistaken for overlapping independent text");
  assert.ok(overlap.overlaps.find(f => f.kind === "cover").height >= 10);
  assert.ok(overlapMessages.some(line => /OVERLAP overlap step 1: #subtitle.*covered by #card/.test(line)));
  assert.ok(overlapMessages.some(line => /OVERLAP overlap step 0: #struck "Struck through by a rule" crossed by graphic #rule/.test(line)));
  assert.match(overlapMessages.at(-1), /^FAIL:/);
  for (const report of [fits, builds, overlap]) assert.deepEqual(report.bleeds, []);
  assert.deepEqual(dense.bleeds.map(f => f.selector), ["#negative"], "wrapped text taller than its fixed black box");
  const bleedMessages = [];
  const bleeds = await checkOverflow(page, [slides[4]], { log: line => bleedMessages.push(line) });
  assert.deepEqual(bleeds.findings, []);
  assert.deepEqual(bleeds.bleeds.map(({ selector, overflow }) => [selector, Object.keys(overflow).filter(edge => overflow[edge] > 0)]), [
    ["#tall-bleed", ["bottom"]],
    ["#wide-bleed", ["right"]],
  ], JSON.stringify(bleeds.bleeds));
  assert.ok(bleeds.bleeds[0].overflow.bottom > 20 && bleeds.bleeds[0].boxSelector.startsWith("section.slide"));
  assert.ok(bleedMessages.some(line => /BLEED bleed step 0: #tall-bleed "wraps past the bottom edge" escapes its box .*\(bottom /.test(line)));
  assert.match(bleedMessages.at(-1), /^FAIL:.* 2 text bleed finding/);
  await evaluate(async () => {
    const deck = CracktroDeck.deck();
    deck.go(1, { restart: true });
    await deck.whenSettled();
  });
  const original = await evaluate(inspectOverflow, { tolerance: 1 });
  await evaluate(() => {
    const stage = document.querySelector(".stage");
    stage.style.setProperty("transition", "none", "important");
    stage.style.transform = "translate(-50%, -50%) scale(.5)";
  });
  const rescaled = await evaluate(inspectOverflow, { tolerance: 1 });
  for (const selector of ["#negative", "#svg-shape"]) {
    assert.deepEqual(rescaled.findings.find(f => f.selector === selector).overflow, original.findings.find(f => f.selector === selector).overflow, "reports use stage pixels, independent of browser scaling");
  }
  const visibleEscapes = await evaluate(() => {
    const stage = document.querySelector(".stage");
    stage.style.left = "0";
    stage.style.top = "0";
    stage.style.transform = "scale(.5)";
    return ["escaped-absolute", "escaped-descendant", "escaped-fixed"].map(id => {
      const el = document.getElementById(id), rect = el.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + 5, rect.top + 5);
      return { id, visible: el.contains(hit), hit: hit && [hit.localName, hit.id] };
    });
  });
  assert.ok(visibleEscapes.every(result => result.visible), `browser hit testing confirms escaped labels are painted: ${JSON.stringify(visibleEscapes)}`);
  await evaluate(() => {
    const stage = document.querySelector(".stage");
    stage.style.transform = "";
    stage.style.left = "";
    stage.style.top = "";
    document.querySelector("#fit").style.left = "1860.5px";
  });
  assert.deepEqual((await checkOverflow(page, [slides[0]], { log() {} })).findings, []);
  assert.ok((await checkOverflow(page, [slides[0]], { tolerance: .1, log() {} })).findings.some(f => f.selector === "#fit"));
  await t.test("image disclosure follows each rendered step, including pointer-transparent covers", async () => {
    await evaluate(() => {
      const slide = CracktroDeck.deck().slides[2];
      window.CracktroImages = { assets: [{ id: "art", path: "art.png", width: 1, height: 1, source: "ai-edited", alt: "Test image" }] };
      const frame = CracktroDeck.image("art", { width: 500, height: 300,
        layers: [{ id: "art", x: 0, y: 0, width: 60, height: 60 }] });
      frame.style.isolation = "isolate";
      const mask = document.createElement("div");
      mask.style.cssText = "position:absolute;inset:0;background:black;z-index:10;pointer-events:none";
      mask.dataset.cracktroOverflow = "ignore";
      slide.el.replaceChildren(frame, mask);
      slide.enter = () => { mask.hidden = true; };
      slide.onNext = () => { if (!mask.hidden) return false; mask.hidden = false; return true; };
    });
    const report = await checkOverflow(page, [slides[2]], { log() {} });
    assert.deepEqual(report.images.map(f => f.step), [1, 1], JSON.stringify(report.images));
    assert.equal(report.images[0].code, "missing-ai-disclosure");
    assert.match(report.images[0].message, /covered/);
    await evaluate(async () => {
      const deck = CracktroDeck.deck();
      deck.go(2, { restart: true });
      deck.skin("contrast");
      await deck.whenSettled();
    });
    assert.deepEqual(await evaluate(inspectImages), []);
    await evaluate(async () => {
      const deck = CracktroDeck.deck();
      deck.go(2, { restart: true });
      await deck.whenSettled();
      const frame = deck.slides[2].el.querySelector("[data-ct-image]");
      frame.nextElementSibling.remove();
      frame.querySelector("img").alt = "";
      window.CracktroImages.assets[0].width = 2;
      const raw = frame.querySelector("img").cloneNode();
      raw.dataset.cracktroOverflow = "ignore";
      frame.after(raw);
      raw.style.backgroundImage = 'url("art.png?x")';
    });
    const messages = (await evaluate(inspectImages)).map(f => f.message).join("; ");
    assert.match(messages, /Unwrapped img/);
    assert.match(messages, /CSS image/);
    assert.match(messages, /alternative/);
    assert.match(messages, /dimensions/);
    await evaluate(() => {
      const frame = CracktroDeck.deck().slides[2].el.querySelector("[data-ct-image]");
      const copy = frame.cloneNode(true);
      frame.replaceWith(copy);
      copy.querySelector("[data-ct-disclosure]").remove();
    });
    assert.ok((await evaluate(inspectImages)).some(f => /Missing or hidden Made by AI/.test(f.message)));
  });
  await evaluate(() => {
    document.querySelector("#fit").style.left = "1860px";
    const stage = document.querySelector(".stage");
    stage.style.display = "none";
  });
  await assert.rejects(evaluate(inspectOverflow), /no rendered size/);
});

test("verification reuses browser loading, closes on errors and persists JSON reports", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "cracktro-overflow-api-"));
  let closed = 0, walked = false, listener, settleFailure;
  const findings = [{ selector: "#long", kinds: ["text"], text: "too long", bounds: { left: 1800, top: 10, right: 2000, bottom: 50 }, overflow: { left: 0, top: 0, right: 80, bottom: 0 } }];
  const overlaps = [{ kind: "cover", selector: "#subtitle", otherSelector: "#card", text: "and publishing", width: 100, height: 20 }];
  const bleeds = [{ selector: "#sub", text: "no saved token", boxSelector: "#card", overflow: { left: 0, top: 0, right: 0, bottom: 6 } }];
  const deck = {
    index: 0, go(index) { this.index = index; walked = true; }, async whenSettled() { if (settleFailure) throw settleFailure; },
    state() { return { index: this.index, settled: true }; }, step() { return false; },
    kiosk() {}, tour() {}, motion() {}, setView() {}, list() { return [{ id: "fixture", index: 0 }]; },
  };
  const page = {
    on(name, callback) { if (name === "pageerror") listener = callback; },
    setDefaultTimeout() {}, async goto() { return { ok: () => true }; }, async waitForFunction() {},
    async evaluate(fn, arg) {
      if (fn === inspectOverflow) return { stage: { width: 1920, height: 1080 }, findings, overlaps, bleeds };
      if (fn.toString().includes("document.fonts.ready")) return;
      const previous = globalThis.window;
      globalThis.window = { CracktroDeck: { deck: () => deck } };
      try { return await fn(arg); } finally { globalThis.window = previous; }
    },
  };
  const chromium = { async launch() { return { async newPage(options) {
    assert.deepEqual(options.viewport, { width: 1280, height: 720 });
    assert.equal(options.reducedMotion, "reduce");
    return page;
  }, async close() { closed++; } }; } };
  try {
    const json = join(workspace, "reports", "fit.json");
    const report = await verifyOverflow({ url: "https://example.test/", chromium, json, log() {} });
    assert.equal(report.frames, 1);
    assert.equal(report.findings[0].slide, "fixture");
    assert.deepEqual(report.overlaps[0], { slide: "fixture", index: 0, step: 0, stage: { width: 1920, height: 1080 }, ...overlaps[0] });
    assert.deepEqual(JSON.parse(readFileSync(json, "utf8")), report);
    assert.ok(walked);
    assert.equal(closed, 1);
    await assert.rejects(verifyOverflow({ url: "https://example.test/", ids: ["typo"], chromium, log() {} }), /Unknown slide/);
    assert.equal(closed, 2);
    page.goto = async () => { listener(new Error("Broken deck script")); return { ok: () => true }; };
    await assert.rejects(verifyOverflow({ url: "https://example.test/", chromium, log() {} }), /Browser errors:\nBroken deck script/);
    assert.equal(closed, 3);
    page.goto = async () => ({ ok: () => true });
    assert.equal(await run(["https://example.test/"], () => {}, { chromium }), 1, "CLI runner fails on overflow");
    findings.length = 0;
    assert.equal(await run(["https://example.test/"], () => {}, { chromium }), 1, "CLI runner fails on overlap alone");
    overlaps.length = 0;
    assert.equal(await run(["https://example.test/"], () => {}, { chromium }), 1, "CLI runner fails on text bleed alone");
    bleeds.length = 0;
    assert.equal(await run(["https://example.test/"], () => {}, { chromium }), 0, "CLI runner succeeds when every frame fits");
    settleFailure = new Error("runtime timeout");
    await assert.rejects(run(["https://example.test/"], () => {}, { chromium }), error => {
      assert.match(error.message, /Slide "fixture" failed to settle on entry: runtime timeout/);
      assert.equal(error.cause, settleFailure);
      return true;
    });
  } finally { rmSync(workspace, { recursive: true, force: true }); }
});
