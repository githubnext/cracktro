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
        return { issues, count: labels.length, name: el.getAttribute("aria-label"), valid: !svg.querySelector("parsererror,script,[tabindex],a[href]"),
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
    const press = async key => {
      await send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key });
    };
    await run(`(async () => {
      d.go(0, { restart:true }); await wait();
      window.mark = id => player().el.querySelector('[data-id="' + id + '"]');
      window.clicked = [];
      player().el.addEventListener("click", e => {
        const a = e.target.closest("a[href]");
        if (a) { e.preventDefault(); clicked.push(a.getAttribute("href")); }
      });
    })()`);
    for (const id of ["repo", "repo-agent"]) {
      const link = await run(`(() => {
        const a = mark("${id}").querySelector("a");
        a.focus();
        return [a === document.activeElement, a.getAttribute("target"), a.getAttribute("rel"), a.getAttribute("href")];
      })()`);
      assert.deepEqual(link.slice(0, 3), [true, "_blank", "noopener noreferrer"]);
      await press("Enter");
      assert.equal(await run("clicked.at(-1)"), link[3]);
    }
    for (const id of ["writer", "gate-writer"]) {
      await run(`mark("${id}").focus()`);
      await press("Enter");
      assert.match(await run("document.body.innerText"), /One draft, after the recheck/);
      await press("Escape");
    }
    assert.deepEqual(await run("player().hooks.steps()"), [0, 3]);
    assert.equal(await run('document.body.classList.contains("step-nav")'), true);
    const camera = () => run('player().el.getAttribute("viewBox")');
    const overview = await camera();
    await press("ArrowRight");
    await run("wait()");
    const framed = await camera();
    assert.notEqual(framed, overview);
    assert.match(await run("player().hooks.describe()"), /cannot push/);
    assert.equal(await run('mark("writer").getClientRects().length'), 0);
    const clipped = () => run(`(() => {
      const frame = player().el.getBoundingClientRect();
      return [...player().el.querySelectorAll("text")].filter(el => {
        const r = el.getBoundingClientRect();
        return r.width && (r.left < frame.left || r.right > frame.right || r.top < frame.top || r.bottom > frame.bottom);
      }).map(el => el.textContent);
    })()`);
    assert.deepEqual(await clipped(), []);
    if (process.env.DIAGRAM_SHOTS) await capture(`boundary-${reduced ? "light" : "dark"}`);
    await press("ArrowRight");
    await run("wait()");
    assert.match(await run("player().hooks.describe()"), /proposal through the recheck/);
    assert.equal(await run('mark("gate-writer").tabIndex'), 0);
    assert.deepEqual(await clipped(), []);
    assert.equal(await run(`(() => {
      const wire = mark("gate-writer").querySelector(".wire");
      const p = wire.getPointAtLength(wire.getTotalLength() / 2).matrixTransform(wire.getScreenCTM());
      return document.elementFromPoint(p.x, p.y + 8).closest("[data-aw-tooltip]") === mark("gate-writer");
    })()`), true);
    if (process.env.DIAGRAM_SHOTS) await capture(`route-${reduced ? "light" : "dark"}`);
    if (!reduced) {
      const pulse = await run(`(async () => {
        const end = d.inspectGraph().time * 1000;
        d.controlGraph("pause");
        d.controlGraph("seek", end - player().hooks.graph.stepMs * .38);
        await wait();
        const beam = mark("agent-gate").querySelector(".beam");
        const path = beam.lastChild, box = mark("scan").querySelector(".plate").getBBox();
        let gap = Infinity;
        for (let i = 0, length = path.getTotalLength(); i <= length; i++) {
          const { x, y } = path.getPointAtLength(i);
          gap = Math.min(gap, Math.hypot(Math.max(box.x - x, x - box.x - box.width, 0),
            Math.max(box.y - y, y - box.y - box.height, 0)));
        }
        return { gap, visible: beam.getBoundingClientRect().width > 0, offset: +path.getAttribute("stroke-dashoffset"),
          progress: d.inspectGraph().signals["--reveal-2"] };
      })()`);
      assert.ok(pulse.gap >= 24, `Agent to Recheck passes ${pulse.gap}px from Scan`);
      assert.ok(pulse.visible && pulse.progress > 0 && pulse.progress < 1, JSON.stringify(pulse));
      assert.ok(Math.abs(pulse.offset + 100 * pulse.progress / scenes[0].poses[2].fractions[1]) < .01);
      if (process.env.DIAGRAM_SHOTS) await capture("beam-dark");
      await run(`d.controlGraph("resume")`);
    }
    await press("ArrowLeft");
    await run("wait()");
    assert.equal(await camera(), framed);
    await press("ArrowLeft");
    await run("wait()");
    assert.equal(await camera(), overview);
    const partial = await run(`(async () => {
      const { scenes } = await (await fetch("gallery.json")).json();
      const tour = CracktroDiagram.create({ ...scenes[0], bind: { progress: "--story" } });
      const sample = p => {
        tour.sample({ values: { "--story": (1 + p) / 3 } });
        const active = [...tour.el.querySelectorAll(".beam")].filter(b => b.style.display !== "none");
        return { camera: tour.el.getAttribute("viewBox"), edges: active.map(b => b.closest("[data-id]").dataset.id),
          offset: Number(active[0]?.lastChild.getAttribute("stroke-dashoffset") ?? 0),
          lit: [...tour.el.querySelectorAll(".relaying")].map(g => g.dataset.id) };
      };
      const split = scenes[0].poses[2].fractions[1];
      const mid = sample(split * .5), relay = sample(split), next = sample(split + (1 - split) * .5);
      const end = sample(1), replay = sample(split * .5);
      const still = new DOMParser().parseFromString(tour.exportSvg(), "image/svg+xml");
      tour.cancel();
      return { mid, relay, next, end, replay, clean: !still.querySelector(".beam,.relaying") &&
        [...tour.el.querySelectorAll(".beam")].every(b => b.style.display === "none") };
    })()`);
    assert.deepEqual(partial.mid, partial.replay);
    assert.ok(partial.clean);
    assert.equal(partial.mid.camera === partial.end.camera, reduced);
    assert.deepEqual(partial.mid.edges, reduced ? [] : ["agent-gate"]);
    assert.deepEqual(partial.relay.lit, reduced ? [] : ["gate"]);
    assert.deepEqual(partial.next.edges, reduced ? [] : ["gate-writer"]);
    assert.deepEqual(partial.end.edges, []);
    if (!reduced) assert.ok(Math.abs(partial.mid.offset + 50) < .01 && Math.abs(partial.next.offset + 50) < .01);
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
      tour.seek(scenes[0].poses.length, 0);
      const shared = tour.el.querySelector('[data-id="agent"]').style.opacity === "1";
      tour.seek(scenes[0].poses.length, .25);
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
        const beam = flow.querySelector('[data-id="gate-draft"] .beam');
        return { outputs: graph.outputs, time: graph.time, opacity: +draft.style.opacity,
          beam: beam.style.display === "none" ? null : +beam.lastChild.getAttribute("stroke-dashoffset"),
          follows: [...beam.children].every(n => n.getAttribute("d") === wire.getAttribute("d")),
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
    assert.equal(end.beam, null);
    assert.ok([start, middle, publishing, end].every(sample => sample.follows));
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
      assert.equal(publishing.beam, -50);
      assert.deepEqual(await run("poseAt(1750)"), publishing);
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
