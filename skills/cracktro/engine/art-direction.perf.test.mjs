import assert from "node:assert/strict";
import test from "node:test";
import { open } from "../art-direction/browser.mjs";
import studies from "../art-direction/studies.js";
import art from "./art-direction.js";

test("directed studies: moving graph samples and WebGL submissions at 1920x1080", { timeout: 90000 }, async t => {
  const page = await open(t, "moving");
  if (!page) return;
  await page.evaluate(() => {
    const proto = WebGL2RenderingContext.prototype;
    window.cost = { drawCalls: 0, triangles: 0, instances: 0, dynamicBytes: 0 };
    const draw = proto.drawElementsInstanced, upload = proto.bufferSubData, clear = proto.clear;
    proto.clear = function (...args) {
      if (this.canvas.closest(".art-model")) window.cost = { ...cost, drawCalls: 0, triangles: 0, instances: 0 };
      return clear.apply(this, args);
    };
    proto.drawElementsInstanced = function (mode, count, type, offset, n) {
      if (this.canvas.closest(".art-model")) {
        cost.drawCalls++;
        cost.triangles += count * n / 3;
        if (n > 1) cost.instances += n;
      }
      return draw.apply(this, arguments);
    };
    proto.bufferSubData = function (target, offset, data, start, length) {
      if (this.canvas.closest(".art-model")) cost.dynamicBytes += (length ?? data.length) * data.BYTES_PER_ELEMENT;
      return upload.apply(this, arguments);
    };
  });
  const failures = [];
  for (const study of studies) {
    await page.evaluate(async id => {
      for (const k of Object.keys(cost)) cost[k] = 0;
      const deck = CracktroDeck.deck();
      deck.go(id, { restart: true });
      await deck.whenSettled({ timeout: 8000 });
    }, study.id);
    const result = await page.evaluate(async () => {
      const deck = CracktroDeck.deck(), slide = deck.slides[deck.current()];
      const rates = [], peak = { ...cost };
      for (let step = 1; step <= slide.steps()[1]; step++) {
        const frames = [];
        let previous = 0;
        const observer = new MutationObserver(() => {
          const phase = Number(slide.el.style.getPropertyValue(`--reveal-${step}`));
          if (phase > previous && phase < 1) frames.push(performance.now());
          previous = phase;
          for (const key of Object.keys(cost)) peak[key] = Math.max(peak[key], cost[key]);
        });
        observer.observe(slide.el, { attributes: true, attributeFilter: ["style"] });
        deck.step(1);
        await deck.whenSettled({ timeout: 8000 });
        observer.disconnect();
        rates.push(frames.length < 2 ? 0 : (frames.length - 1) * 1000 / (frames.at(-1) - frames[0]));
      }
      return { ...peak, rates, fps: Math.min(...rates) };
    });
    t.diagnostic(`${study.id} ${JSON.stringify(result)}`);
    if (study.medium !== "2d") assert.ok(result.drawCalls > 0);
    failures.push(...art.check(study, result).errors);
  }
  assert.deepEqual(failures, []);
});
