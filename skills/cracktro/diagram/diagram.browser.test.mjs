import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { findChrome, launch, serve } from "../perf/perf.mjs";
import { resolveAxePath } from "../a11y/axe-path.mjs";
import { c4Gallery, gallery, synchronized, writeGallery } from "./gallery.mjs";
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
  const panels = synchronized(), c4 = c4Gallery();
  writeGallery(pathToFileURL(join(dir, "diagram/examples/")), { scenes, ...panels, c4 });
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
  const open = async url => {
    const loaded = new Promise(resolve => browser.on(e => { if (e.sessionId === sessionId && e.method === "Page.loadEventFired") resolve(); }));
    await send("Page.navigate", { url });
    await loaded;
    await run(`(async () => {
      for (let i = 0; i < 200 && !window.CracktroDeck?.deck(); i++) await new Promise(r => setTimeout(r, 25));
      window.d = CracktroDeck.deck();
      window.wait = async () => { await d.whenSettled({ timeout: 10000 }); await document.fonts.ready; };
      window.player = () => d.slides[d.current()].diagram;
      await wait();
    })()`);
  };
  for (const reduced of [false, true]) {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }] });
    const url = `http://127.0.0.1:${server.address().port}/diagram/examples/?theme=${reduced ? "light" : "dark"}`;
    await open(url);
    for (const file of ["engine/uas.js", "engine/uas-explorer.js", ...(axe ? ["axe.min.js"] : [])])
      await run(`new Promise((resolve,reject) => {
        const script = document.createElement("script");
        if ("${file}" !== "axe.min.js") script.type = "module";
        script.src = "/${file}"; script.onload = () => resolve(true); script.onerror = () => reject(Error(script.src));
        document.head.appendChild(script);
      })`);
    await run(`(async () => {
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
        const writer = el.querySelector('[data-kind="card"][data-id="writer"]');
        const icon = writer?.querySelector("svg")?.getBoundingClientRect();
        if (icon && (!icon.width || icon.right > writer.querySelector(".label").getBoundingClientRect().left))
          issues.push("writer icon overlaps label or has no width");
        return { issues, count: labels.length, name: el.getAttribute("aria-label"), valid: !svg.querySelector("parsererror,script,[tabindex],a[href]"),
          exportedIcon: !!icon && !!svg.querySelector('[data-id="writer"] svg path'),
          invisible: [...el.querySelectorAll("[data-id]")].filter(n => getComputedStyle(n).opacity === "0" || n.style.display === "none").length };
      })()`);
      assert.deepEqual(metrics.issues, [], scene.family);
      if (["architecture", "sequence"].includes(scene.family)) assert.ok(metrics.exportedIcon, scene.family);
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
    assert.match(await run('mark("repo-agent").querySelector("a").getAttribute("aria-label")'),
      /^request from Repository to Pi agent\. github\.com/);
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
    for (const [id, name] of [["writer", "Safe outputs. one draft. service"], ["gate-writer", "request from Recheck to Safe outputs"]]) {
      await run(`mark("${id}").focus()`);
      assert.equal(await run(`mark("${id}").getAttribute("aria-label")`), `${name}. Show evidence: One draft, after the recheck`);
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
      scenes[0].pages[0].marks.find(m => m.id === "agent-scan").description = "Runs the baseline.";
      const tour = CracktroDiagram.create({ ...scenes[0], bind: { progress: "--story" } });
      const tooltip = tour.el.querySelector('[data-id="agent-scan"]').getAttribute("aria-label");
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
      return { mid, relay, next, end, replay, tooltip, clean: !still.querySelector(".beam,.relaying") &&
        [...tour.el.querySelectorAll(".beam")].every(b => b.style.display === "none") };
    })()`);
    assert.equal(partial.tooltip, "request from Pi agent to Scan. Runs the baseline. About request from Pi agent to Scan");
    assert.deepEqual(partial.mid, partial.replay);
    assert.ok(partial.clean);
    assert.equal(partial.mid.camera === partial.end.camera, reduced);
    assert.deepEqual(partial.mid.edges, reduced ? [] : ["agent-gate"]);
    assert.deepEqual(partial.relay.lit, reduced ? [] : ["gate"]);
    assert.deepEqual(partial.next.edges, reduced ? [] : ["gate-writer"]);
    assert.deepEqual(partial.end.edges, []);
    if (!reduced) assert.ok(Math.abs(partial.mid.offset + 50) < .01 && Math.abs(partial.next.offset + 50) < .01);
    const sequence = compile({
      version: 1, family: "sequence", title: "Annotated handoff",
      participants: [{ id: "a", bind: { opacity: "--sender" } }, { id: "b" }],
      messages: [{ id: "send", from: "a", to: "b", label: "Send" }],
      annotations: [{ id: "note", target: "send", label: "Recorded" }],
      steps: [{ advance: "send" }, { hide: "a" }],
    });
    const samples = await run(`(() => {
      const diagram = CracktroDiagram.create(${JSON.stringify(sequence)});
      const view = CracktroDiagram.mount(diagram.el, {});
      view.enter(1);
      const sample = (step, sender, reveal = 1) => {
        view.tick(0, { domains: { step, direction: 1 }, values: { "--sender": sender, "--reveal-1": reveal } });
        return ["send", "note"].map(id => {
          const { style } = diagram.el.querySelector('[data-id="' + id + '"]');
          return style.display === "none" ? null : +style.opacity;
        });
      };
      const frames = [sample(1, 1, .5), sample(1, .3), sample(2, 1), sample(1, 0), sample(1, 1)];
      diagram.hooks.enter(1);
      diagram.hooks.onNext();
      sample(0, 1);
      return { frames, step: diagram.hooks.steps()[0] };
    })()`);
    const fade = reduced ? 1 : .5;
    assert.deepEqual(samples.frames, [[fade, fade], [.3, .3], [null, null], [null, null], [1, 1]]);
    assert.equal(samples.step, 1, "an in-flight frame cannot rewind presenter hooks");
    const replay = compile({
      version: 1, family: "timeline", title: "Following replay", timing: "illustrative", domain: [0, 100],
      events: [{ id: "check", start: 30 }], steps: [{ highlight: "check" }, { interval: [20, 80], cursor: 70 }],
    });
    const cursors = await run(`(() => {
      const scene = ${JSON.stringify(replay)};
      let frame;
      const explorer = { state: { t: 30 }, on(event, sync) { frame = sync; return () => { frame = null; }; } };
      const at = diagram => {
        const cursor = diagram.el.querySelector(".cursor");
        return cursor.style.display === "none" ? null : cursor.getAttribute("transform");
      };
      const diagram = CracktroDiagram.create(scene);
      const stop = diagram.follow(explorer);
      const initial = at(diagram);
      diagram.hooks.enter(1);
      const entered = at(diagram);
      diagram.hooks.onNext();
      diagram.sample({ domains: { step: 1 }, values: {} });
      const highlighted = at(diagram);
      diagram.seek(2);
      const cropped = at(diagram);
      frame({ t: 5 });
      const outside = at(diagram);
      diagram.seek(1);
      const restored = at(diagram);
      stop();
      diagram.seek(1);
      const stopped = at(diagram) === null && !frame;
      const bound = CracktroDiagram.create({ ...scene, bind: { cursor: "--cursor" } });
      bound.follow(explorer);
      bound.sample({ domains: { step: 0 }, values: { "--cursor": 60 } });
      const signal = at(bound);
      frame({ t: 10 });
      return { initial, entered, highlighted, cropped, outside, restored, stopped, signal, after: at(bound) };
    })()`);
    assert.ok(cursors.initial && cursors.cropped && cursors.restored && cursors.stopped);
    assert.equal(cursors.entered, cursors.initial);
    assert.equal(cursors.highlighted, cursors.initial);
    assert.notEqual(cursors.cropped, cursors.initial);
    assert.equal(cursors.outside, null);
    assert.notEqual(cursors.restored, cursors.initial);
    assert.notEqual(cursors.signal, cursors.initial);
    assert.equal(cursors.after, cursors.signal);
    assert.deepEqual(await run(`(() => {
      const waterfall = CracktroDiagram.create(${JSON.stringify(scenes[7])});
      waterfall.seek(2, .5);
      return [...waterfall.el.querySelectorAll('[data-kind="dependency"]')].map(route =>
        [route.classList.contains("hot"), route.querySelector(".wire").style.strokeDasharray.startsWith("50")]);
    })()`), [[false, false], [true, !reduced]], "dependency routes follow target span emphasis and trace");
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
      X.injectCss(document);
      const projected = [], wrongSizes = [];
      let announcement, message;
      for (const scene of ${JSON.stringify(projections)}) {
        await engine.seek(0);
        const mod = CracktroDiagram.explorerView("test-" + scene.family, scene);
        X.register(mod);
        const pane = document.createElement("div"), body = document.createElement("div");
        pane.className = "uasx";
        document.body.append(pane);
        pane.append(body);
        mod.render(body, null, explorer.context());
        for (const text of body.querySelectorAll("text[font-size]"))
          if (Math.abs(parseFloat(getComputedStyle(text).fontSize) - Number(text.getAttribute("font-size"))) > .01)
            wrongSizes.push(text.textContent);
        if (scene.family === "sequence") {
          message = body.querySelector('[data-ref="event:0"]').getAttribute("aria-label");
          const sequence = CracktroDiagram.create(scene);
          sequence.seek(1);
          announcement = sequence.hooks.describe();
        }
        const snapshot = () => body.querySelector(".cursor")?.getAttribute("transform") ??
          body.querySelector('[data-ref="event:1"]').style.display;
        const initial = snapshot();
        await engine.seek(1000);
        const end = snapshot();
        mod.dispose(pane);
        await engine.seek(0);
        projected.push(initial !== end && snapshot() === end && !!body.querySelector('[data-ref="event:0"]'));
        pane.remove();
        X.unregister(mod.id, "view");
      }
      await explorer.close();
      return { stopped, interpolated: mid !== settled, shared, moves, projected, wrongSizes, message, announcement };
    })()`);
    assert.deepEqual(result, { stopped: true, interpolated: !reduced, shared: true, moves: !reduced, projected: [true, true, true],
      wrongSizes: [], message: "tool.execution_start / scan. call from main to scan. 0 ms",
      announcement: "main to scan: tool.execution_start / scan" });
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
    await open(`${url}&c4`);
    for (const [i, story] of c4.entries()) {
      const [first, second] = story.scenes;
      const split = first.poses.length;
      const count = story.scenes.reduce((total, scene) => total + scene.poses.length, -1);
      const sample = await run(`(async () => {
        d.go(${i}, { restart: true });
        await wait();
        const p = player(), title = () => d.slides[d.current()].el.querySelector("h2").textContent;
        const start = title();
        p.seek(${split}, .5);
        const moving = !!p.el.querySelector('[data-kind="card"][transform]');
        p.seek(0);
        for (let j = 0; j < ${split}; j++) d.step(1);
        await wait();
        return { start, moving, end: title(), steps: p.hooks.steps(),
          cards: [...p.el.querySelectorAll('[data-kind="card"]')].filter(el => +el.style.opacity > 0).length };
      })()`);
      const cards = second.pages[0].marks.filter(m => m.kind === "card").length;
      assert.deepEqual(sample, { start: first.title, moving: !reduced, end: second.title, steps: [split, count], cards }, story.id);
      if (process.env.DIAGRAM_SHOTS) await capture(`${story.id}-${reduced ? "light" : "dark"}`);
      await run(`(async () => { d.step(1); await wait(); })()`);
      assert.equal(await run("player().hooks.steps()[0]"), split + 1);
      assert.deepEqual(await clipped(), [], story.id);
    }
    assert.deepEqual(errors, []);
  }
});
