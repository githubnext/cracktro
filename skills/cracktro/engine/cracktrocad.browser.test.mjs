import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { findChrome, launch, serve } from "../perf/perf.mjs";

const chrome = findChrome(), shots = process.env.CRACKTRO_CAD_SHOTS;

async function open(t, forced) {
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = launch(chrome, ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
  t.after(() => browser.close());
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" },
    { name: "forced-colors", value: forced ? "active" : "none" }] });
  const evaluate = async expression => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    assert.ok(!exceptionDetails, exceptionDetails?.exception?.description);
    return result.value;
  };
  const until = async (expression, message) => {
    for (const end = Date.now()+20000; Date.now() < end; await delay(50)) if (await evaluate(expression)) return;
    assert.fail(message);
  };
  await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/engine/cracktrocad.browser.fixture.html` });
  await until("!!window.CracktroDeck?.deck()", "deck did not start");
  return { send, evaluate, until };
}

// Painted bounds and hues read back from the slide's only canvas.
const read = `(() => {
  const slide = document.querySelector(".slide.active"), canvas = slide.querySelector("canvas"), gl = canvas.getContext("webgl2");
  const { width, height } = canvas, data = new Uint8Array(width*height*4), colors = new Set();
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);
  let painted = 0, left = width, right = -1, bottom = height, top = -1, hash = 0;
  const corner = [...data.slice(0, 4)];
  for (let i = 0; i < data.length; i += 4) {
    if (Math.abs(data[i]-corner[0]) + Math.abs(data[i+1]-corner[1]) + Math.abs(data[i+2]-corner[2]) + Math.abs(data[i+3]-corner[3]) < 90) continue;
    const x = i/4%width, y = Math.floor(i/4/width);
    painted++; left = Math.min(left, x); right = Math.max(right, x); bottom = Math.min(bottom, y); top = Math.max(top, y);
    hash = (hash*31 + data[i] + x + y*7) | 0;
    colors.add(data.slice(i, i+3).map(v => v >> 5).join());
  }
  return { width, height, canvases: slide.querySelectorAll("canvas").length, corner, painted: painted/width/height, left, right, bottom, top,
    colors: colors.size, hash, labels: [...slide.querySelectorAll("[data-cad]:not([hidden]) span:not([hidden])")].map(el => {
      const r = el.getBoundingClientRect();
      return [el.textContent, r.left > 0 && r.top > 0 && r.right < innerWidth && r.bottom < innerHeight];
    }) };
})()`;

test("blueprint, isometric and perspective models render through graph.scene3D and follow graph seeks",
  { skip: !chrome && "Chrome/Chromium not found", timeout: 90000 }, async t => {
    const { send, evaluate, until } = await open(t);
    const hashes = new Set();
    for (const [index, mode] of ["blueprint", "isometric", "perspective"].entries()) {
      await evaluate(`location.hash = "#${mode}"`);
      await until(`document.querySelector(".slide.active")?.hasAttribute("data-rendered") && CracktroDeck.deck().current() === ${index}`, `${mode} did not render`);
      const pose = async (time, name) => {
        await evaluate(`CracktroDeck.deck().controlGraph("pause"), CracktroDeck.deck().controlGraph("seek", ${time})`);
        await until(`CracktroDeck.deck().inspectGraph().signals["--open"] === ${time/400}`, "seek did not apply");
        await evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))");
        const image = await evaluate(read);
        if (shots) {
          const { data } = await send("Page.captureScreenshot", { format: "png" });
          await writeFile(`${shots}/${mode}-${name}.png`, Buffer.from(data, "base64"));
        }
        return image;
      };
      const closed = await pose(0, "closed"), opened = await pose(400, "open"), again = await pose(0, "again");
      assert.equal(closed.canvases, 1);
      assert.ok(closed.painted > .01 && closed.colors > 3, `${mode} painted ${closed.painted}`);
      assert.deepEqual(closed.corner, mode === "blueprint" ? [0x12, 0x3c, 0x69, 255] : [0, 0, 0, 0]);
      for (const { left, right, bottom, top, width, height } of [closed, opened])
        assert.ok(left > 0 && right < width-1 && bottom > 0 && top < height-1, `${mode} is clipped`);
      // The top view holds a blueprint's highest line, so only its front and side views move.
      if (mode === "blueprint") assert.notEqual(opened.hash, closed.hash, "blueprint did not move");
      else assert.ok(opened.top > closed.top + 20, `${mode} lid did not rise`);
      assert.equal(again.hash, closed.hash, `${mode} seek back left residue`);
      assert.deepEqual(closed.labels, [["90 mm", true], ["60 mm", true]]);
      hashes.add(closed.hash);
    }
    assert.equal(hashes.size, 3);
    assert.equal(await evaluate(`document.querySelectorAll("[data-cad]").length`), 1, "departed slides keep no labels");
  });

test("a shader finish and sketch marks follow the same graph sample as the model",
  { skip: !chrome && "Chrome/Chromium not found", timeout: 60000 }, async t => {
    const { send, evaluate, until } = await open(t);
    await evaluate(`location.hash = "#styled"`);
    await until(`document.querySelector(".slide.active")?.hasAttribute("data-rendered") && CracktroDeck.deck().current() === 3`, "styled did not render");
    const pose = async (time, name) => {
      await evaluate(`CracktroDeck.deck().controlGraph("pause"), CracktroDeck.deck().controlGraph("seek", ${time})`);
      await until(`CracktroDeck.deck().inspectGraph().signals["--open"] === ${time/400}`, "seek did not apply");
      await evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))");
      if (shots) {
        const { data } = await send("Page.captureScreenshot", { format: "png" });
        await writeFile(`${shots}/styled-${name}.png`, Buffer.from(data, "base64"));
      }
      return evaluate(`(() => {
        const slide = document.querySelector(".slide.active"), canvas = slide.querySelector("canvas"), gl = canvas.getContext("webgl2");
        const data = new Uint8Array(canvas.width*canvas.height*4);
        gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, data);
        let orange = 0, hash = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] > data[i+2]+90 && data[i] > data[i+1]+50) orange++;
          hash = (hash*31 + data[i] + data[i+1]*3 + data[i+2]*7) | 0;
        }
        // Relative to the canvas: the slide may still be sliding in.
        const at = canvas.getBoundingClientRect();
        const box = el => { const r = el.getBoundingClientRect(); return [r.left-at.left, r.top-at.top, r.right-at.left, r.bottom-at.top].map(Math.round); };
        return { hash, orange, canvases: slide.querySelectorAll("canvas").length, notes: Object.fromEntries([...slide.querySelectorAll("[data-annotation]")]
          .map(el => [el.dataset.annotation, el.getAttribute("display") === "none" ? null : { text: el.textContent, box: box(el), paths: el.querySelectorAll("path").length }])) };
      })()`);
    };
    const closed = await pose(0, "closed"), opened = await pose(400, "open"), again = await pose(0, "again");
    assert.equal(opened.canvases, 1, "finishes and marks add no second canvas");
    assert.ok(opened.orange > closed.orange + 1000, `the heatmap did not appear: ${closed.orange} to ${opened.orange}`);
    assert.equal(closed.notes["cad:note:0"], null, "the callout draws in with --open");
    assert.equal(opened.notes["cad:note:0"].text, "Motor");
    assert.equal(closed.notes["cad:note:2"].text, "Lift 0 mm");
    assert.equal(opened.notes["cad:note:2"].text, "Lift 60 mm");
    assert.ok(opened.notes["cad:note:1"].box[1] < closed.notes["cad:note:1"].box[1] - 20, "the circle did not follow the gear");
    for (const { box: [left, top, right, bottom], paths } of Object.values(opened.notes))
      assert.ok(paths > 0 && left > 0 && top > 0 && right < 1280 && bottom < 720, "a mark left the slide");
    assert.deepEqual(again, closed, "seek back left residue");
    await evaluate(`location.hash = "#isometric"`);
    await until(`CracktroDeck.deck().current() === 1 && !document.querySelector("[data-annotation]")`, "marks outlived their slide");
    await evaluate(`location.hash = "#styled"`);
    await until(`document.querySelectorAll(".slide.active [data-annotation]").length === 3`, "marks did not return on re-entry");
  });

test("forced colors hide the drawing together with its dimension text",
  { skip: !chrome && "Chrome/Chromium not found", timeout: 60000 }, async t => {
    const { evaluate, until } = await open(t, true);
    await until(`document.querySelector(".slide.active canvas")?.hidden === true`, "canvas stayed visible");
    assert.equal(await evaluate(`document.querySelector(".slide.active [data-cad]").checkVisibility()`), false);
  });
