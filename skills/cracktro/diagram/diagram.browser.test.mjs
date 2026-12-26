import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { findChrome, launch, serve } from "../perf/perf.mjs";
import { resolveAxePath } from "../a11y/axe-path.mjs";
import { gallery, synchronized } from "./gallery.mjs";
import { compile } from "./index.mjs";
import { fromUAS } from "./uas.mjs";

const chrome = findChrome();
test("diagram gallery: 1080p geometry, steps, evidence, still SVG and reduced motion", { skip: !chrome && "set CHROME_PATH" }, async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-diagrams-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const scenes = gallery();
  cpSync(new URL("../starter/favicon.svg", import.meta.url), join(dir, "starter/favicon.svg"));
  const axe = resolveAxePath();
  if (axe) cpSync(axe, join(dir, "axe.min.js"));
  else t.diagnostic("Optional axe-core absent; running geometry and keyboard checks only");
  const records = [
    { type: "tool.execution_start", timestamp: 1700000000000, data: { toolCallId: "s", toolName: "scan" } },
    { type: "tool.execution_complete", timestamp: 1700000001000, data: { toolCallId: "s", success: true } },
  ];
  const projections = ["timeline", "sequence", "waterfall"].map(family => compile(fromUAS(records, family)));
  cpSync(new URL("./examples/", import.meta.url), join(dir, "diagram/examples"), { recursive: true });
  const panels = synchronized();
  writeFileSync(join(dir, "diagram/examples/gallery.json"), JSON.stringify({ scenes, ...panels }));
  for (const file of ["runtime.js", "diagram.js", "animation.js", "applier.js", "slide-worker.js", "protocol.js",
    "worker", "operators", "migrations", "fonts", "soundtrack.js", "uas.js", "uas-explorer.js"])
    cpSync(new URL(`../engine/${file}`, import.meta.url), join(dir, "engine", file), { recursive: true });
  const server = await serve(dir);
  t.after(() => server.close());
  const browser = launch(chrome, []);
  t.after(() => browser.close());
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (name, args = {}) => browser.send(name, args, sessionId);
  const run = async expression => {
    const { exceptionDetails, result } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    assert.ok(!exceptionDetails, exceptionDetails?.exception?.description ?? exceptionDetails?.text);
    return result.value;
  };
  await send("Page.enable");
  await send("Runtime.enable");
  const errors = [];
  browser.on(e => {
    if (e.method === "Runtime.exceptionThrown") errors.push(e.params.exceptionDetails.exception?.description);
  });
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  const capture = async name => {
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    mkdirSync(process.env.DIAGRAM_SHOTS, { recursive: true });
    writeFileSync(join(process.env.DIAGRAM_SHOTS, `${name}.png`), Buffer.from(data, "base64"));
  };
  for (const reduced of [false, true]) {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }] });
    const url = `http://127.0.0.1:${server.address().port}/diagram/examples/?theme=${reduced ? "light" : "dark"}`;
    const loaded = new Promise(resolve => browser.on(e => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") resolve(); }));
    await send("Page.navigate", { url });
    await loaded;
    for (const file of ["engine/uas.js", "engine/uas-explorer.js", ...(axe ? ["axe.min.js"] : [])])
      await run(`new Promise((resolve,reject) => {
        const script = document.createElement("script");
        script.src = "/${file}"; script.onload = () => resolve(true); script.onerror = () => reject(Error(script.src));
        document.head.appendChild(script);
      })`);
    await run(`(async () => {
      for (let i = 0; i < 200 && !window.CracktroDeck?.deck(); i++) await new Promise(r => setTimeout(r, 25));
      window.d = CracktroDeck.deck();
      window.wait = async () => { await d.whenSettled({ timeout: 10000 }); await document.fonts.ready; };
      window.player = () => d.slides[d.current()].diagram;
      window.raster = async () => {
        const img = new Image();
        img.src = URL.createObjectURL(new Blob([player().exportSvg()], { type: "image/svg+xml" }));
        try {
          await img.decode();
          const canvas = document.createElement("canvas");
          canvas.width = 1680; canvas.height = 720;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const pixels = new Uint32Array(ctx.getImageData(0,0,canvas.width,canvas.height).data.buffer);
          if (new Set(pixels).size < 100) throw new Error("Blank raster");
          return canvas.toDataURL();
        } finally { URL.revokeObjectURL(img.src); }
      };
      await wait();
    })()`);
    assert.deepEqual(errors, []);
    for (const [i, scene] of [...scenes, { family: "tour" }].entries()) {
      await run(`(async () => { d.go(${i}, { restart:true }); await wait(); })()`);
      const count = await run("player().hooks.steps()[1]");
      assert.ok(count > 0, scene.family);
      await run(`(async () => { for(let i = 0; i < ${count}; i++) d.step(1); await wait(); })()`);
      assert.equal(await run("player().hooks.steps()[0]"), count);
      const metrics = await run(`(() => {
        const el = player().el, box = el.getBoundingClientRect();
        const labels = [...el.querySelectorAll("text")].map(n => [n.textContent, n.getBoundingClientRect()]).filter(([,r]) => r.width);
        const issues = [];
        for(const [i, [label, r]] of labels.entries()) {
          if (r.left < box.left || r.top < box.top || r.right > box.right || r.bottom > box.bottom || r.height < 16) issues.push(label);
          for (const [other, q] of labels.slice(0,i))
            if (Math.min(q.right,r.right) - Math.max(q.left,r.left) > 1 && Math.min(q.bottom,r.bottom) - Math.max(q.top,r.top) > 3)
              issues.push([label,other]);
        }
        const svg = new DOMParser().parseFromString(player().exportSvg(), "image/svg+xml");
        return { issues, count: labels.length, name: el.getAttribute("aria-label"), valid: !svg.querySelector("parsererror,script,[tabindex]"),
          invisible: [...el.querySelectorAll("[data-id]")].filter(n => getComputedStyle(n).opacity === "0" || n.style.display === "none").length };
      })()`);
      assert.deepEqual(metrics.issues, [], scene.family);
      assert.ok(metrics.valid && metrics.name && metrics.count >= 3, JSON.stringify(metrics));
      assert.equal(metrics.invisible, 0, scene.family);
      if (axe) assert.deepEqual(await run(`axe.run(player().el, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] }
      }).then(r => r.violations.map(v => v.id))`), [], scene.family);
      if (process.env.DIAGRAM_SHOTS) await capture(`${scene.family}-${reduced ? "light" : "dark"}`);
      await run("raster().then(png => { window.before = png; })");
      await run(`(async () => { d.step(-1); await wait(); })()`);
      assert.equal(await run("player().hooks.steps()[0]"), count - 1);
      await run(`(async () => { d.step(1); await wait(); })()`);
      assert.ok(await run("raster().then(png => png === before)"), `${scene.family}: exported pixels after reverse and replay`);
      assert.deepEqual(errors, []);
    }
    await run(`(async () => { d.go(0); await wait(); player().el.querySelector('[data-id="writer"]').focus(); })()`);
    for (const key of ["Enter", "Escape"]) {
      await send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key });
      if (key === "Enter") assert.match(await run("document.body.innerText"), /One draft, after the recheck/);
    }
    const result = await run(`(async () => {
      const { scenes } = await (await fetch("gallery.json")).json();
      const timeline = CracktroDiagram.create({ ...scenes[6], bind: { progress: "--story" } });
      timeline.sample({ values: { "--story": .5 } });
      const at = () => timeline.el.querySelector(".cursor").getAttribute("transform");
      const mid = at();
      timeline.cancel();
      const settled = at();
      timeline.sample({ values: { "--story": 1 } });
      const stopped = at() === settled;
      const tour = CracktroDiagram.create(scenes.slice(0,2));
      tour.seek(3, 0);
      const shared = tour.el.querySelector('[data-id="agent"]').style.opacity === "1";
      tour.seek(3, .25);
      const moves = !!tour.el.querySelector('[data-id="agent"][transform]');
      tour.hooks.still();
      const X = CracktroUASExplorer;
      const engine = X.localEngine(CracktroUAS, ${JSON.stringify(records)}, { clock:"manual" });
      const explorer = new X.Explorer({ engine });
      await explorer.ready;
      const projected = [];
      for (const scene of ${JSON.stringify(projections)}) {
        await engine.seek(0);
        const mod = CracktroDiagram.explorerView("test-" + scene.family, scene);
        X.register(mod);
        const pane = document.createElement("div"), body = document.createElement("div");
        pane.append(body);
        mod.render(body, null, explorer.context());
        const snapshot = () => body.querySelector(".cursor")?.getAttribute("transform") ??
          body.querySelector('[data-ref="event:1"]').style.display;
        const initial = snapshot();
        await engine.seek(1000);
        const end = snapshot();
        mod.dispose(pane);
        await engine.seek(0);
        projected.push(initial !== end && snapshot() === end && !!body.querySelector('[data-ref="event:0"]'));
        X.unregister(mod.id, "view");
      }
      await explorer.close();
      return { stopped, interpolated: mid !== settled, shared, moves, projected };
    })()`);
    assert.deepEqual(result, { stopped: true, interpolated: !reduced, shared: true, moves: !reduced, projected: [true, true, true] });
    await run(`(async () => {
      d.go(${scenes.length + 1}, { restart:true });
      await wait();
      d.controlGraph("pause");
      window.poseAt = async ms => {
        d.controlGraph("seek", ms);
        await wait();
        const graph = d.inspectGraph();
        if (graph.failure) throw Error(graph.failure);
        const [flow, time] = d.slides[d.current()].el.querySelectorAll(".cr-diagram");
        const draft = flow.querySelector('[data-id="draft"]');
        const wire = flow.querySelector('[data-id="gate-draft"] .wire');
        return { outputs: graph.outputs, time: graph.time, opacity: +draft.style.opacity,
          emphasis: draft.querySelector(".plate").style.strokeWidth,
          x: +draft.querySelector(".plate").getAttribute("x"),
          gate: flow.querySelector("polygon").getAttribute("points"),
          icon: draft.querySelector("g").getAttribute("transform"),
          route: wire.getAttribute("d"), trace: wire.style.strokeDasharray,
          other: +flow.querySelector('[data-id="gate-stop"]').style.opacity,
          cursor: time.querySelector(".cursor").getAttribute("transform") };
      };
    })()`);
    const start = await run("poseAt(0)"), middle = await run("poseAt(800)");
    const publishing = await run("poseAt(1750)"), end = await run("poseAt(1900)");
    assert.deepEqual(end.outputs, ["diagram"]);
    assert.equal(end.opacity, 1);
    assert.equal(end.trace, "");
    assert.equal(end.emphasis, "6");
    assert.equal(end.other, .75);
    if (process.env.DIAGRAM_SHOTS) await capture(`synchronized-${reduced ? "light" : "dark"}`);
    if (reduced) {
      assert.deepEqual(start, end);
      assert.deepEqual(middle, end);
    } else {
      assert.equal(start.opacity, 0);
      assert.equal(publishing.opacity, .5);
      assert.equal(publishing.emphasis, "4");
      assert.match(publishing.trace, /^50/);
      assert.equal(publishing.other, .875);
      assert.ok(Math.abs(middle.x - (start.x + end.x) / 2) < .01);
      for (const key of ["gate", "icon", "route", "cursor"]) {
        assert.equal(new Set([start[key], middle[key], end[key]]).size, 3, key);
        assert.doesNotMatch(middle[key], /NaN|undefined|null/);
      }
      assert.deepEqual(await run("poseAt(800)"), middle);
      await run("d.slides[d.current()].still()");
      assert.equal(await run(`+d.slides[d.current()].el.querySelector('[data-id="draft"]').style.opacity`), 1);
    }
    assert.deepEqual(errors, []);
  }
});
